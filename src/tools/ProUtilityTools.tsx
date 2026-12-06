import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import {
  Circle,
  Download,
  Eraser,
  Mic,
  Monitor,
  PenTool,
  Send,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import { ToolMeta } from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { ToolWorkspaceLayout } from '../components/ui/ToolWorkspaceLayout';
import { BrutalButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { BrutalInput, BrutalSelect, BrutalSlider } from '../components/ui/BrutalFields';
import { FileDropzone } from '../components/ui/FileDropzone';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { StatStrip } from '../components/ui/StatStrip';
import { downloadBlob, downloadDataUrl } from '../utils/download';
import { formatBytes, hexToRgb, normalizeHex, removeBackgroundRgba } from '../utils/toolEngines';

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const b64 = dataUrl.split(',')[1] ?? '';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

// ==========================================
// 1. BACKGROUND REMOVER (01 IMAGES)
// ==========================================
export function BackgroundRemoverTool({ tool }: { tool: ToolMeta }) {
  const { setDroppedFile, consumeDroppedFile } = useStudio();
  const navigate = useNavigate();
  const [srcImg, setSrcImg] = useState<{ img: HTMLImageElement; name: string; w: number; h: number } | null>(null);
  const [bgHex, setBgHex] = useState('#F5F4F0');
  const [tolerance, setTolerance] = useState(42);
  const [feather, setFeather] = useState(14);
  const [clearedPct, setClearedPct] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const loadImageUrl = (url: string, name: string, isObjectUrl = false) => {
    if (objectUrlRef.current && objectUrlRef.current !== url) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (isObjectUrl) {
      objectUrlRef.current = url;
    }
    const img = new Image();
    img.onload = () => {
      // Auto-sample top-left corner pixel as default background color
      const probe = document.createElement('canvas');
      probe.width = 4;
      probe.height = 4;
      const pCtx = probe.getContext('2d', { willReadFrequently: true })!;
      pCtx.drawImage(img, 0, 0, 4, 4);
      const px = pCtx.getImageData(0, 0, 1, 1).data;
      const hex = `#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
      setBgHex(hex);
      setSrcImg({ img, name, w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () => {
      if (isObjectUrl && objectUrlRef.current === url) {
        URL.revokeObjectURL(url);
        objectUrlRef.current = null;
      }
    };
    img.src = url;
  };

  const loadSampleGraphic = () => {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 480;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#E8F4EA';
    ctx.fillRect(0, 0, 720, 480);
    // Bold geometric badge subject in center
    ctx.fillStyle = '#0A0A0A';
    ctx.beginPath();
    ctx.roundRect(170, 90, 380, 300, 28);
    ctx.fill();
    ctx.fillStyle = '#FF3B1D';
    ctx.beginPath();
    ctx.arc(360, 200, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CUTOUT READY', 360, 326);
    loadImageUrl(c.toDataURL('image/png'), 'sample-badge.png');
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff && handoff.type.startsWith('image/')) {
      loadImageUrl(URL.createObjectURL(handoff), handoff.name, true);
    } else {
      loadSampleGraphic();
    }
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!srcImg || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = srcImg.w;
    canvas.height = srcImg.h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.clearRect(0, 0, srcImg.w, srcImg.h);
    ctx.drawImage(srcImg.img, 0, 0);
    const frame = ctx.getImageData(0, 0, srcImg.w, srcImg.h);
    const rgbTarget = hexToRgb(bgHex) ?? { r: 255, g: 255, b: 255 };
    const { output, clearedPixels } = removeBackgroundRgba(frame.data, rgbTarget, tolerance, feather);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(output), srcImg.w, srcImg.h), 0, 0);
    setClearedPct(Math.round((clearedPixels / Math.max(1, srcImg.w * srcImg.h)) * 100));
  }, [srcImg, bgHex, tolerance, feather]);

  const sendToPdf = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const bytes = dataUrlToUint8Array(url);
    setDroppedFile(new File([bytes.buffer as ArrayBuffer], 'transparent-cutout.png', { type: 'image/png' }));
    navigate('/tools/image-to-pdf');
  };

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <BrutalButton size="sm" onClick={loadSampleGraphic} icon={<Sparkles className="w-3.5 h-3.5" />}>
          Load Sample
        </BrutalButton>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <FileDropzone
            compact
            accept="image/*"
            title="Drop image to remove background"
            description="Auto-detects backdrop color or lets you pick any color to make transparent."
            onFiles={(files) => {
              if (files[0]) loadImageUrl(URL.createObjectURL(files[0]), files[0].name, true);
            }}
          />

          <BrutalCard className="space-y-4">
            <div className="flex items-end gap-3">
              <div className="space-y-1.5">
                <label htmlFor="bg-color-pick" className="text-xs font-semibold block">
                  Backdrop Color
                </label>
                <input
                  id="bg-color-pick"
                  type="color"
                  value={normalizeHex(bgHex, '#F5F4F0')}
                  onChange={(e) => setBgHex(e.target.value.toUpperCase())}
                  className="w-12 h-10 rounded-[8px] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] cursor-pointer"
                />
              </div>
              <BrutalInput
                label="Target HEX"
                mono
                value={bgHex}
                onChange={(e) => setBgHex(e.target.value)}
                className="flex-1"
              />
            </div>

            <BrutalSlider label="Color Tolerance" value={tolerance} min={5} max={140} onChange={setTolerance} />
            <BrutalSlider label="Edge Feathering" value={feather} min={0} max={48} onChange={setFeather} />

            <StatStrip
              items={[
                { label: 'Dimensions', value: srcImg ? `${srcImg.w}×${srcImg.h}` : '—' },
                { label: 'Removed Area', value: `${clearedPct}%`, accent: clearedPct > 0 },
              ]}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <BrutalButton
                variant="primary"
                className="w-full"
                icon={<Download className="w-4 h-4" />}
                onClick={() => {
                  if (canvasRef.current) {
                    downloadDataUrl(canvasRef.current.toDataURL('image/png'), 'background-removed.png');
                  }
                }}
              >
                Download PNG
              </BrutalButton>
              <BrutalButton variant="secondary" className="w-full" icon={<Send className="w-4 h-4" />} onClick={sendToPdf}>
                Send to PDF
              </BrutalButton>
            </div>
          </BrutalCard>
        </div>

        <BrutalCard className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
            <span>Transparent PNG Cutout Preview</span>
            <span>Click image to pick another color</span>
          </div>
          <div className="flex-1 min-h-[380px] checkerboard-bg rounded-[8px] border border-[#0A0A0A]/15 dark:border-[#2E2E34] p-4 flex items-center justify-center overflow-hidden">
            <canvas
              ref={canvasRef}
              onClick={(e) => {
                if (!srcImg || !canvasRef.current) return;
                const rect = canvasRef.current.getBoundingClientRect();
                const x = Math.floor(((e.clientX - rect.left) / rect.width) * srcImg.w);
                const y = Math.floor(((e.clientY - rect.top) / rect.height) * srcImg.h);
                const temp = document.createElement('canvas');
                temp.width = srcImg.w;
                temp.height = srcImg.h;
                const tCtx = temp.getContext('2d', { willReadFrequently: true })!;
                tCtx.drawImage(srcImg.img, 0, 0);
                const clampedX = Math.max(0, Math.min(srcImg.w - 1, x));
                const clampedY = Math.max(0, Math.min(srcImg.h - 1, y));
                const p = tCtx.getImageData(clampedX, clampedY, 1, 1).data;
                setBgHex(`#${[p[0], p[1], p[2]].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`);
              }}
              className="max-w-full max-h-[420px] object-contain cursor-crosshair"
            />
          </div>
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

// ==========================================
// 2. SIGN PDF (02 PDF)
// ==========================================
export function SignPdfTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [fileName, setFileName] = useState('agreement-sample.pdf');
  const [pageCount, setPageCount] = useState(0);
  const [targetPage, setTargetPage] = useState(1);
  const [sigMode, setSigMode] = useState<'draw' | 'type'>('draw');
  const [typedName, setTypedName] = useState('Alex Rivera');
  const [inkColor, setInkColor] = useState('#0A0A0A');
  const [posX, setPosX] = useState(62);
  const [posY, setPosY] = useState(78);
  const [sigWidthPct, setSigWidthPct] = useState(28);
  const [sigDataUrl, setSigDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const padRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);

  const loadSamplePdf = async () => {
    setError(null);
    const doc = await PDFDocument.create();
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const reg = await doc.embedFont(StandardFonts.Helvetica);
    const page = doc.addPage([595.28, 841.89]);
    page.drawText('SERVICE AGREEMENT — LOCAL SIGNING SAMPLE', { x: 52, y: 760, size: 16, font: bold });
    page.drawText('This sample PDF was generated in your browser so you can test placing your signature.', {
      x: 52,
      y: 720,
      size: 11,
      font: reg,
    });
    page.drawText('Authorized Signature:', { x: 350, y: 210, size: 11, font: bold });
    page.drawLine({ start: { x: 350, y: 150 }, end: { x: 540, y: 150 }, thickness: 1 });
    const bytes = await doc.save();
    setPdfBytes(bytes);
    setPageCount(1);
    setTargetPage(1);
    setFileName('agreement-sample.pdf');
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff && (handoff.type === 'application/pdf' || handoff.name.toLowerCase().endsWith('.pdf'))) {
      handleLoadPdf(handoff);
    } else {
      loadSamplePdf();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Render typed signature whenever in type mode
  useEffect(() => {
    if (sigMode !== 'type') return;
    const c = document.createElement('canvas');
    c.width = 520;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = inkColor;
    ctx.font = 'italic 64px Georgia, serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(typedName || 'Signature', 20, 86);
    setSigDataUrl(c.toDataURL('image/png'));
  }, [sigMode, typedName, inkColor]);

  const clearPad = () => {
    const c = padRef.current;
    if (!c) return;
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
    setSigDataUrl(null);
  };

  const getPadPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = padRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  };

  const handleLoadPdf = async (file: File) => {
    setError(null);
    try {
      const arr = new Uint8Array(await file.arrayBuffer());
      const parsed = await PDFDocument.load(arr);
      setPdfBytes(arr);
      setPageCount(parsed.getPageCount());
      setTargetPage(parsed.getPageCount());
      setFileName(file.name);
    } catch {
      setError('Could not read PDF file. Ensure it is not password-protected.');
    }
  };

  const exportSignedPdf = async () => {
    if (!pdfBytes || !sigDataUrl) return;
    setError(null);
    try {
      const doc = await PDFDocument.load(pdfBytes);
      const pngBytes = dataUrlToUint8Array(sigDataUrl);
      const sigImg = await doc.embedPng(pngBytes);
      const idx = Math.min(Math.max(0, targetPage - 1), doc.getPageCount() - 1);
      const page = doc.getPage(idx);
      const { width, height } = page.getSize();
      const drawW = (sigWidthPct / 100) * width;
      const drawH = (sigImg.height / sigImg.width) * drawW;
      const drawX = (posX / 100) * width - drawW / 2;
      const drawY = height - (posY / 100) * height - drawH / 2;

      page.drawImage(sigImg, {
        x: Math.max(8, Math.min(width - drawW - 8, drawX)),
        y: Math.max(8, Math.min(height - drawH - 8, drawY)),
        width: drawW,
        height: drawH,
      });

      const signed = await doc.save();
      downloadBlob(
        new Blob([signed.buffer as ArrayBuffer], { type: 'application/pdf' }),
        `signed-${fileName || 'document.pdf'}`
      );
    } catch {
      setError('Failed to embed signature into this PDF.');
    }
  };

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <BrutalButton size="sm" onClick={loadSamplePdf} icon={<Sparkles className="w-3.5 h-3.5" />}>
          Load Sample PDF
        </BrutalButton>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <FileDropzone
            compact
            accept="application/pdf,.pdf"
            title="Drop PDF to sign locally"
            description="Draw or type your signature and stamp it directly onto any page."
            onFiles={(files) => files[0] && handleLoadPdf(files[0])}
          />

          {error && (
            <div className="p-3 rounded-[8px] border-[1.5px] border-[#DC2626] text-xs font-medium text-[#DC2626]" role="alert">
              {error}
            </div>
          )}

          <BrutalCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SegmentedControl
                ariaLabel="Signature input mode"
                value={sigMode}
                onChange={setSigMode}
                options={[
                  { value: 'draw', label: 'Draw Signature' },
                  { value: 'type', label: 'Type Signature' },
                ]}
              />
              <div className="flex items-center gap-1.5">
                {['#0A0A0A', '#1D4ED8', '#DC2626'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Ink color ${c}`}
                    onClick={() => setInkColor(c)}
                    style={{ backgroundColor: c }}
                    className={`w-6 h-6 rounded-[6px] border-[1.5px] cursor-pointer ${
                      inkColor === c ? 'ring-2 ring-[#FF3B1D] ring-offset-1' : 'border-[#0A0A0A]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {sigMode === 'draw' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">Signature Pad</span>
                  <button
                    type="button"
                    onClick={clearPad}
                    className="font-mono text-[#DC2626] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Clear
                  </button>
                </div>
                <canvas
                  ref={padRef}
                  width={520}
                  height={160}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    drawingRef.current = true;
                    const ctx = padRef.current!.getContext('2d')!;
                    const pt = getPadPoint(e);
                    ctx.strokeStyle = inkColor;
                    ctx.lineWidth = 4;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    ctx.beginPath();
                    ctx.moveTo(pt.x, pt.y);
                    ctx.lineTo(pt.x + 0.1, pt.y);
                    ctx.stroke();
                  }}
                  onPointerMove={(e) => {
                    if (!drawingRef.current) return;
                    const ctx = padRef.current!.getContext('2d')!;
                    const pt = getPadPoint(e);
                    ctx.lineTo(pt.x, pt.y);
                    ctx.stroke();
                  }}
                  onPointerUp={() => {
                    if (!drawingRef.current) return;
                    drawingRef.current = false;
                    if (padRef.current) setSigDataUrl(padRef.current.toDataURL('image/png'));
                  }}
                  onPointerCancel={() => {
                    if (!drawingRef.current) return;
                    drawingRef.current = false;
                    if (padRef.current) setSigDataUrl(padRef.current.toDataURL('image/png'));
                  }}
                  className="w-full h-32 rounded-[8px] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] bg-white touch-none cursor-crosshair"
                />
              </div>
            ) : (
              <BrutalInput
                label="Typed Signature Text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder="Type your name"
              />
            )}

            {pageCount > 1 && (
              <BrutalSelect
                label="Target Page"
                value={String(targetPage)}
                onChange={(e) => setTargetPage(Number(e.target.value))}
                options={Array.from({ length: pageCount }, (_, i) => ({
                  value: String(i + 1),
                  label: `Page ${i + 1} of ${pageCount}`,
                }))}
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <BrutalSlider label="Horizontal (X)" value={posX} min={15} max={85} unit="%" onChange={setPosX} />
              <BrutalSlider label="Vertical (Y)" value={posY} min={10} max={92} unit="%" onChange={setPosY} />
            </div>
            <BrutalSlider label="Signature Size" value={sigWidthPct} min={12} max={55} unit="%" onChange={setSigWidthPct} />

            <BrutalButton
              variant="primary"
              className="w-full"
              disabled={!pdfBytes || !sigDataUrl}
              icon={<Download className="w-4 h-4" />}
              onClick={exportSignedPdf}
            >
              Download Signed PDF
            </BrutalButton>
          </BrutalCard>
        </div>

        <BrutalCard className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
            <span>Signature Placement Sheet ({fileName})</span>
            <span>Page {targetPage} of {Math.max(1, pageCount)}</span>
          </div>
          <div className="flex-1 brutal-grid-bg rounded-[8px] border border-[#0A0A0A]/15 dark:border-[#2E2E34] p-6 flex items-center justify-center">
            <div
              className="relative w-full max-w-[400px] bg-white border-[1.5px] border-[#0A0A0A] rounded-[4px] brutal-shadow-sm overflow-hidden"
              style={{ aspectRatio: '210 / 297' }}
            >
              {/* Subtle document layout guide lines */}
              <div className="p-6 space-y-3 opacity-35 pointer-events-none">
                <div className="h-4 w-3/4 bg-[#0A0A0A] rounded-[2px]" />
                <div className="h-2.5 w-full bg-[#0A0A0A]/40 rounded-[2px]" />
                <div className="h-2.5 w-5/6 bg-[#0A0A0A]/40 rounded-[2px]" />
                <div className="h-2.5 w-11/12 bg-[#0A0A0A]/40 rounded-[2px]" />
                <div className="pt-8 space-y-2">
                  <div className="h-2.5 w-full bg-[#0A0A0A]/30 rounded-[2px]" />
                  <div className="h-2.5 w-4/5 bg-[#0A0A0A]/30 rounded-[2px]" />
                </div>
              </div>

              {sigDataUrl ? (
                <img
                  src={sigDataUrl}
                  alt="Signature placement preview"
                  style={{
                    left: `${posX}%`,
                    top: `${posY}%`,
                    width: `${sigWidthPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className="absolute pointer-events-none border border-dashed border-[#FF3B1D] p-1 bg-[#FF3B1D]/5"
                />
              ) : (
                <div
                  style={{ left: `${posX}%`, top: `${posY}%`, transform: 'translate(-50%, -50%)' }}
                  className="absolute px-3 py-1.5 border border-dashed border-[#FF3B1D] text-[11px] font-mono text-[#FF3B1D] rounded-[4px] whitespace-nowrap"
                >
                  <PenTool className="w-3 h-3 inline mr-1" />
                  Draw or type signature
                </div>
              )}
            </div>
          </div>
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

// ==========================================
// 3. VOICE & SCREEN RECORDER (12 MEDIA)
// ==========================================
export function MediaRecorderTool({ tool }: { tool: ToolMeta }) {
  const [mode, setMode] = useState<'audio' | 'screen'>('audio');
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const [clipBlob, setClipBlob] = useState<Blob | null>(null);
  const [clipType, setClipType] = useState<'audio' | 'screen'>('audio');
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const clipUrlRef = useRef<string | null>(null);

  const cleanupStream = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupStream();
      if (clipUrlRef.current) {
        URL.revokeObjectURL(clipUrlRef.current);
        clipUrlRef.current = null;
      }
    };
  }, []);

  const startRecording = async () => {
    setError(null);
    try {
      if (typeof MediaRecorder === 'undefined') {
        throw new Error('MediaRecorder API is not supported in this browser.');
      }
      const stream =
        mode === 'audio'
          ? await navigator.mediaDevices.getUserMedia({ audio: true })
          : await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });

      streamRef.current = stream;
      const chunks: BlobPart[] = [];
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;

      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = () => {
        const mime = rec.mimeType || (mode === 'audio' ? 'audio/webm' : 'video/webm');
        const blob = new Blob(chunks, { type: mime });
        const url = URL.createObjectURL(blob);
        setClipBlob(blob);
        setClipType(mode);
        setClipUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          clipUrlRef.current = url;
          return url;
        });
        cleanupStream();
        setRecording(false);
      };

      stream.getTracks()[0]?.addEventListener('ended', () => {
        if (rec.state !== 'inactive') rec.stop();
      });

      rec.start();
      setSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      setError(
        mode === 'audio'
          ? 'Microphone access was denied or unavailable on this device.'
          : 'Screen recording was cancelled or is not supported in this browser.'
      );
      cleanupStream();
      setRecording(false);
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const fmtTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <BrutalCard className="lg:col-span-5 space-y-5">
          <div className="space-y-2">
            <span className="text-xs font-semibold block">Capture Source</span>
            <SegmentedControl
              ariaLabel="Recording mode"
              value={mode}
              onChange={(v) => !recording && setMode(v)}
              options={[
                { value: 'audio', label: 'Voice (Mic)' },
                { value: 'screen', label: 'Screen Video' },
              ]}
            />
          </div>

          {error && (
            <div className="p-3 rounded-[8px] border-[1.5px] border-[#DC2626] text-xs font-medium text-[#DC2626]" role="alert">
              {error}
            </div>
          )}

          <div className="p-5 rounded-[8px] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] bg-[#F5F4F0] dark:bg-[#0B0B0C] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {mode === 'audio' ? <Mic className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
              <span className="text-sm font-semibold">{recording ? 'Recording locally...' : 'Ready to record'}</span>
            </div>
            <span className="font-mono text-2xl font-bold tabular-nums text-[#FF3B1D]">{fmtTime(seconds)}</span>
          </div>

          <div className="flex gap-2">
            {!recording ? (
              <BrutalButton
                variant="accent"
                className="w-full"
                icon={<Circle className="w-4 h-4 fill-current" />}
                onClick={startRecording}
              >
                Start {mode === 'audio' ? 'Voice' : 'Screen'} Recording
              </BrutalButton>
            ) : (
              <BrutalButton
                variant="primary"
                className="w-full"
                icon={<Square className="w-4 h-4 fill-current" />}
                onClick={stopRecording}
              >
                Stop Recording ({fmtTime(seconds)})
              </BrutalButton>
            )}
          </div>
        </BrutalCard>

        <BrutalCard className="lg:col-span-7 flex flex-col justify-between gap-4 min-h-[340px]">
          <div className="flex items-center justify-between text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
            <span>Recorded Clip Preview</span>
            <span>{clipBlob ? formatBytes(clipBlob.size) : 'No recording yet'}</span>
          </div>

          {clipUrl ? (
            <div className="space-y-4">
              {clipType === 'audio' ? (
                <audio controls src={clipUrl} className="w-full" />
              ) : (
                <video controls src={clipUrl} className="w-full max-h-[360px] rounded-[8px] bg-black" />
              )}
              <BrutalButton
                variant="primary"
                icon={<Download className="w-4 h-4" />}
                onClick={() => {
                  if (!clipBlob) return;
                  downloadBlob(clipBlob, `recording-${clipType}-${Date.now()}.webm`);
                }}
              >
                Download {clipType === 'audio' ? 'Audio' : 'Video'} (.webm)
              </BrutalButton>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 brutal-grid-bg rounded-[8px] border border-[#0A0A0A]/15 dark:border-[#2E2E34] p-8">
              <Eraser className="w-6 h-6 hidden" />
              <p className="text-sm text-[#52524E] dark:text-[#A1A19A] max-w-sm">
                Start a voice note or screen capture on the left. Everything records locally in browser memory with zero cloud uploads.
              </p>
            </div>
          )}
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

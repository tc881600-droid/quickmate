import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { ArrowDown, ArrowUp, Camera, Crop, Download, Image as ImageIcon, ScanLine, Send, Sparkles, Trash2, X } from 'lucide-react';
import { ToolMeta } from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { ToolWorkspaceLayout } from '../components/ui/ToolWorkspaceLayout';
import { BrutalButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { BrutalCheckbox, BrutalInput, BrutalSelect, BrutalSlider, BrutalTextarea } from '../components/ui/BrutalFields';
import { CopyButton } from '../components/ui/CopyButton';
import { FileDropzone } from '../components/ui/FileDropzone';
import { StatStrip } from '../components/ui/StatStrip';
import { downloadBlob, downloadDataUrl } from '../utils/download';
import {
  calculateDateSpan,
  calculatePercentages,
  detectDocumentBounds,
  DocumentBounds,
  formatBytes,
  hexToRgb,
  rgbToCmyk,
  rgbToHsl,
  toWinAnsiSafe,
} from '../utils/toolEngines';

interface QueuedImage {
  id: string;
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  size: number;
}

function makeSampleImage(title: string, accent: string, bg: string): QueuedImage {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 900, 640);
  ctx.strokeStyle = 'rgba(10,10,10,0.08)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 900; x += 45) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 640);
    ctx.stroke();
  }
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(64, 64, 772, 130);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(710, 410, 125, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F5F4F0';
  ctx.font = '700 44px sans-serif';
  ctx.fillText(title, 96, 142);
  ctx.fillStyle = '#0A0A0A';
  ctx.font = '600 24px monospace';
  ctx.fillText('CONVERTED TO PDF LOCALLY · 900 × 640', 64, 420);

  const dataUrl = canvas.toDataURL('image/png');
  return {
    id: `${title}-${Date.now()}-${Math.random()}`,
    name: `${title.toLowerCase().replace(/\s+/g, '-')}.png`,
    dataUrl,
    width: 900,
    height: 640,
    size: Math.round((dataUrl.length * 3) / 4),
  };
}

function fileToNormalizedPngDataUrl(file: File): Promise<QueuedImage> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      URL.revokeObjectURL(objectUrl);
      resolve({
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        name: file.name,
        dataUrl,
        width: img.naturalWidth,
        height: img.naturalHeight,
        size: file.size,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to read image ${file.name}`));
    };
    img.src = objectUrl;
  });
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const b64 = dataUrl.split(',')[1] ?? '';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

// ==========================================
// 1. IMAGE TO PDF
// ==========================================
export function ImageToPdfTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [images, setImages] = useState<QueuedImage[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [margin, setMargin] = useState(28);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Live Camera Capture + Auto-Crop Document Scanner state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState<'live' | 'simulated'>('live');
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);
  const [autoCropEnabled, setAutoCropEnabled] = useState(true);
  const [enhanceScan, setEnhanceScan] = useState(false);
  const [liveBounds, setLiveBounds] = useState<DocumentBounds | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const simCanvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
    setLiveBounds(null);
    setCameraNotice(null);
  };

  const drawSimulatedDocumentFrame = (canvas: HTMLCanvasElement, pageNum: number) => {
    canvas.width = 720;
    canvas.height = 540;
    const ctx = canvas.getContext('2d')!;
    // Dark desk background
    ctx.fillStyle = '#262422';
    ctx.fillRect(0, 0, 720, 540);
    // Subtle desk wood grain lines
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 540; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(720, y);
      ctx.stroke();
    }
    // Bright white document sheet inside desk frame
    const dx = 155;
    const dy = 52;
    const dw = 410;
    const dh = 436;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(dx, dy, dw, dh);
    ctx.fillStyle = '#0A0A0A';
    ctx.fillRect(dx + 28, dy + 32, dw - 56, 48);
    ctx.fillStyle = '#FF3B1D';
    ctx.fillRect(dx + 28, dy + 94, 96, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 22px sans-serif';
    ctx.fillText(`SCANNED DOCUMENT #${pageNum}`, dx + 42, dy + 64);
    ctx.fillStyle = '#222222';
    ctx.font = '500 14px monospace';
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(dx + 28, dy + 132 + i * 30, dw - (i % 3 === 2 ? 120 : 56), 10);
    }
  };

  const openCameraScanner = async () => {
    setError(null);
    setCameraNotice(null);
    setCameraOpen(true);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera API unavailable');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraMode('live');
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 40);
    } catch {
      setCameraMode('simulated');
      setCameraNotice('No hardware camera detected — demo scanner active so you can test auto-crop capture.');
    }
  };

  useEffect(() => {
    if (!cameraOpen) return;
    const probeCanvas = document.createElement('canvas');
    const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });

    const interval = window.setInterval(() => {
      if (!probeCtx) return;
      if (cameraMode === 'simulated' && simCanvasRef.current) {
        drawSimulatedDocumentFrame(simCanvasRef.current, images.length + 1);
        const sw = 180;
        const sh = 135;
        probeCanvas.width = sw;
        probeCanvas.height = sh;
        probeCtx.drawImage(simCanvasRef.current, 0, 0, sw, sh);
        const imgData = probeCtx.getImageData(0, 0, sw, sh);
        setLiveBounds(detectDocumentBounds(imgData.data, sw, sh, 38));
      } else if (cameraMode === 'live' && videoRef.current && videoRef.current.videoWidth > 0) {
        const vw = videoRef.current.videoWidth;
        const vh = videoRef.current.videoHeight;
        const sw = 180;
        const sh = Math.max(40, Math.round((vh / vw) * sw));
        probeCanvas.width = sw;
        probeCanvas.height = sh;
        probeCtx.drawImage(videoRef.current, 0, 0, sw, sh);
        const imgData = probeCtx.getImageData(0, 0, sw, sh);
        setLiveBounds(detectDocumentBounds(imgData.data, sw, sh, 38));
      }
    }, 180);

    return () => {
      window.clearInterval(interval);
    };
  }, [cameraOpen, cameraMode, images.length]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const captureFromScanner = () => {
    let sourceEl: HTMLVideoElement | HTMLCanvasElement | null = null;
    let srcW = 0;
    let srcH = 0;

    if (cameraMode === 'live' && videoRef.current && videoRef.current.videoWidth > 0) {
      sourceEl = videoRef.current;
      srcW = videoRef.current.videoWidth;
      srcH = videoRef.current.videoHeight;
    } else if (simCanvasRef.current) {
      drawSimulatedDocumentFrame(simCanvasRef.current, images.length + 1);
      sourceEl = simCanvasRef.current;
      srcW = simCanvasRef.current.width;
      srcH = simCanvasRef.current.height;
    }
    if (!sourceEl || srcW === 0 || srcH === 0) return;

    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = srcW;
    fullCanvas.height = srcH;
    const fullCtx = fullCanvas.getContext('2d', { willReadFrequently: true })!;
    fullCtx.drawImage(sourceEl, 0, 0, srcW, srcH);

    // Run fresh auto-crop edge detection on the captured frame
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (autoCropEnabled) {
      const probeW = 200;
      const probeH = Math.max(40, Math.round((srcH / srcW) * probeW));
      const pCanvas = document.createElement('canvas');
      pCanvas.width = probeW;
      pCanvas.height = probeH;
      const pCtx = pCanvas.getContext('2d', { willReadFrequently: true })!;
      pCtx.drawImage(fullCanvas, 0, 0, probeW, probeH);
      const b = detectDocumentBounds(pCtx.getImageData(0, 0, probeW, probeH).data, probeW, probeH, 38);
      if (b.detected) {
        sx = Math.round((b.x / probeW) * srcW);
        sy = Math.round((b.y / probeH) * srcH);
        sw = Math.max(32, Math.round((b.w / probeW) * srcW));
        sh = Math.max(32, Math.round((b.h / probeH) * srcH));
      }
    }

    const outCanvas = document.createElement('canvas');
    outCanvas.width = sw;
    outCanvas.height = sh;
    const outCtx = outCanvas.getContext('2d', { willReadFrequently: true })!;
    if (enhanceScan) {
      outCtx.filter = 'grayscale(100%) contrast(155%) brightness(106%)';
    }
    outCtx.drawImage(fullCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

    const dataUrl = outCanvas.toDataURL('image/jpeg', 0.92);
    const pageIdx = images.length + 1;
    setImages((prev) => [
      ...prev,
      {
        id: `scan-${Date.now()}-${Math.random()}`,
        name: `scanned-page-${String(pageIdx).padStart(2, '0')}${autoCropEnabled ? '-autocrop' : ''}.jpg`,
        dataUrl,
        width: sw,
        height: sh,
        size: Math.round((dataUrl.length * 3) / 4),
      },
    ]);
  };

  const autoCropQueuedImage = (id: string) => {
    const target = images.find((i) => i.id === id);
    if (!target) return;
    const img = new Image();
    img.onload = () => {
      const probeW = 200;
      const probeH = Math.max(40, Math.round((img.naturalHeight / img.naturalWidth) * probeW));
      const pCanvas = document.createElement('canvas');
      pCanvas.width = probeW;
      pCanvas.height = probeH;
      const pCtx = pCanvas.getContext('2d', { willReadFrequently: true })!;
      pCtx.drawImage(img, 0, 0, probeW, probeH);
      const b = detectDocumentBounds(pCtx.getImageData(0, 0, probeW, probeH).data, probeW, probeH, 36);
      if (!b.detected) return;
      const sx = Math.round((b.x / probeW) * img.naturalWidth);
      const sy = Math.round((b.y / probeH) * img.naturalHeight);
      const sw = Math.max(32, Math.round((b.w / probeW) * img.naturalWidth));
      const sh = Math.max(32, Math.round((b.h / probeH) * img.naturalHeight));
      const out = document.createElement('canvas');
      out.width = sw;
      out.height = sh;
      out.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const croppedUrl = out.toDataURL('image/jpeg', 0.92);
      setImages((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, dataUrl: croppedUrl, width: sw, height: sh, size: Math.round((croppedUrl.length * 3) / 4) }
            : item
        )
      );
    };
    img.src = target.dataUrl;
  };

  const addFiles = async (files: File[]) => {
    setError(null);
    const loaded: QueuedImage[] = [];
    for (const file of files) {
      try {
        loaded.push(await fileToNormalizedPngDataUrl(file));
      } catch {
        setError(`Skipped "${file.name}" — unsupported image format.`);
      }
    }
    setImages((prev) => [...prev, ...loaded]);
  };

  const loadSamples = () => {
    setImages([
      makeSampleImage('PHOTO SHEET 01', '#FF3B1D', '#F5F4F0'),
      makeSampleImage('PHOTO SHEET 02', '#2563EB', '#EAE8E1'),
    ]);
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff && handoff.type.startsWith('image/')) {
      addFiles([handoff]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    if (images.length === 0) {
      setPdfBytes(null);
      return;
    }

    const buildPdf = async () => {
      try {
        const doc = await PDFDocument.create();
        doc.setTitle('Images to PDF');
        doc.setCreator('QuickMate Local Studio');

        for (const item of images) {
          const bytes = dataUrlToUint8Array(item.dataUrl);
          const embedded = item.dataUrl.startsWith('data:image/png')
            ? await doc.embedPng(bytes)
            : await doc.embedJpg(bytes);

          let pW = 595.28;
          let pH = 841.89;
          if (pageSize === 'letter') {
            pW = 612;
            pH = 792;
          } else if (pageSize === 'fit') {
            pW = embedded.width + margin * 2;
            pH = embedded.height + margin * 2;
          }

          if (pageSize !== 'fit' && orientation === 'landscape') {
            [pW, pH] = [pH, pW];
          }

          const page = doc.addPage([pW, pH]);
          const availW = Math.max(10, pW - margin * 2);
          const availH = Math.max(10, pH - margin * 2);
          const scale = Math.min(availW / embedded.width, availH / embedded.height);
          const drawW = embedded.width * scale;
          const drawH = embedded.height * scale;

          page.drawImage(embedded, {
            x: (pW - drawW) / 2,
            y: (pH - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }

        const saved = await doc.save();
        if (!active) return;
        setPdfBytes(saved);
      } catch {
        if (active) setError('Could not build PDF from the selected images.');
      }
    };

    buildPdf();
    return () => {
      active = false;
    };
  }, [images, pageSize, orientation, margin]);

  const moveImage = (idx: number, dir: -1 | 1) => {
    setImages((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <>
          <BrutalButton
            size="sm"
            variant={cameraOpen ? 'accent' : 'secondary'}
            onClick={() => (cameraOpen ? stopCamera() : openCameraScanner())}
            icon={<Camera className="w-3.5 h-3.5" />}
          >
            {cameraOpen ? 'Close Scanner' : 'Live Scan'}
          </BrutalButton>
          <BrutalButton size="sm" onClick={loadSamples} icon={<Sparkles className="w-3.5 h-3.5" />}>
            Load Sample Images
          </BrutalButton>
        </>
      }
    >
      <div className="space-y-5">
        {cameraOpen && (
          <BrutalCard className="space-y-4" data-testid="live-camera-scanner">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ScanLine className="w-4 h-4 text-[#FF3B1D]" />
                <span className="font-display font-bold text-sm">
                  Live Capture & Auto-Crop Scanner
                </span>
              </div>
              <button
                type="button"
                aria-label="Close live scanner"
                onClick={stopCamera}
                className="p-1.5 rounded-[6px] border border-[#0A0A0A]/25 dark:border-[#34343B] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {cameraNotice && (
              <p className="text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">{cameraNotice}</p>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-7 relative rounded-[8px] overflow-hidden border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] bg-[#0B0B0C] aspect-[4/3]">
                {cameraMode === 'live' ? (
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <canvas ref={simCanvasRef} className="w-full h-full object-contain" />
                )}

                {autoCropEnabled && liveBounds?.detected && (
                  <div
                    data-testid="autocrop-overlay"
                    style={{
                      left: `${liveBounds.xPct}%`,
                      top: `${liveBounds.yPct}%`,
                      width: `${liveBounds.wPct}%`,
                      height: `${liveBounds.hPct}%`,
                    }}
                    className="absolute border-2 border-[#FF3B1D] bg-[#FF3B1D]/10 pointer-events-none transition-all duration-150"
                  >
                    <span className="absolute -top-5 left-0 px-1.5 py-0.5 text-[10px] font-mono bg-[#FF3B1D] text-white rounded-[4px] whitespace-nowrap">
                      Auto-Crop {liveBounds.wPct}%×{liveBounds.hPct}%
                    </span>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-3">
                <p className="text-xs leading-relaxed text-[#52524E] dark:text-[#A1A19A]">
                  Point at a receipt, notebook, or printed page. Auto-crop detects document edges automatically and trims background desk margins on capture.
                </p>
                <div className="space-y-1">
                  <BrutalCheckbox
                    label="Auto-crop document edges on capture"
                    checked={autoCropEnabled}
                    onChange={setAutoCropEnabled}
                  />
                  <BrutalCheckbox
                    label="Enhance contrast (B&W document scan)"
                    checked={enhanceScan}
                    onChange={setEnhanceScan}
                  />
                </div>
                <BrutalButton
                  variant="primary"
                  className="w-full"
                  icon={<Camera className="w-4 h-4" />}
                  onClick={captureFromScanner}
                >
                  Capture & Add PDF Page
                </BrutalButton>
              </div>
            </div>
          </BrutalCard>
        )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <FileDropzone
            compact
            multiple
            accept="image/*"
            title="Drop JPG, PNG, or WebP images"
            description="Add one or many photos — each image becomes a crisp PDF page."
            onFiles={addFiles}
          />

          {error && (
            <div className="p-3 rounded-[8px] border-[1.5px] border-[#DC2626] text-xs font-medium text-[#DC2626]" role="alert">
              {error}
            </div>
          )}

          <BrutalCard className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <BrutalSelect
                label="Page Size"
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter' | 'fit')}
                options={[
                  { value: 'a4', label: 'A4 Standard' },
                  { value: 'letter', label: 'US Letter' },
                  { value: 'fit', label: 'Fit to Image' },
                ]}
              />
              <BrutalSelect
                label="Orientation"
                value={orientation}
                disabled={pageSize === 'fit'}
                onChange={(e) => setOrientation(e.target.value as 'portrait' | 'landscape')}
                options={[
                  { value: 'portrait', label: 'Portrait' },
                  { value: 'landscape', label: 'Landscape' },
                ]}
              />
            </div>

            <BrutalSlider label="Page Margin" value={margin} min={0} max={72} unit="px" onChange={setMargin} />

            <div className="space-y-2 pt-2 border-t border-[#0A0A0A]/15 dark:border-[#2E2E34]">
              <div className="flex items-center justify-between text-xs font-mono">
                <span>Pages ({images.length})</span>
                {images.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setImages([])}
                    className="text-[#DC2626] hover:underline cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {images.length === 0 ? (
                <p className="text-xs text-[#52524E] dark:text-[#A1A19A] py-2">
                  Drop photos above or click &ldquo;Load Sample Images&rdquo; to preview a multi-page PDF instantly.
                </p>
              ) : (
                <ul className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34] max-h-[220px] overflow-y-auto">
                  {images.map((img, idx) => (
                    <li key={img.id} className="py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={img.dataUrl}
                          alt={img.name}
                          className="w-9 h-9 object-cover rounded-[6px] border border-[#0A0A0A]/25 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{img.name}</p>
                          <p className="text-[11px] font-mono text-[#52524E] dark:text-[#A1A19A]">
                            Page {idx + 1} · {img.width}×{img.height}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={`Auto-crop ${img.name}`}
                          title="Auto-crop document edges"
                          onClick={() => autoCropQueuedImage(img.id)}
                          className="p-1.5 rounded-[6px] border border-[#0A0A0A]/25 dark:border-[#34343B] hover:border-[#FF3B1D] cursor-pointer"
                        >
                          <Crop className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${img.name} up`}
                          disabled={idx === 0}
                          onClick={() => moveImage(idx, -1)}
                          className="p-1.5 rounded-[6px] border border-[#0A0A0A]/25 dark:border-[#34343B] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${img.name} down`}
                          disabled={idx === images.length - 1}
                          onClick={() => moveImage(idx, 1)}
                          className="p-1.5 rounded-[6px] border border-[#0A0A0A]/25 dark:border-[#34343B] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${img.name}`}
                          onClick={() => setImages((prev) => prev.filter((x) => x.id !== img.id))}
                          className="p-1.5 rounded-[6px] border border-[#DC2626]/50 text-[#DC2626] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <BrutalButton
              variant="primary"
              className="w-full"
              disabled={!pdfBytes}
              icon={<Download className="w-4 h-4" />}
              onClick={() => {
                if (!pdfBytes) return;
                downloadBlob(new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' }), 'images-combined.pdf');
              }}
            >
              Download PDF ({images.length} {images.length === 1 ? 'Page' : 'Pages'})
            </BrutalButton>
          </BrutalCard>
        </div>

        <div className="lg:col-span-7">
          <BrutalCard className="h-full min-h-[440px] flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
              <span>Live PDF Page Preview</span>
              <span>{pdfBytes ? `${images.length} ${images.length === 1 ? 'page' : 'pages'} · ${formatBytes(pdfBytes.byteLength)}` : 'Waiting for images'}</span>
            </div>
            {images.length > 0 ? (
              <div
                data-testid="image-to-pdf-preview"
                className="flex-1 max-h-[540px] overflow-y-auto brutal-grid-bg rounded-[8px] border border-[#0A0A0A]/15 dark:border-[#2E2E34] p-4 sm:p-6 space-y-5"
              >
                {images.map((img, idx) => {
                  const aspectStyle =
                    pageSize === 'fit'
                      ? { aspectRatio: `${img.width + margin * 2} / ${img.height + margin * 2}` }
                      : pageSize === 'letter'
                        ? { aspectRatio: orientation === 'portrait' ? '8.5 / 11' : '11 / 8.5' }
                        : { aspectRatio: orientation === 'portrait' ? '210 / 297' : '297 / 210' };
                  const padPct = Math.min(18, Math.round((margin / 595) * 100));
                  return (
                    <div key={img.id} className="space-y-1.5 flex flex-col items-center">
                      <div
                        style={{ ...aspectStyle, padding: `${padPct}%` }}
                        className="w-full max-w-[380px] bg-white border-[1.5px] border-[#0A0A0A] rounded-[4px] brutal-shadow-sm flex items-center justify-center overflow-hidden"
                      >
                        <img
                          src={img.dataUrl}
                          alt={`PDF Page ${idx + 1}: ${img.name}`}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <span className="font-mono text-[11px] text-[#52524E] dark:text-[#A1A19A]">
                        Page {idx + 1} of {images.length} · {pageSize.toUpperCase()} {pageSize === 'fit' ? '' : orientation}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 brutal-grid-bg rounded-[8px] border border-[#0A0A0A]/15 dark:border-[#2E2E34] p-8 text-center">
                <ImageIcon className="w-8 h-8 text-[#52524E] dark:text-[#A1A19A]" />
                <p className="text-sm text-[#52524E] dark:text-[#A1A19A] max-w-sm">
                  Drop photos on the left or click &ldquo;Load Sample Images&rdquo; to preview and download a multi-page PDF.
                </p>
              </div>
            )}
          </BrutalCard>
        </div>
      </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

// ==========================================
// 2. COMPRESS PDF
// ==========================================
export function PdfCompressTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [originalBytes, setOriginalBytes] = useState<Uint8Array | null>(null);
  const [compressedBytes, setCompressedBytes] = useState<Uint8Array | null>(null);
  const [fileName, setFileName] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const compressPdfBytes = async (bytes: Uint8Array, name: string) => {
    setError(null);
    try {
      const src = await PDFDocument.load(bytes, { updateMetadata: false });
      const clean = await PDFDocument.create();
      const pages = await clean.copyPages(src, src.getPageIndices());
      pages.forEach((p) => clean.addPage(p));
      clean.setTitle('');
      clean.setAuthor('');
      clean.setSubject('');
      clean.setCreator('');
      clean.setProducer('');
      const optimized = await clean.save({ useObjectStreams: true, addDefaultPage: false });
      setOriginalBytes(bytes);
      setCompressedBytes(optimized);
      setPageCount(pages.length);
      setFileName(name);
    } catch {
      setError('Could not optimize this PDF. Ensure it is not password-encrypted.');
    }
  };

  const loadSample = async () => {
    const doc = await PDFDocument.create();
    doc.setTitle('Verbose Sample Report With Metadata');
    doc.setAuthor('Local Browser Studio Generator');
    doc.setKeywords(['report', 'draft', 'metadata', 'sample']);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    for (let i = 1; i <= 3; i++) {
      const p = doc.addPage([595, 842]);
      p.drawText(`Sample PDF Page ${i} — Ready for Stream Compression`, { x: 48, y: 760, size: 14, font });
    }
    const raw = await doc.save({ useObjectStreams: false });
    await compressPdfBytes(raw, 'sample-uncompressed.pdf');
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff && (handoff.type === 'application/pdf' || handoff.name.toLowerCase().endsWith('.pdf'))) {
      handoff
        .arrayBuffer()
        .then((buf) => compressPdfBytes(new Uint8Array(buf), handoff.name))
        .catch(() => setError('Could not read the dropped PDF file.'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const delta =
    originalBytes && compressedBytes
      ? Math.round(((originalBytes.byteLength - compressedBytes.byteLength) / Math.max(1, originalBytes.byteLength)) * 100)
      : 0;

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <BrutalButton size="sm" onClick={loadSample} icon={<Sparkles className="w-3.5 h-3.5" />}>
          Load Sample PDF
        </BrutalButton>
      }
    >
      <div className="space-y-5">
        <FileDropzone
          compact
          accept="application/pdf,.pdf"
          title="Drop a PDF to optimize & shrink locally"
          description="Rebuilds object streams and strips redundant metadata without uploading."
          onFiles={async (files) => {
            if (files[0]) {
              await compressPdfBytes(new Uint8Array(await files[0].arrayBuffer()), files[0].name);
            }
          }}
        />

        {error && (
          <div className="p-3 rounded-[8px] border-[1.5px] border-[#DC2626] text-xs font-medium text-[#DC2626]" role="alert">
            {error}
          </div>
        )}

        {originalBytes && compressedBytes && (
          <>
            <StatStrip
              items={[
                { label: 'Original Size', value: formatBytes(originalBytes.byteLength) },
                { label: 'Optimized Size', value: formatBytes(compressedBytes.byteLength) },
                { label: 'Pages', value: pageCount },
                { label: 'Reduction', value: `${delta >= 0 ? '-' : '+'}${Math.abs(delta)}%`, accent: delta > 0 },
              ]}
            />
            <BrutalCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-display font-bold text-base">compressed-{fileName || 'document.pdf'}</p>
                <p className="text-xs text-[#52524E] dark:text-[#A1A19A]">
                  Object streams packed and document metadata stripped locally in your browser.
                </p>
              </div>
              <BrutalButton
                variant="primary"
                icon={<Download className="w-4 h-4" />}
                onClick={() =>
                  downloadBlob(
                    new Blob([compressedBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
                    `compressed-${fileName || 'document.pdf'}`
                  )
                }
              >
                Download Compressed PDF
              </BrutalButton>
            </BrutalCard>
          </>
        )}
      </div>
    </ToolWorkspaceLayout>
  );
}

// ==========================================
// 3. TEXT TO PDF
// ==========================================
export function TextToPdfTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [title, setTitle] = useState('Project Brief — 2026');
  const [body, setBody] = useState(
    'This document was compiled directly inside your web browser with zero server uploads.\n\nUse Text to PDF to quickly turn meeting notes, short letters, code snippets, or plain text drafts into clean, paginated A4 or US Letter PDF files ready for sharing or printing.'
  );
  const [fontSize, setFontSize] = useState(12);
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff && (handoff.type.startsWith('text/') || /\.(txt|md|markdown)$/i.test(handoff.name))) {
      handoff
        .text()
        .then((content) => {
          setTitle(handoff.name.replace(/\.[^.]+$/, ''));
          setBody(content);
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    const render = async () => {
      try {
        const doc = await PDFDocument.create();
        const safeTitle = toWinAnsiSafe(title).trim();
        const safeBody = toWinAnsiSafe(body);
        doc.setTitle(safeTitle || 'Document');
        const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
        const fontReg = await doc.embedFont(StandardFonts.Helvetica);

        const dims: [number, number] = pageSize === 'a4' ? [595.28, 841.89] : [612, 792];
        const margin = 52;
        const maxWidth = dims[0] - margin * 2;
        const lineHeight = fontSize * 1.48;

        let page = doc.addPage(dims);
        let y = dims[1] - margin;

        if (safeTitle) {
          page.drawText(safeTitle, { x: margin, y, size: fontSize + 6, font: fontBold, color: rgb(0.04, 0.04, 0.04) });
          y -= (fontSize + 6) * 1.6;
          page.drawLine({
            start: { x: margin, y: y + 8 },
            end: { x: dims[0] - margin, y: y + 8 },
            thickness: 1.2,
            color: rgb(0.04, 0.04, 0.04),
          });
          y -= 12;
        }

        const paragraphs = safeBody.replace(/\r\n/g, '\n').split('\n');
        for (const para of paragraphs) {
          if (!para.trim()) {
            y -= lineHeight * 0.7;
            continue;
          }
          const words = para.split(/\s+/);
          let line = '';
          for (const word of words) {
            const candidate = line ? `${line} ${word}` : word;
            if (fontReg.widthOfTextAtSize(candidate, fontSize) > maxWidth && line) {
              if (y < margin + lineHeight) {
                page = doc.addPage(dims);
                y = dims[1] - margin;
              }
              page.drawText(line, { x: margin, y, size: fontSize, font: fontReg, color: rgb(0.12, 0.12, 0.12) });
              y -= lineHeight;
              line = word;
            } else {
              line = candidate;
            }
          }
          if (line) {
            if (y < margin + lineHeight) {
              page = doc.addPage(dims);
              y = dims[1] - margin;
            }
            page.drawText(line, { x: margin, y, size: fontSize, font: fontReg, color: rgb(0.12, 0.12, 0.12) });
            y -= lineHeight;
          }
        }

        const saved = await doc.save();
        if (!active) return;
        setError(null);
        setPdfBytes(saved);
        setPageCount(doc.getPageCount());
      } catch {
        if (!active) return;
        setError('Could not build PDF from the current text.');
        setPdfBytes(null);
      }
    };

    render();
    return () => {
      active = false;
    };
  }, [title, body, fontSize, pageSize]);

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <BrutalCard className="lg:col-span-5 space-y-4">
          <BrutalInput label="Document Heading" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <BrutalSelect
              label="Page Size"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter')}
              options={[
                { value: 'a4', label: 'A4' },
                { value: 'letter', label: 'US Letter' },
              ]}
            />
            <BrutalSlider label="Font Size" value={fontSize} min={9} max={18} unit="pt" onChange={setFontSize} />
          </div>
          <BrutalTextarea label="Document Text" mono={false} rows={12} value={body} onChange={(e) => setBody(e.target.value)} />
          {error && (
            <div className="p-2.5 rounded-[8px] border-[1.5px] border-[#DC2626] text-xs font-medium text-[#DC2626]" role="alert">
              {error}
            </div>
          )}
          <BrutalButton
            variant="primary"
            className="w-full"
            disabled={!pdfBytes}
            icon={<Download className="w-4 h-4" />}
            onClick={() => {
              if (!pdfBytes) return;
              downloadBlob(
                new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
                `${(title || 'document').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`
              );
            }}
          >
            Download PDF
          </BrutalButton>
        </BrutalCard>

        <BrutalCard className="lg:col-span-7 flex flex-col gap-3 min-h-[460px]">
          <div className="flex items-center justify-between text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
            <span>Live Document Sheet Preview ({pageSize.toUpperCase()})</span>
            <span>
              {pageCount} {pageCount === 1 ? 'page' : 'pages'}
              {pdfBytes ? ` · ${formatBytes(pdfBytes.byteLength)}` : ''}
            </span>
          </div>
          <div className="flex-1 brutal-grid-bg rounded-[8px] border border-[#0A0A0A]/15 dark:border-[#2E2E34] p-5 flex justify-center overflow-y-auto max-h-[540px]">
            <div
              className="w-full max-w-[460px] bg-white text-[#0A0A0A] border-[1.5px] border-[#0A0A0A] rounded-[4px] brutal-shadow-sm p-8 space-y-4 self-start"
              style={{ aspectRatio: pageSize === 'a4' ? '210 / 297' : '8.5 / 11' }}
            >
              {title.trim() && (
                <div className="pb-2.5 border-b border-[#0A0A0A]">
                  <h2 className="font-display font-bold leading-tight" style={{ fontSize: `${fontSize + 6}px` }}>
                    {title}
                  </h2>
                </div>
              )}
              <div
                className="whitespace-pre-wrap leading-relaxed text-[#1F1F1F]"
                style={{ fontSize: `${fontSize}px` }}
              >
                {body || 'Start typing to preview your formatted PDF document.'}
              </div>
            </div>
          </div>
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

// ==========================================
// 4. IMAGE CROPPER
// ==========================================
export function ImageCropTool({ tool }: { tool: ToolMeta }) {
  const { setDroppedFile, consumeDroppedFile } = useStudio();
  const navigate = useNavigate();
  const [imgObj, setImgObj] = useState<{ img: HTMLImageElement; name: string; w: number; h: number } | null>(null);
  const [cropX, setCropX] = useState(10);
  const [cropY, setCropY] = useState(10);
  const [cropW, setCropW] = useState(80);
  const [cropH, setCropH] = useState(80);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const loadDataUrl = (url: string, name: string, isObjectUrl = false) => {
    if (objectUrlRef.current && objectUrlRef.current !== url) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (isObjectUrl) {
      objectUrlRef.current = url;
    }
    const img = new Image();
    img.onload = () => {
      setImgObj({ img, name, w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () => {
      if (isObjectUrl && objectUrlRef.current === url) {
        URL.revokeObjectURL(url);
        objectUrlRef.current = null;
      }
    };
    img.src = url;
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff && handoff.type.startsWith('image/')) {
      loadDataUrl(URL.createObjectURL(handoff), handoff.name, true);
    } else {
      const sample = makeSampleImage('CROP PREVIEW', '#FF3B1D', '#F5F4F0');
      loadDataUrl(sample.dataUrl, sample.name);
    }
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyAspect = (ratio: number) => {
    if (!imgObj) return;
    const srcRatio = imgObj.w / imgObj.h;
    if (ratio >= srcRatio) {
      const hPct = Math.round((srcRatio / ratio) * 100);
      setCropX(0);
      setCropW(100);
      setCropH(hPct);
      setCropY(Math.round((100 - hPct) / 2));
    } else {
      const wPct = Math.round((ratio / srcRatio) * 100);
      setCropY(0);
      setCropH(100);
      setCropW(wPct);
      setCropX(Math.round((100 - wPct) / 2));
    }
  };

  const runAutoCrop = () => {
    if (!imgObj) return;
    const probeW = 200;
    const probeH = Math.max(40, Math.round((imgObj.h / imgObj.w) * probeW));
    const c = document.createElement('canvas');
    c.width = probeW;
    c.height = probeH;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(imgObj.img, 0, 0, probeW, probeH);
    const b = detectDocumentBounds(ctx.getImageData(0, 0, probeW, probeH).data, probeW, probeH, 32);
    if (b.detected) {
      setCropX(b.xPct);
      setCropY(b.yPct);
      setCropW(Math.min(100 - b.xPct, b.wPct));
      setCropH(Math.min(100 - b.yPct, b.hPct));
    }
  };

  const sendToImageToPdf = () => {
    if (!previewCanvasRef.current) return;
    const dataUrl = previewCanvasRef.current.toDataURL('image/png');
    const bytes = dataUrlToUint8Array(dataUrl);
    const file = new File([bytes.buffer as ArrayBuffer], `cropped-${outW}x${outH}.png`, { type: 'image/png' });
    setDroppedFile(file);
    navigate('/tools/image-to-pdf');
  };

  useEffect(() => {
    if (!imgObj || !previewCanvasRef.current) return;
    const sx = Math.round((cropX / 100) * imgObj.w);
    const sy = Math.round((cropY / 100) * imgObj.h);
    const sw = Math.max(16, Math.round((Math.min(cropW, 100 - cropX) / 100) * imgObj.w));
    const sh = Math.max(16, Math.round((Math.min(cropH, 100 - cropY) / 100) * imgObj.h));

    const canvas = previewCanvasRef.current;
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, sw, sh);
    ctx.drawImage(imgObj.img, sx, sy, sw, sh, 0, 0, sw, sh);
  }, [imgObj, cropX, cropY, cropW, cropH]);

  const outW = imgObj ? Math.round((Math.min(cropW, 100 - cropX) / 100) * imgObj.w) : 0;
  const outH = imgObj ? Math.round((Math.min(cropH, 100 - cropY) / 100) * imgObj.h) : 0;

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <FileDropzone
            compact
            accept="image/*"
            title="Drop image to crop"
            onFiles={(files) => {
              if (files[0]) {
                loadDataUrl(URL.createObjectURL(files[0]), files[0].name, true);
              }
            }}
          />

          <BrutalCard className="space-y-4">
            <div className="space-y-2">
              <span className="text-xs font-semibold block">Aspect Ratio & Smart Presets</span>
              <div className="flex flex-wrap gap-2">
                <BrutalButton size="sm" variant="accent" icon={<ScanLine className="w-3.5 h-3.5" />} onClick={runAutoCrop}>
                  Auto-Crop
                </BrutalButton>
                <BrutalButton size="sm" onClick={() => { setCropX(0); setCropY(0); setCropW(100); setCropH(100); }}>Full</BrutalButton>
                <BrutalButton size="sm" onClick={() => applyAspect(1)}>1:1 Square</BrutalButton>
                <BrutalButton size="sm" onClick={() => applyAspect(16 / 9)}>16:9 Wide</BrutalButton>
                <BrutalButton size="sm" onClick={() => applyAspect(4 / 3)}>4:3 Photo</BrutalButton>
                <BrutalButton size="sm" onClick={() => applyAspect(9 / 16)}>9:16 Story</BrutalButton>
              </div>
            </div>

            <BrutalSlider
              label="Left Offset (X)"
              value={cropX}
              min={0}
              max={85}
              unit="%"
              onChange={(nextX) => {
                setCropX(nextX);
                setCropW((w) => Math.min(w, 100 - nextX));
              }}
            />
            <BrutalSlider
              label="Top Offset (Y)"
              value={cropY}
              min={0}
              max={85}
              unit="%"
              onChange={(nextY) => {
                setCropY(nextY);
                setCropH((h) => Math.min(h, 100 - nextY));
              }}
            />
            <BrutalSlider label="Crop Width" value={cropW} min={10} max={100 - cropX} unit="%" onChange={setCropW} />
            <BrutalSlider label="Crop Height" value={cropH} min={10} max={100 - cropY} unit="%" onChange={setCropH} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <BrutalButton
                variant="primary"
                className="w-full"
                icon={<Download className="w-4 h-4" />}
                onClick={() => {
                  if (previewCanvasRef.current) {
                    downloadDataUrl(previewCanvasRef.current.toDataURL('image/png'), `cropped-${outW}x${outH}.png`);
                  }
                }}
              >
                Download PNG
              </BrutalButton>
              <BrutalButton
                variant="secondary"
                className="w-full"
                icon={<Send className="w-4 h-4" />}
                onClick={sendToImageToPdf}
              >
                Send to PDF
              </BrutalButton>
            </div>
          </BrutalCard>
        </div>

        <BrutalCard className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
            <span>Cropped Output Preview</span>
            <span>{outW} × {outH} px</span>
          </div>
          <div className="flex-1 min-h-[340px] flex items-center justify-center checkerboard-bg rounded-[6px] border border-[#0A0A0A]/15 dark:border-[#2E2E34] p-4">
            <canvas ref={previewCanvasRef} className="max-h-[440px] max-w-full object-contain border border-[#0A0A0A]/25" />
          </div>
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

// ==========================================
// 5. COLOR PICKER & CONVERTER
// ==========================================
export function ColorPickerTool({ tool }: { tool: ToolMeta }) {
  const [hex, setHex] = useState('#FF3B1D');
  const rgbVal = hexToRgb(hex) ?? { r: 255, g: 59, b: 29 };
  const hslVal = rgbToHsl(rgbVal.r, rgbVal.g, rgbVal.b);
  const cmykVal = rgbToCmyk(rgbVal.r, rgbVal.g, rgbVal.b);

  const hexNorm = `#${[rgbVal.r, rgbVal.g, rgbVal.b].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  const rgbStr = `rgb(${rgbVal.r}, ${rgbVal.g}, ${rgbVal.b})`;
  const hslStr = `hsl(${hslVal.h}, ${hslVal.s}%, ${hslVal.l}%)`;
  const cmykStr = `cmyk(${cmykVal.c}%, ${cmykVal.m}%, ${cmykVal.y}%, ${cmykVal.k}%)`;

  const swatches = useMemo(() => {
    const steps = [0.85, 0.65, 0.4, 0.2, 0, -0.2, -0.4, -0.6, -0.8];
    return steps.map((factor) => {
      const mix = (ch: number) =>
        factor >= 0 ? Math.round(ch + (255 - ch) * factor) : Math.round(ch * (1 + factor));
      const r = mix(rgbVal.r);
      const g = mix(rgbVal.g);
      const b = mix(rgbVal.b);
      return `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    });
  }, [rgbVal.r, rgbVal.g, rgbVal.b]);

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <BrutalCard className="lg:col-span-5 space-y-5">
          <div className="flex items-end gap-4">
            <div className="space-y-1.5">
              <label htmlFor="picker-swatch" className="text-xs font-semibold block">Pick Color</label>
              <input
                id="picker-swatch"
                type="color"
                value={hexNorm}
                onChange={(e) => setHex(e.target.value.toUpperCase())}
                className="w-20 h-11 rounded-[8px] border-[1.5px] border-[#0A0A0A] cursor-pointer"
              />
            </div>
            <BrutalInput className="flex-1" label="HEX Code" mono value={hex} onChange={(e) => setHex(e.target.value)} />
          </div>

          <div className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34]">
            {[
              { label: 'HEX', val: hexNorm },
              { label: 'RGB', val: rgbStr },
              { label: 'HSL', val: hslStr },
              { label: 'CMYK', val: cmykStr },
            ].map((row) => (
              <div key={row.label} className="py-3 flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] text-[#52524E] dark:text-[#A1A19A] block">{row.label}</span>
                  <span className="font-mono text-sm font-semibold">{row.val}</span>
                </div>
                <CopyButton text={row.val} label="Copy" />
              </div>
            ))}
          </div>
        </BrutalCard>

        <div className="lg:col-span-7 space-y-5">
          <div
            className="h-52 rounded-[10px] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] brutal-shadow flex items-end p-5"
            style={{ backgroundColor: hexNorm }}
          >
            <span className="px-3 py-1.5 rounded-[6px] bg-white/90 text-[#0A0A0A] font-mono text-sm font-bold border border-[#0A0A0A]">
              {hexNorm}
            </span>
          </div>

          <BrutalCard className="space-y-3">
            <span className="text-xs font-semibold block">Generated Tints & Shades (Click to select)</span>
            <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
              {swatches.map((s, idx) => (
                <button
                  key={`${s}-${idx}`}
                  type="button"
                  onClick={() => setHex(s)}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <span
                    className="w-full h-12 rounded-[6px] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] brutal-interactive"
                    style={{ backgroundColor: s }}
                  />
                  <span className="font-mono text-[10px]">{s}</span>
                </button>
              ))}
            </div>
          </BrutalCard>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

// ==========================================
// 6. PERCENTAGE & DISCOUNT CALCULATOR
// ==========================================
export function PercentageCalculatorTool({ tool }: { tool: ToolMeta }) {
  const [percentOfX, setPercentOfX] = useState(20);
  const [percentOfY, setPercentOfY] = useState(250);
  const [changeFrom, setChangeFrom] = useState(120);
  const [changeTo, setChangeTo] = useState(156);
  const [originalPrice, setOriginalPrice] = useState(149);
  const [discountPercent, setDiscountPercent] = useState(25);
  const [taxPercent, setTaxPercent] = useState(8);

  const calc = useMemo(
    () =>
      calculatePercentages({
        percentOfX,
        percentOfY,
        changeFrom,
        changeTo,
        originalPrice,
        discountPercent,
        taxPercent,
      }),
    [percentOfX, percentOfY, changeFrom, changeTo, originalPrice, discountPercent, taxPercent]
  );

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BrutalCard className="space-y-4">
          <h2 className="font-display font-bold text-lg">What is X% of Y?</h2>
          <div className="grid grid-cols-2 gap-3">
            <BrutalInput label="Percentage (%)" type="number" mono value={percentOfX} onChange={(e) => setPercentOfX(Number(e.target.value) || 0)} />
            <BrutalInput label="Base Value" type="number" mono value={percentOfY} onChange={(e) => setPercentOfY(Number(e.target.value) || 0)} />
          </div>
          <div className="p-4 rounded-[8px] bg-[#F5F4F0] dark:bg-[#0B0B0C] border border-[#0A0A0A]/20 flex items-baseline justify-between">
            <span className="text-xs font-mono">Result</span>
            <span className="font-mono text-2xl font-bold text-[#FF3B1D] tabular-nums">
              {calc.percentOfResult.toLocaleString(undefined, { maximumFractionDigits: 4 })}
            </span>
          </div>
        </BrutalCard>

        <BrutalCard className="space-y-4">
          <h2 className="font-display font-bold text-lg">Percentage Change</h2>
          <div className="grid grid-cols-2 gap-3">
            <BrutalInput label="From Value" type="number" mono value={changeFrom} onChange={(e) => setChangeFrom(Number(e.target.value) || 0)} />
            <BrutalInput label="To Value" type="number" mono value={changeTo} onChange={(e) => setChangeTo(Number(e.target.value) || 0)} />
          </div>
          <div className="p-4 rounded-[8px] bg-[#F5F4F0] dark:bg-[#0B0B0C] border border-[#0A0A0A]/20 flex items-baseline justify-between">
            <span className="text-xs font-mono">Change</span>
            <span className="font-mono text-2xl font-bold tabular-nums">
              {calc.percentChange !== null
                ? `${calc.percentChange >= 0 ? '+' : ''}${calc.percentChange.toFixed(2)}%`
                : 'N/A'}
            </span>
          </div>
        </BrutalCard>

        <BrutalCard className="lg:col-span-2 space-y-5">
          <h2 className="font-display font-bold text-lg">Sale Discount & Tax Calculator</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <BrutalInput
              label="Original Price ($)"
              type="number"
              mono
              value={originalPrice}
              onChange={(e) => {
                const v = Number(e.target.value);
                setOriginalPrice(Number.isFinite(v) ? Math.max(0, v) : 0);
              }}
            />
            <BrutalInput
              label="Discount (%)"
              type="number"
              mono
              value={discountPercent}
              onChange={(e) => {
                const v = Number(e.target.value);
                setDiscountPercent(Number.isFinite(v) ? Math.max(0, v) : 0);
              }}
            />
            <BrutalInput
              label="Sales Tax (%)"
              type="number"
              mono
              value={taxPercent}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTaxPercent(Number.isFinite(v) ? Math.max(0, v) : 0);
              }}
            />
          </div>
          <StatStrip
            items={[
              { label: 'You Save', value: `$${calc.savingsAmount.toFixed(2)}` },
              { label: 'Sale Price', value: `$${calc.discountedPrice.toFixed(2)}` },
              { label: 'Final With Tax', value: `$${calc.finalWithTax.toFixed(2)}`, accent: true },
            ]}
          />
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

// ==========================================
// 7. AGE & DATE CALCULATOR
// ==========================================
export function DateCalculatorTool({ tool }: { tool: ToolMeta }) {
  const [startDate, setStartDate] = useState('1998-06-15');
  const [endDate, setEndDate] = useState('2026-12-06');
  const [baseDate, setBaseDate] = useState('2026-12-06');
  const [offsetDays, setOffsetDays] = useState(90);

  const span = useMemo(() => calculateDateSpan(startDate, endDate), [startDate, endDate]);

  const offsetResult = useMemo(() => {
    const d = new Date(`${baseDate}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) return 'Invalid date';
    d.setUTCDate(d.getUTCDate() + offsetDays);
    if (Number.isNaN(d.getTime())) return 'Out of range';
    return d.toISOString().slice(0, 10);
  }, [baseDate, offsetDays]);

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="space-y-6">
        <BrutalCard className="space-y-5">
          <h2 className="font-display font-bold text-lg">Exact Age / Time Between Two Dates</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <BrutalInput label="Start Date (or Birthdate)" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <BrutalInput label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          {span.valid && (
            <StatStrip
              items={[
                { label: 'Exact Duration', value: `${span.years}y ${span.months}m ${span.days}d`, accent: true },
                { label: 'Total Days', value: span.totalDays.toLocaleString() },
                { label: 'Weeks + Days', value: `${span.weeks}w ${span.remainingDays}d` },
              ]}
            />
          )}
        </BrutalCard>

        <BrutalCard className="space-y-4">
          <h2 className="font-display font-bold text-lg">Add or Subtract Days</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <BrutalInput label="Starting Date" type="date" value={baseDate} onChange={(e) => setBaseDate(e.target.value)} />
            <BrutalInput label="Days (+ or -)" type="number" mono value={offsetDays} onChange={(e) => setOffsetDays(Number(e.target.value) || 0)} />
            <div className="p-2.5 rounded-[8px] bg-[#F5F4F0] dark:bg-[#0B0B0C] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B]">
              <span className="text-[11px] font-mono text-[#52524E] dark:text-[#A1A19A] block">Target Date</span>
              <span className="font-mono text-base font-bold text-[#FF3B1D]">{offsetResult}</span>
            </div>
          </div>
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Download, FlipHorizontal, FlipVertical, RotateCw, Sparkles } from 'lucide-react';
import { ToolMeta } from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { ToolWorkspaceLayout } from '../components/ui/ToolWorkspaceLayout';
import { BrutalButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { BrutalInput, BrutalSelect, BrutalSlider, BrutalCheckbox } from '../components/ui/BrutalFields';
import { FileDropzone } from '../components/ui/FileDropzone';
import { StatStrip } from '../components/ui/StatStrip';
import { downloadBlob, downloadDataUrl } from '../utils/download';
import { formatBytes } from '../utils/toolEngines';

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, b64] = dataUrl.split(',');
  const mime = header.match(/data:([^;]+)/)?.[1] ?? 'image/png';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/** Generates a crisp brutalist sample canvas image so users can immediately preview & edit even before uploading */
function createDemoSampleImage(): { url: string; width: number; height: number; size: number; name: string } {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F5F4F0';
  ctx.fillRect(0, 0, 960, 640);

  // Architectural grid
  ctx.strokeStyle = 'rgba(10,10,10,0.09)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 960; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 640);
    ctx.stroke();
  }
  for (let y = 0; y <= 640; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(960, y);
    ctx.stroke();
  }

  // Bold Swiss composition
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(80, 80, 360, 480);
  ctx.fillStyle = '#FF3B1D';
  ctx.beginPath();
  ctx.arc(640, 320, 170, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#F5F4F0';
  ctx.font = '700 54px sans-serif';
  ctx.fillText('SAMPLE', 116, 260);
  ctx.fillText('FRAME 01', 116, 330);
  ctx.font = '500 22px monospace';
  ctx.fillText('960 × 640 · LOCAL CANVAS', 116, 400);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = dataUrlToBlob(dataUrl);
  return { url: dataUrl, width: 960, height: 640, size: blob.size, name: 'sample-brutalist.png' };
}

function useImageLoader() {
  const { consumeDroppedFile } = useStudio();
  const objectUrlRef = useRef<string | null>(null);
  const [source, setSource] = useState<{
    url: string;
    width: number;
    height: number;
    size: number;
    name: string;
    img: HTMLImageElement;
  } | null>(null);

  const revokeCurrentUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const loadFromFile = (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      revokeCurrentUrl();
      objectUrlRef.current = url;
      setSource({ url, width: img.naturalWidth, height: img.naturalHeight, size: file.size, name: file.name, img });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const loadSample = () => {
    const sample = createDemoSampleImage();
    const img = new Image();
    img.onload = () => {
      revokeCurrentUrl();
      setSource({ ...sample, img });
    };
    img.src = sample.url;
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff && handoff.type.startsWith('image/')) {
      loadFromFile(handoff);
    } else {
      loadSample();
    }
    return () => {
      revokeCurrentUrl();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { source, loadFromFile, loadSample };
}

export function ImageCompressTool({ tool }: { tool: ToolMeta }) {
  const { source, loadFromFile, loadSample } = useImageLoader();
  const [format, setFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp');
  const [quality, setQuality] = useState(82);
  const [output, setOutput] = useState<{ url: string; size: number; blob: Blob } | null>(null);

  useEffect(() => {
    if (!source) return;
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d')!;
    if (format === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(source.img, 0, 0);

    const dataUrl = canvas.toDataURL(format, format === 'image/png' ? undefined : quality / 100);
    const blob = dataUrlToBlob(dataUrl);
    setOutput({ url: dataUrl, size: blob.size, blob });
  }, [source, format, quality]);

  const ext = format.split('/')[1];
  const savings =
    source && output ? Math.round(((source.size - output.size) / Math.max(1, source.size)) * 100) : 0;

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <BrutalButton size="sm" onClick={loadSample} icon={<Sparkles className="w-3.5 h-3.5" />}>
          Load Sample
        </BrutalButton>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <FileDropzone
            compact
            accept="image/*"
            title="Drop PNG, JPEG, or WebP"
            description="Re-encode instantly on your device."
            onFiles={(files) => files[0] && loadFromFile(files[0])}
          />

          <BrutalCard className="space-y-5">
            <BrutalSelect
              label="Target Format"
              value={format}
              onChange={(e) => setFormat(e.target.value as 'image/webp' | 'image/jpeg' | 'image/png')}
              options={[
                { value: 'image/webp', label: 'WebP (Smallest modern web format)' },
                { value: 'image/jpeg', label: 'JPEG (Universal photography)' },
                { value: 'image/png', label: 'PNG (Lossless transparency)' },
              ]}
            />

            {format !== 'image/png' && (
              <BrutalSlider
                label="Compression Quality"
                value={quality}
                min={10}
                max={100}
                unit="%"
                onChange={setQuality}
              />
            )}

            <BrutalButton
              variant="primary"
              className="w-full"
              disabled={!output}
              icon={<Download className="w-4 h-4" />}
              onClick={() => {
                if (!output || !source) return;
                const base = source.name.replace(/\.[^.]+$/, '');
                downloadBlob(output.blob, `${base}-optimized.${ext}`);
              }}
            >
              Download .{ext.toUpperCase()}
            </BrutalButton>
          </BrutalCard>

          {source && output && (
            <StatStrip
              items={[
                { label: 'Original', value: formatBytes(source.size) },
                { label: 'Compressed', value: formatBytes(output.size) },
                { label: 'Delta', value: `${savings >= 0 ? '-' : '+'}${Math.abs(savings)}%`, accent: savings > 0 },
                { label: 'Dimensions', value: `${source.width}×${source.height}` },
              ]}
            />
          )}
        </div>

        <div className="lg:col-span-7">
          <BrutalCard className="h-full flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
              <span>Live Output Preview</span>
              <span>{source ? source.name : 'No file'}</span>
            </div>
            <div className="flex-1 min-h-[320px] flex items-center justify-center checkerboard-bg border border-[#0A0A0A]/15 dark:border-[#2E2E34] p-4 overflow-hidden">
              {output ? (
                <img
                  src={output.url}
                  alt="Compressed preview"
                  className="max-h-[460px] max-w-full object-contain border border-[#0A0A0A]/20"
                />
              ) : (
                <span className="text-sm text-[#52524E]">Drop an image to preview</span>
              )}
            </div>
          </BrutalCard>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function ImageResizeTool({ tool }: { tool: ToolMeta }) {
  const { source, loadFromFile, loadSample } = useImageLoader();
  const [width, setWidth] = useState(960);
  const [height, setHeight] = useState(640);
  const [lockRatio, setLockRatio] = useState(true);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (source) {
      setWidth(source.width);
      setHeight(source.height);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
    }
  }, [source]);

  useEffect(() => {
    if (!source || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const w = Math.max(16, Math.min(4096, width));
    const h = Math.max(16, Math.min(4096, height));
    const isRightAngle = rotation % 180 !== 0;
    canvas.width = isRightAngle ? h : w;
    canvas.height = isRightAngle ? w : h;

    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(source.img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }, [source, width, height, rotation, flipH, flipV]);

  const handleWidthChange = (nextW: number) => {
    setWidth(nextW);
    if (lockRatio && source && source.width > 0) {
      setHeight(Math.max(1, Math.round((nextW / source.width) * source.height)));
    }
  };

  const handleHeightChange = (nextH: number) => {
    setHeight(nextH);
    if (lockRatio && source && source.height > 0) {
      setWidth(Math.max(1, Math.round((nextH / source.height) * source.width)));
    }
  };

  const presets = [
    { label: 'HD 1280×720', w: 1280, h: 720 },
    { label: 'OG 1200×630', w: 1200, h: 630 },
    { label: 'Square 1080', w: 1080, h: 1080 },
    { label: '50% Scale', w: Math.round((source?.width ?? 960) / 2), h: Math.round((source?.height ?? 640) / 2) },
  ];

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <BrutalButton size="sm" onClick={loadSample} icon={<Sparkles className="w-3.5 h-3.5" />}>
          Load Sample
        </BrutalButton>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <FileDropzone compact accept="image/*" onFiles={(f) => f[0] && loadFromFile(f[0])} />

          <BrutalCard className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <BrutalInput
                label="Width (px)"
                type="number"
                mono
                min={16}
                max={4096}
                value={width}
                onChange={(e) => handleWidthChange(Number(e.target.value) || 16)}
              />
              <BrutalInput
                label="Height (px)"
                type="number"
                mono
                min={16}
                max={4096}
                value={height}
                onChange={(e) => handleHeightChange(Number(e.target.value) || 16)}
              />
            </div>

            <BrutalCheckbox label="Lock original aspect ratio" checked={lockRatio} onChange={setLockRatio} />

            <div className="space-y-2">
              <span className="text-xs font-semibold">Quick Presets</span>
              <div className="flex flex-wrap gap-2">
                {presets.map((p) => (
                  <BrutalButton
                    key={p.label}
                    size="sm"
                    onClick={() => {
                      setLockRatio(false);
                      setWidth(p.w);
                      setHeight(p.h);
                    }}
                  >
                    {p.label}
                  </BrutalButton>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#0A0A0A]/15 dark:border-[#2E2E34]">
              <BrutalButton
                size="sm"
                icon={<RotateCw className="w-3.5 h-3.5" />}
                onClick={() => setRotation((r) => (r + 90) % 360)}
              >
                Rotate 90° ({rotation}°)
              </BrutalButton>
              <BrutalButton
                size="sm"
                active={flipH}
                icon={<FlipHorizontal className="w-3.5 h-3.5" />}
                onClick={() => setFlipH((v) => !v)}
              >
                Flip H
              </BrutalButton>
              <BrutalButton
                size="sm"
                active={flipV}
                icon={<FlipVertical className="w-3.5 h-3.5" />}
                onClick={() => setFlipV((v) => !v)}
              >
                Flip V
              </BrutalButton>
            </div>

            <BrutalButton
              variant="primary"
              className="w-full"
              icon={<Download className="w-4 h-4" />}
              onClick={() => {
                if (!canvasRef.current) return;
                downloadDataUrl(
                  canvasRef.current.toDataURL('image/png'),
                  `resized-${canvasRef.current.width}x${canvasRef.current.height}.png`
                );
              }}
            >
              Export Resized PNG
            </BrutalButton>
          </BrutalCard>
        </div>

        <div className="lg:col-span-7">
          <BrutalCard className="h-full flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
              <span>Live Canvas Transform</span>
              <span>
                {rotation % 180 !== 0 ? `${height} × ${width}` : `${width} × ${height}`} px
              </span>
            </div>
            <div className="flex-1 min-h-[320px] flex items-center justify-center checkerboard-bg border border-[#0A0A0A]/15 dark:border-[#2E2E34] p-4 overflow-hidden">
              <canvas ref={canvasRef} className="max-h-[460px] max-w-full object-contain border border-[#0A0A0A]/20" />
            </div>
          </BrutalCard>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function ImageFiltersTool({ tool }: { tool: ToolMeta }) {
  const { source, loadFromFile, loadSample } = useImageLoader();
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [sepia, setSepia] = useState(0);
  const [blur, setBlur] = useState(0);
  const [hue, setHue] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const filterString = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) grayscale(${grayscale}%) sepia(${sepia}%) blur(${blur}px) hue-rotate(${hue}deg)`;

  useEffect(() => {
    if (!source || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.filter = filterString;
    ctx.drawImage(source.img, 0, 0);
  }, [source, filterString]);

  const reset = () => {
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setGrayscale(0);
    setSepia(0);
    setBlur(0);
    setHue(0);
  };

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <>
          <BrutalButton size="sm" onClick={reset}>Reset Filters</BrutalButton>
          <BrutalButton size="sm" onClick={loadSample} icon={<Sparkles className="w-3.5 h-3.5" />}>Sample</BrutalButton>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <FileDropzone compact accept="image/*" onFiles={(f) => f[0] && loadFromFile(f[0])} />

          <BrutalCard className="space-y-4">
            <BrutalSlider label="Brightness" value={brightness} min={20} max={200} unit="%" onChange={setBrightness} />
            <BrutalSlider label="Contrast" value={contrast} min={20} max={220} unit="%" onChange={setContrast} />
            <BrutalSlider label="Saturation" value={saturate} min={0} max={220} unit="%" onChange={setSaturate} />
            <BrutalSlider label="Grayscale" value={grayscale} min={0} max={100} unit="%" onChange={setGrayscale} />
            <BrutalSlider label="Sepia" value={sepia} min={0} max={100} unit="%" onChange={setSepia} />
            <BrutalSlider label="Hue Rotate" value={hue} min={0} max={360} unit="°" onChange={setHue} />
            <BrutalSlider label="Blur" value={blur} min={0} max={16} step={0.5} unit="px" onChange={setBlur} />

            <BrutalButton
              variant="primary"
              className="w-full"
              icon={<Download className="w-4 h-4" />}
              onClick={() => {
                if (!canvasRef.current) return;
                downloadDataUrl(canvasRef.current.toDataURL('image/png'), 'filtered-image.png');
              }}
            >
              Download Filtered PNG
            </BrutalButton>
          </BrutalCard>
        </div>

        <div className="lg:col-span-7">
          <BrutalCard className="h-full flex flex-col gap-3">
            <div className="text-xs font-mono text-[#52524E] dark:text-[#A1A19A] truncate">
              CSS: {filterString}
            </div>
            <div className="flex-1 min-h-[320px] flex items-center justify-center checkerboard-bg border border-[#0A0A0A]/15 dark:border-[#2E2E34] p-4">
              <canvas ref={canvasRef} className="max-h-[460px] max-w-full object-contain" />
            </div>
          </BrutalCard>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function FaviconGeneratorTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [text, setText] = useState('QM');
  const [bgColor, setBgColor] = useState('#0A0A0A');
  const [fgColor, setFgColor] = useState('#F5F4F0');
  const [accentColor, setAccentColor] = useState('#FF3B1D');
  const [radius, setRadius] = useState(0);
  const [uploadedImg, setUploadedImg] = useState<HTMLImageElement | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const uploadedUrlRef = useRef<string | null>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement>(null);

  const loadUploadedFile = (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (uploadedUrlRef.current) URL.revokeObjectURL(uploadedUrlRef.current);
      uploadedUrlRef.current = url;
      setUploadedUrl(url);
      setUploadedImg(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff && handoff.type.startsWith('image/')) {
      loadUploadedFile(handoff);
    }
    return () => {
      if (uploadedUrlRef.current) {
        URL.revokeObjectURL(uploadedUrlRef.current);
        uploadedUrlRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderIconToCanvas = (canvas: HTMLCanvasElement, size: number) => {
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);

    const r = (radius / 100) * (size / 2);
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, r);
    ctx.clip();

    if (uploadedImg) {
      ctx.drawImage(uploadedImg, 0, 0, size, size);
      return;
    }

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, size, size);

    // Accent brutalist corner block
    ctx.fillStyle = accentColor;
    ctx.fillRect(size * 0.72, 0, size * 0.28, size * 0.28);

    ctx.fillStyle = fgColor;
    ctx.font = `800 ${Math.round(size * 0.46)}px "Bricolage Grotesque", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 3) || 'Q', size / 2, size * 0.53);
  };

  useEffect(() => {
    if (mainCanvasRef.current) {
      renderIconToCanvas(mainCanvasRef.current, 512);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, bgColor, fgColor, accentColor, radius, uploadedImg]);

  const exportZipPack = async () => {
    const zip = new JSZip();
    const sizes = [16, 32, 48, 64, 180, 192, 512];
    for (const s of sizes) {
      const c = document.createElement('canvas');
      renderIconToCanvas(c, s);
      const blob = dataUrlToBlob(c.toDataURL('image/png'));
      zip.file(`favicon-${s}x${s}.png`, blob);
    }
    const content = await zip.generateAsync({ type: 'blob' });
    downloadBlob(content, 'favicon-pack.zip');
  };

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <BrutalCard className="space-y-4">
            <BrutalInput
              label="Monogram Text (up to 3 chars)"
              value={text}
              maxLength={3}
              onChange={(e) => {
                setUploadedImg(null);
                setText(e.target.value);
              }}
            />

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold block">Background</label>
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-full h-10 border-[1.5px] border-[#0A0A0A] cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold block">Ink</label>
                <input
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="w-full h-10 border-[1.5px] border-[#0A0A0A] cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold block">Accent</label>
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-full h-10 border-[1.5px] border-[#0A0A0A] cursor-pointer"
                />
              </div>
            </div>

            <BrutalSlider label="Corner Radius" value={radius} min={0} max={100} unit="%" onChange={setRadius} />

            <FileDropzone
              compact
              accept="image/*"
              title="Or upload custom logo"
              description="Overrides monogram with your own square image."
              onFiles={(files) => {
                if (files[0]) loadUploadedFile(files[0]);
              }}
            />

            <div className="flex flex-wrap gap-2">
              <BrutalButton
                variant="primary"
                className="flex-1"
                icon={<Download className="w-4 h-4" />}
                onClick={exportZipPack}
              >
                Download All Sizes (.ZIP)
              </BrutalButton>
              <BrutalButton
                onClick={() => {
                  if (mainCanvasRef.current) {
                    downloadDataUrl(mainCanvasRef.current.toDataURL('image/png'), 'icon-512.png');
                  }
                }}
              >
                512px PNG
              </BrutalButton>
            </div>
          </BrutalCard>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <BrutalCard className="space-y-6">
            <div className="text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
              Live Master Icon (512 × 512) & Multi-Size Previews
            </div>
            <div className="flex flex-wrap items-end justify-center gap-8 py-6 brutal-grid-bg border border-[#0A0A0A]/15 dark:border-[#2E2E34]">
              <div className="flex flex-col items-center gap-2">
                <canvas ref={mainCanvasRef} className="w-40 h-40 border border-[#0A0A0A]/20" />
                <span className="font-mono text-xs">512px</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="p-3 bg-white dark:bg-[#0B0B0C] border border-[#0A0A0A]/20 flex items-center gap-2">
                  {uploadedUrl ? (
                    <img
                      src={uploadedUrl}
                      alt="16px tab icon"
                      className="w-4 h-4 object-cover"
                      style={{ borderRadius: `${radius / 2}%` }}
                    />
                  ) : (
                    <div
                      className="w-4 h-4 flex items-center justify-center text-[9px] font-bold"
                      style={{ background: bgColor, color: fgColor, borderRadius: `${radius / 2}%` }}
                    >
                      {text.slice(0, 1) || 'Q'}
                    </div>
                  )}
                  <span className="text-xs font-medium">Browser Tab Preview</span>
                </div>
                <span className="font-mono text-xs">16px Tab</span>
              </div>
            </div>
          </BrutalCard>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

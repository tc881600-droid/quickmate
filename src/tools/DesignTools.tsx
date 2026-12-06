import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, XCircle } from 'lucide-react';
import { ToolMeta } from '../data/catalog';
import { ToolWorkspaceLayout } from '../components/ui/ToolWorkspaceLayout';
import { BrutalButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { BrutalInput, BrutalSelect, BrutalSlider, BrutalCheckbox } from '../components/ui/BrutalFields';
import { CopyButton } from '../components/ui/CopyButton';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { computeWcagContrast, hexToRgb, normalizeHex, rgbToHsl } from '../utils/toolEngines';

export function GradientGeneratorTool({ tool }: { tool: ToolMeta }) {
  const [type, setType] = useState<'linear' | 'radial' | 'conic'>('linear');
  const [angle, setAngle] = useState(135);
  const [colorA, setColorA] = useState('#0A0A0A');
  const [colorB, setColorB] = useState('#FF3B1D');
  const [colorC, setColorC] = useState('#F5F4F0');
  const [useThird, setUseThird] = useState(false);

  const stops = useThird ? `${colorA} 0%, ${colorB} 52%, ${colorC} 100%` : `${colorA} 0%, ${colorB} 100%`;
  const gradientValue =
    type === 'linear'
      ? `linear-gradient(${angle}deg, ${stops})`
      : type === 'radial'
      ? `radial-gradient(circle at center, ${stops})`
      : `conic-gradient(from ${angle}deg, ${stops})`;

  const cssCode = `background: ${gradientValue};`;

  const presets = [
    { label: 'Signal Ink', a: '#0A0A0A', b: '#FF3B1D', c: '#F5F4F0', third: false, ang: 135 },
    { label: 'Concrete Dawn', a: '#1E293B', b: '#94A3B8', c: '#F8FAFC', third: true, ang: 120 },
    { label: 'Solar Amber', a: '#18181B', b: '#D97706', c: '#FEF3C7', third: true, ang: 45 },
    { label: 'Cobalt Grid', a: '#09090B', b: '#2563EB', c: '#EFF6FF', third: false, ang: 160 },
  ];

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <SegmentedControl
          value={type}
          onChange={setType}
          ariaLabel="Gradient type"
          options={[
            { value: 'linear', label: 'Linear' },
            { value: 'radial', label: 'Radial' },
            { value: 'conic', label: 'Conic' },
          ]}
        />
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <BrutalCard className="lg:col-span-5 space-y-5">
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <BrutalButton
                key={p.label}
                size="sm"
                onClick={() => {
                  setColorA(p.a);
                  setColorB(p.b);
                  setColorC(p.c);
                  setUseThird(p.third);
                  setAngle(p.ang);
                }}
              >
                {p.label}
              </BrutalButton>
            ))}
          </div>

          {type !== 'radial' && (
            <BrutalSlider label="Angle" value={angle} min={0} max={360} unit="°" onChange={setAngle} />
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold block">Stop 1</label>
              <input type="color" value={colorA} onChange={(e) => setColorA(e.target.value)} className="w-full h-10 border-[1.5px] border-[#0A0A0A] cursor-pointer" />
              <span className="font-mono text-[11px]">{colorA}</span>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold block">Stop 2</label>
              <input type="color" value={colorB} onChange={(e) => setColorB(e.target.value)} className="w-full h-10 border-[1.5px] border-[#0A0A0A] cursor-pointer" />
              <span className="font-mono text-[11px]">{colorB}</span>
            </div>
            {useThird && (
              <div className="space-y-1">
                <label className="text-xs font-semibold block">Stop 3</label>
                <input type="color" value={colorC} onChange={(e) => setColorC(e.target.value)} className="w-full h-10 border-[1.5px] border-[#0A0A0A] cursor-pointer" />
                <span className="font-mono text-[11px]">{colorC}</span>
              </div>
            )}
          </div>

          <BrutalCheckbox label="Enable third color stop" checked={useThird} onChange={setUseThird} />

          <div className="p-3 bg-[#F5F4F0] dark:bg-[#0B0B0C] border border-[#0A0A0A]/20 font-mono text-xs break-all">
            {cssCode}
          </div>

          <CopyButton text={cssCode} label="Copy CSS" variant="primary" size="md" className="w-full" />
        </BrutalCard>

        <div className="lg:col-span-7">
          <div
            className="w-full h-full min-h-[360px] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] brutal-shadow"
            style={{ background: gradientValue }}
            aria-label="Live gradient preview canvas"
          />
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function ShadowGeneratorTool({ tool }: { tool: ToolMeta }) {
  const [x, setX] = useState(6);
  const [y, setY] = useState(6);
  const [blur, setBlur] = useState(0);
  const [spread, setSpread] = useState(0);
  const [color, setColor] = useState('#0A0A0A');
  const [opacity, setOpacity] = useState(100);
  const [inset, setInset] = useState(false);

  const rgb = hexToRgb(color) ?? { r: 10, g: 10, b: 10 };
  const alpha = (opacity / 100).toFixed(2);
  const shadowValue = `${inset ? 'inset ' : ''}${x}px ${y}px ${blur}px ${spread}px rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
  const cssCode = `box-shadow: ${shadowValue};`;

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <BrutalCard className="lg:col-span-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            <BrutalButton size="sm" onClick={() => { setX(6); setY(6); setBlur(0); setSpread(0); setColor('#0A0A0A'); setOpacity(100); setInset(false); }}>
              Hard Brutalist
            </BrutalButton>
            <BrutalButton size="sm" onClick={() => { setX(0); setY(14); setBlur(32); setSpread(-6); setColor('#0A0A0A'); setOpacity(22); setInset(false); }}>
              Soft Elevation
            </BrutalButton>
            <BrutalButton size="sm" onClick={() => { setX(4); setY(4); setBlur(0); setSpread(0); setColor('#FF3B1D'); setOpacity(100); setInset(false); }}>
              Signal Offset
            </BrutalButton>
          </div>

          <BrutalSlider label="Horizontal Offset (X)" value={x} min={-48} max={48} unit="px" onChange={setX} />
          <BrutalSlider label="Vertical Offset (Y)" value={y} min={-48} max={48} unit="px" onChange={setY} />
          <BrutalSlider label="Blur Radius" value={blur} min={0} max={80} unit="px" onChange={setBlur} />
          <BrutalSlider label="Spread Radius" value={spread} min={-24} max={32} unit="px" onChange={setSpread} />
          <BrutalSlider label="Opacity" value={opacity} min={5} max={100} unit="%" onChange={setOpacity} />

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold">Shadow Color</label>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-10 h-8 border border-[#0A0A0A] cursor-pointer" />
            </div>
            <BrutalCheckbox label="Inset" checked={inset} onChange={setInset} />
          </div>

          <div className="p-3 bg-[#F5F4F0] dark:bg-[#0B0B0C] border border-[#0A0A0A]/20 font-mono text-xs break-all">
            {cssCode}
          </div>
          <CopyButton text={cssCode} label="Copy CSS" variant="primary" size="md" className="w-full" />
        </BrutalCard>

        <div className="lg:col-span-7 flex items-center justify-center min-h-[380px] border-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] brutal-grid-bg p-10 bg-[#F5F4F0] dark:bg-[#0E0E10]">
          <div
            className="w-64 h-44 bg-white dark:bg-[#141416] border-[1.5px] border-[#0A0A0A] dark:border-[#F4F4F0] p-5 flex flex-col justify-between"
            style={{ boxShadow: shadowValue }}
          >
            <span className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A]">Preview Surface</span>
            <div>
              <p className="font-display font-bold text-lg">Elevation Box</p>
              <p className="font-mono text-xs opacity-70">{x}px / {y}px / {blur}px</p>
            </div>
          </div>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function ContrastCheckerTool({ tool }: { tool: ToolMeta }) {
  const [fg, setFg] = useState('#0A0A0A');
  const [bg, setBg] = useState('#F5F4F0');

  const wcag = useMemo(() => computeWcagContrast(fg, bg), [fg, bg]);
  const fgNorm = normalizeHex(fg, '#000000');
  const bgNorm = normalizeHex(bg, '#FFFFFF');
  const fgRgb = hexToRgb(fg) ?? { r: 10, g: 10, b: 10 };
  const fgHsl = rgbToHsl(fgRgb.r, fgRgb.g, fgRgb.b);

  const renderBadge = (label: string, pass: boolean) => (
    <div className="flex items-center justify-between py-2.5 border-b border-[#0A0A0A]/15 dark:border-[#2E2E34] last:border-0 text-sm">
      <span className="font-medium">{label}</span>
      <span className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold ${pass ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
        {pass ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
        {pass ? 'PASS' : 'FAIL'}
      </span>
    </div>
  );

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <BrutalButton
          size="sm"
          icon={<ArrowLeftRight className="w-3.5 h-3.5" />}
          onClick={() => {
            setFg(bg);
            setBg(fg);
          }}
        >
          Swap Colors
        </BrutalButton>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <BrutalCard className="lg:col-span-5 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <BrutalInput label="Foreground HEX" mono value={fg} onChange={(e) => setFg(e.target.value)} />
              <input
                type="color"
                aria-label="Foreground color picker"
                value={fgNorm}
                onChange={(e) => setFg(e.target.value.toUpperCase())}
                className="w-full h-10 border-[1.5px] border-[#0A0A0A] cursor-pointer"
              />
            </div>
            <div className="space-y-2">
              <BrutalInput label="Background HEX" mono value={bg} onChange={(e) => setBg(e.target.value)} />
              <input
                type="color"
                aria-label="Background color picker"
                value={bgNorm}
                onChange={(e) => setBg(e.target.value.toUpperCase())}
                className="w-full h-10 border-[1.5px] border-[#0A0A0A] cursor-pointer"
              />
            </div>
          </div>

          <div className="p-4 bg-[#EAE8E1] dark:bg-[#1C1C20] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] flex items-baseline justify-between">
            <span className="text-xs font-semibold">Contrast Ratio</span>
            <span className="font-mono text-3xl font-bold tabular-nums">{wcag.ratio.toFixed(2)}:1</span>
          </div>

          <div>
            {renderBadge('WCAG AA Normal Text (4.5:1)', wcag.aaNormal)}
            {renderBadge('WCAG AA Large Text (3.0:1)', wcag.aaLarge)}
            {renderBadge('WCAG AAA Normal Text (7.0:1)', wcag.aaaNormal)}
            {renderBadge('WCAG AAA Large Text (4.5:1)', wcag.aaaLarge)}
          </div>

          <div className="text-xs font-mono text-[#52524E] dark:text-[#A1A19A] space-y-1 pt-2 border-t border-[#0A0A0A]/15 dark:border-[#2E2E34]">
            <div>RGB: rgb({fgRgb.r}, {fgRgb.g}, {fgRgb.b})</div>
            <div>HSL: hsl({fgHsl.h}deg, {fgHsl.s}%, {fgHsl.l}%)</div>
          </div>
        </BrutalCard>

        <div className="lg:col-span-7 flex flex-col gap-5">
          <div
            className="flex-1 min-h-[280px] p-8 border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] flex flex-col justify-center gap-4"
            style={{ backgroundColor: bgNorm, color: fgNorm }}
          >
            <span className="font-mono text-xs opacity-80">Live Specimen Preview</span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
              Clarity is functional honesty.
            </h2>
            <p className="text-base leading-relaxed max-w-xl">
              Body copy at 16px must sustain effortless legibility across daylight displays and dark workspaces alike.
            </p>
          </div>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function TypeScaleTool({ tool }: { tool: ToolMeta }) {
  const [basePx, setBasePx] = useState(16);
  const [ratio, setRatio] = useState('1.25');

  const steps = useMemo(() => {
    const r = Number(ratio);
    const names = [
      { key: 'xs', exp: -1 },
      { key: 'base', exp: 0 },
      { key: 'lg', exp: 1 },
      { key: 'xl', exp: 2 },
      { key: '2xl', exp: 3 },
      { key: '3xl', exp: 4 },
      { key: '4xl', exp: 5 },
    ];
    return names.map((n) => {
      const px = Math.round(basePx * Math.pow(r, n.exp) * 10) / 10;
      const rem = Math.round((px / 16) * 1000) / 1000;
      return { ...n, px, rem };
    });
  }, [basePx, ratio]);

  const cssVars = `:root {\n${steps.map((s) => `  --text-${s.key}: ${s.rem}rem; /* ${s.px}px */`).join('\n')}\n}`;

  return (
    <ToolWorkspaceLayout tool={tool} actions={<CopyButton text={cssVars} label="Copy CSS Variables" variant="primary" />}>
      <div className="space-y-6">
        <BrutalCard className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <BrutalSlider label="Base Font Size" value={basePx} min={12} max={22} unit="px" onChange={setBasePx} />
          <BrutalSelect
            label="Harmonic Scale Ratio"
            value={ratio}
            onChange={(e) => setRatio(e.target.value)}
            options={[
              { value: '1.125', label: '1.125 — Major Second' },
              { value: '1.2', label: '1.200 — Minor Third' },
              { value: '1.25', label: '1.250 — Major Third' },
              { value: '1.333', label: '1.333 — Perfect Fourth' },
              { value: '1.414', label: '1.414 — Augmented Fourth' },
              { value: '1.618', label: '1.618 — Golden Ratio' },
            ]}
          />
        </BrutalCard>

        <BrutalCard className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34]">
          {[...steps].reverse().map((step) => (
            <div key={step.key} className="py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 overflow-hidden">
              <div className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A] shrink-0 w-36">
                --text-{step.key} · {step.px}px
              </div>
              <div
                className="font-display font-bold truncate flex-1"
                style={{ fontSize: `${Math.min(step.px, 72)}px`, lineHeight: 1.15 }}
              >
                Minimal Brutalist Grid
              </div>
            </div>
          ))}
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Plus, Printer, Trash2 } from 'lucide-react';
import { ToolMeta } from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { ToolWorkspaceLayout } from '../components/ui/ToolWorkspaceLayout';
import { BrutalButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { BrutalCheckbox, BrutalInput, BrutalSelect, BrutalSlider, BrutalTextarea } from '../components/ui/BrutalFields';
import { CopyButton } from '../components/ui/CopyButton';
import { StatStrip } from '../components/ui/StatStrip';
import { calculateBusinessMetrics, splitIntoThread } from '../utils/toolEngines';
import { downloadDataUrl, downloadText } from '../utils/download';

interface LineItem {
  id: string;
  description: string;
  qty: number;
  rate: number;
}

export function InvoiceGeneratorTool({ tool }: { tool: ToolMeta }) {
  const [invoiceNumber, setInvoiceNumber] = useState('INV-2026-042');
  const [currency, setCurrency] = useState('$');
  const [fromName, setFromName] = useState('QuickMate Studio LLC');
  const [fromAddress, setFromAddress] = useState('440 Brannan St, San Francisco, CA');
  const [toName, setToName] = useState('Northstar Systems Inc.');
  const [toAddress, setToAddress] = useState('1200 Mercer St, Seattle, WA');
  const [issueDate, setIssueDate] = useState('2026-12-05');
  const [dueDate, setDueDate] = useState('2026-12-19');
  const [taxRate, setTaxRate] = useState(8.5);
  const [items, setItems] = useState<LineItem[]>([
    { id: '1', description: 'Design System & Brutalist UI Architecture', qty: 1, rate: 2400 },
    { id: '2', description: '120fps Frontend Performance Optimization', qty: 8, rate: 165 },
  ]);

  const subtotal = items.reduce((sum, i) => sum + i.qty * i.rate, 0);
  const tax = subtotal * (taxRate / 100);
  const total = subtotal + tax;

  const fmt = (n: number) => `${currency}${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, description: 'New Service Item', qty: 1, rate: 150 },
    ]);
  };

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <>
          <BrutalButton
            size="sm"
            onClick={() =>
              downloadText(
                JSON.stringify({ invoiceNumber, fromName, toName, issueDate, dueDate, items, subtotal, tax, total }, null, 2),
                `${invoiceNumber.trim() || 'invoice'}.json`,
                'application/json'
              )
            }
          >
            Export JSON
          </BrutalButton>
          <BrutalButton
            size="sm"
            variant="primary"
            icon={<Printer className="w-3.5 h-3.5" />}
            onClick={() => window.print()}
          >
            Print / Save PDF
          </BrutalButton>
        </>
      }
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 space-y-4 no-print">
          <BrutalCard className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <BrutalInput label="Invoice #" mono value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} />
              <BrutalSelect
                label="Currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                options={[
                  { value: '$', label: 'USD ($)' },
                  { value: '€', label: 'EUR (€)' },
                  { value: '£', label: 'GBP (£)' },
                  { value: '₹', label: 'INR (₹)' },
                ]}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <BrutalInput label="Issue Date" type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
              <BrutalInput label="Due Date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <BrutalInput label="From (Sender)" value={fromName} onChange={(e) => setFromName(e.target.value)} />
              <BrutalInput label="Sender Address" value={fromAddress} onChange={(e) => setFromAddress(e.target.value)} />
              <BrutalInput label="Bill To (Client)" value={toName} onChange={(e) => setToName(e.target.value)} />
              <BrutalInput label="Client Address" value={toAddress} onChange={(e) => setToAddress(e.target.value)} />
            </div>

            <BrutalInput
              label="Tax Rate (%)"
              type="number"
              step="0.5"
              mono
              value={taxRate}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTaxRate(Number.isFinite(v) ? Math.max(0, v) : 0);
              }}
            />
          </BrutalCard>

          <BrutalCard className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Line Items ({items.length})</span>
              <BrutalButton size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={addItem}>
                Add Item
              </BrutalButton>
            </div>
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 items-end pb-3 border-b border-[#0A0A0A]/15 dark:border-[#2E2E34] last:border-0">
                  <div className="col-span-12 sm:col-span-6">
                    <BrutalInput
                      label="Description"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <BrutalInput
                      label="Qty"
                      type="number"
                      mono
                      min={1}
                      value={item.qty}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        updateItem(item.id, { qty: Number.isFinite(v) ? Math.max(1, v) : 1 });
                      }}
                    />
                  </div>
                  <div className="col-span-6 sm:col-span-3">
                    <BrutalInput
                      label="Rate"
                      type="number"
                      mono
                      value={item.rate}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        updateItem(item.id, { rate: Number.isFinite(v) ? Math.max(0, v) : 0 });
                      }}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      aria-label={`Remove ${item.description}`}
                      onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                      className="p-2 text-[#DC2626] border border-[#DC2626]/40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </BrutalCard>
        </div>

        {/* Live Print-Ready Document Preview */}
        <div className="xl:col-span-7">
          <div className="bg-white text-[#0A0A0A] border-[1.5px] border-[#0A0A0A] brutal-shadow p-6 sm:p-10 space-y-8 print-only-surface">
            <div className="flex flex-col sm:flex-row justify-between gap-4 border-b-[2px] border-[#0A0A0A] pb-6">
              <div>
                <h2 className="font-display font-extrabold text-3xl tracking-tight">INVOICE</h2>
                <p className="font-mono text-sm mt-1">{invoiceNumber}</p>
              </div>
              <div className="text-left sm:text-right text-xs font-mono space-y-1">
                <div>Issued: {issueDate}</div>
                <div>Due: {dueDate}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
              <div>
                <span className="font-mono text-[11px] text-[#52524E] block mb-1">FROM</span>
                <p className="font-bold">{fromName}</p>
                <p className="text-[#52524E] text-xs mt-0.5">{fromAddress}</p>
              </div>
              <div>
                <span className="font-mono text-[11px] text-[#52524E] block mb-1">BILL TO</span>
                <p className="font-bold">{toName}</p>
                <p className="text-[#52524E] text-xs mt-0.5">{toAddress}</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-y-[1.5px] border-[#0A0A0A] text-xs font-mono">
                    <th className="py-2.5">Description</th>
                    <th className="py-2.5 text-right">Qty</th>
                    <th className="py-2.5 text-right">Rate</th>
                    <th className="py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0A0A0A]/15">
                  {items.map((it) => (
                    <tr key={it.id}>
                      <td className="py-3 pr-4">{it.description}</td>
                      <td className="py-3 text-right font-mono tabular-nums">{it.qty}</td>
                      <td className="py-3 text-right font-mono tabular-nums">{fmt(it.rate)}</td>
                      <td className="py-3 text-right font-mono font-semibold tabular-nums">{fmt(it.qty * it.rate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-4 border-t-[1.5px] border-[#0A0A0A]">
              <div className="w-full max-w-xs space-y-2 text-sm font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#52524E]">Subtotal</span>
                  <span>{fmt(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#52524E]">Tax ({taxRate}%)</span>
                  <span>{fmt(tax)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-[#0A0A0A]">
                  <span>Total Due</span>
                  <span data-testid="invoice-total">{fmt(total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function MarginCalculatorTool({ tool }: { tool: ToolMeta }) {
  const [cost, setCost] = useState(32);
  const [revenue, setRevenue] = useState(89);
  const [fixedCosts, setFixedCosts] = useState(4500);
  const [adSpend, setAdSpend] = useState(18);

  const metrics = useMemo(
    () => calculateBusinessMetrics({ cost, revenue, fixedCosts, adSpend }),
    [cost, revenue, fixedCosts, adSpend]
  );

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="space-y-6">
        <BrutalCard className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <BrutalInput label="Unit Cost ($)" type="number" mono value={cost} onChange={(e) => setCost(Number(e.target.value) || 0)} />
          <BrutalInput label="Selling Price ($)" type="number" mono value={revenue} onChange={(e) => setRevenue(Number(e.target.value) || 0)} />
          <BrutalInput label="Monthly Fixed Costs ($)" type="number" mono value={fixedCosts} onChange={(e) => setFixedCosts(Number(e.target.value) || 0)} />
          <BrutalInput label="Ad Spend per Sale ($)" type="number" mono value={adSpend} onChange={(e) => setAdSpend(Number(e.target.value) || 0)} />
        </BrutalCard>

        <StatStrip
          items={[
            { label: 'Gross Profit / Unit', value: `$${metrics.profit.toFixed(2)}`, accent: metrics.profit > 0 },
            { label: 'Profit Margin', value: `${metrics.marginPercent.toFixed(1)}%` },
            { label: 'Markup', value: `${metrics.markupPercent.toFixed(1)}%` },
            { label: 'Break-Even Units', value: metrics.breakEvenUnits !== null ? `${metrics.breakEvenUnits} units` : 'N/A' },
            { label: 'ROAS', value: metrics.roas !== null ? `${metrics.roas.toFixed(2)}×` : 'N/A' },
          ]}
        />
      </div>
    </ToolWorkspaceLayout>
  );
}

const SOCIAL_PRESETS = [
  { value: 'og', label: 'OpenGraph (1200 × 630)', w: 1200, h: 630 },
  { value: 'yt', label: 'YouTube Thumbnail (1280 × 720)', w: 1280, h: 720 },
  { value: 'ig', label: 'Instagram Square (1080 × 1080)', w: 1080, h: 1080 },
  { value: 'x', label: 'X / Header Banner (1500 × 500)', w: 1500, h: 500 },
];

export function OgCardMakerTool({ tool }: { tool: ToolMeta }) {
  const [preset, setPreset] = useState('og');
  const [kicker, setKicker] = useState('BROWSER-LOCAL UTILITY STUDIO');
  const [headline, setHeadline] = useState('Build Faster With Zero Uploads.');
  const [footer, setFooter] = useState('quickmate.app');
  const [bgColor, setBgColor] = useState('#F5F4F0');
  const [inkColor, setInkColor] = useState('#0A0A0A');
  const [accentColor, setAccentColor] = useState('#FF3B1D');
  const [titleScale, setTitleScale] = useState(76);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const dims = SOCIAL_PRESETS.find((p) => p.value === preset) ?? SOCIAL_PRESETS[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = dims.w;
    canvas.height = dims.h;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, dims.w, dims.h);

    // Subtle architectural grid
    ctx.strokeStyle = 'rgba(10,10,10,0.06)';
    ctx.lineWidth = 2;
    for (let x = 0; x < dims.w; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, dims.h);
      ctx.stroke();
    }
    for (let y = 0; y < dims.h; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(dims.w, y);
      ctx.stroke();
    }

    // Brutalist frame
    const pad = 54;
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(pad, pad, dims.w - pad * 2, dims.h - pad * 2);

    // Accent block
    ctx.fillStyle = accentColor;
    ctx.fillRect(pad + 42, pad + 44, 28, 28);

    // Kicker
    ctx.fillStyle = inkColor;
    ctx.font = '600 24px monospace';
    ctx.fillText(kicker, pad + 88, pad + 67);

    // Wrapped Headline (preserving explicit line breaks)
    ctx.font = `800 ${titleScale}px "Bricolage Grotesque", sans-serif`;
    const maxWidth = dims.w - pad * 2 - 96;
    const lines: string[] = [];
    for (const rawLine of headline.split('\n')) {
      const words = rawLine.split(' ');
      let current = '';
      for (const w of words) {
        const test = current ? `${current} ${w}` : w;
        if (ctx.measureText(test).width > maxWidth && current) {
          lines.push(current);
          current = w;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);
    }

    let y = pad + 170;
    for (const line of lines.slice(0, 4)) {
      ctx.fillText(line, pad + 42, y);
      y += titleScale * 1.15;
    }

    // Footer line
    ctx.font = '600 26px monospace';
    ctx.fillText(footer, pad + 42, dims.h - pad - 42);
  }, [dims, kicker, headline, footer, bgColor, inkColor, accentColor, titleScale]);

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <BrutalCard className="lg:col-span-5 space-y-4">
          <BrutalSelect
            label="Canvas Dimensions"
            value={preset}
            onChange={(e) => setPreset(e.target.value)}
            options={SOCIAL_PRESETS.map((p) => ({ value: p.value, label: p.label }))}
          />
          <BrutalInput label="Kicker Label" value={kicker} onChange={(e) => setKicker(e.target.value)} />
          <BrutalTextarea label="Main Headline" mono={false} rows={3} value={headline} onChange={(e) => setHeadline(e.target.value)} />
          <BrutalInput label="Footer Domain / Handle" value={footer} onChange={(e) => setFooter(e.target.value)} />
          <BrutalSlider label="Headline Size" value={titleScale} min={42} max={120} unit="px" onChange={setTitleScale} />

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">Canvas</label>
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-full h-9 border border-[#0A0A0A]" />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Ink</label>
              <input type="color" value={inkColor} onChange={(e) => setInkColor(e.target.value)} className="w-full h-9 border border-[#0A0A0A]" />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Accent</label>
              <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="w-full h-9 border border-[#0A0A0A]" />
            </div>
          </div>

          <BrutalButton
            variant="primary"
            className="w-full"
            icon={<Download className="w-4 h-4" />}
            onClick={() => {
              if (canvasRef.current) {
                downloadDataUrl(canvasRef.current.toDataURL('image/png'), `social-${preset}-${dims.w}x${dims.h}.png`);
              }
            }}
          >
            Download PNG ({dims.w}×{dims.h})
          </BrutalButton>
        </BrutalCard>

        <BrutalCard className="lg:col-span-7 flex flex-col justify-center gap-3 brutal-grid-bg">
          <div className="text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
            Live Export Preview · {dims.w} × {dims.h} px
          </div>
          <canvas ref={canvasRef} className="w-full h-auto border-[1.5px] border-[#0A0A0A] brutal-shadow" />
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function ThreadSplitterTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [draft, setDraft] = useState(
    'Most online utility websites force you to upload private PDFs, screenshots, and JSON tokens to a third-party server just to run a 2-millisecond transformation.\n\nModern browsers already ship HTML5 Canvas, Web Crypto, Web Audio, and local binary parsers. Running every daily utility locally means instant feedback, zero accounts, and complete privacy.'
  );
  const [maxChars, setMaxChars] = useState('280');
  const [includeCounter, setIncludeCounter] = useState(true);

  useEffect(() => {
    const file = consumeDroppedFile();
    if (file && (file.type.startsWith('text/') || /\.(txt|md|markdown)$/i.test(file.name))) {
      file.text().then((t) => setDraft(t)).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const posts = useMemo(
    () => splitIntoThread(draft, Number(maxChars), includeCounter),
    [draft, maxChars, includeCounter]
  );

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-4">
          <BrutalCard className="flex flex-wrap items-end gap-4">
            <BrutalSelect
              className="flex-1 min-w-[180px]"
              label="Platform Character Limit"
              value={maxChars}
              onChange={(e) => setMaxChars(e.target.value)}
              options={[
                { value: '280', label: 'X / Twitter (280 chars)' },
                { value: '300', label: 'Bluesky (300 chars)' },
                { value: '500', label: 'Mastodon / Threads (500 chars)' },
              ]}
            />
            <BrutalCheckbox label="Append (1/N) numbering" checked={includeCounter} onChange={setIncludeCounter} />
          </BrutalCard>

          <BrutalTextarea
            label="Long-Form Draft"
            mono={false}
            rows={12}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </div>

        <div className="lg:col-span-6 space-y-3">
          <div className="text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
            Split Output ({posts.length} {posts.length === 1 ? 'post' : 'posts'})
          </div>
          {posts.map((post, idx) => (
            <BrutalCard key={idx} className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold">Post {String(idx + 1).padStart(2, '0')}</span>
                <div className="flex items-center gap-3">
                  <span className="opacity-70">{post.length}/{maxChars}</span>
                  <CopyButton text={post} label="Copy" />
                </div>
              </div>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{post}</p>
            </BrutalCard>
          ))}
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

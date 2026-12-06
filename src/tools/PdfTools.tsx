import React, { useEffect, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { ArrowDown, ArrowUp, Download, FileText, Sparkles, Trash2 } from 'lucide-react';
import { ToolMeta } from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { ToolWorkspaceLayout } from '../components/ui/ToolWorkspaceLayout';
import { BrutalButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { BrutalInput, BrutalSelect, BrutalSlider, BrutalCheckbox } from '../components/ui/BrutalFields';
import { FileDropzone } from '../components/ui/FileDropzone';
import { StatStrip } from '../components/ui/StatStrip';
import { downloadBlob } from '../utils/download';
import { formatBytes, toWinAnsiSafe } from '../utils/toolEngines';

async function createSamplePdfBytes(title: string, pageCount = 3): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  doc.setAuthor('QuickMate Local Studio');
  doc.setSubject('Browser-local generated sample PDF');
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);

  for (let i = 1; i <= pageCount; i++) {
    const page = doc.addPage([595, 842]);
    page.drawRectangle({ x: 40, y: 740, width: 515, height: 60, color: rgb(0.04, 0.04, 0.04) });
    page.drawText(`${title} — Page ${i} of ${pageCount}`, {
      x: 56,
      y: 764,
      size: 16,
      font: fontBold,
      color: rgb(0.96, 0.96, 0.94),
    });
    page.drawText('Generated 100% locally in your browser using pdf-lib.', {
      x: 40,
      y: 690,
      size: 12,
      font: fontReg,
      color: rgb(0.2, 0.2, 0.2),
    });
    page.drawText(`Document section 0${i}. Edit, merge, split, rotate, or watermark freely.`, {
      x: 40,
      y: 660,
      size: 11,
      font: fontReg,
      color: rgb(0.35, 0.35, 0.35),
    });
  }
  return doc.save();
}

export function PdfMergeTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [items, setItems] = useState<{ id: string; name: string; pages: number; bytes: Uint8Array }[]>([]);
  const [mergedBytes, setMergedBytes] = useState<Uint8Array | null>(null);
  const [mergedSummary, setMergedSummary] = useState<{ totalPages: number; files: { name: string; pages: number }[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addPdfFiles = async (files: File[]) => {
    setError(null);
    const next: { id: string; name: string; pages: number; bytes: Uint8Array }[] = [];
    for (const file of files) {
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const doc = await PDFDocument.load(bytes);
        next.push({
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          name: file.name,
          pages: doc.getPageCount(),
          bytes,
        });
      } catch {
        setError(`Could not read "${file.name}". Ensure it is an unencrypted PDF.`);
      }
    }
    if (next.length > 0) {
      setItems((prev) => [...prev, ...next]);
      setMergedBytes(null);
      setMergedSummary(null);
    }
  };

  const loadSamples = async () => {
    setError(null);
    const a = await createSamplePdfBytes('Quarterly Brief A', 2);
    const b = await createSamplePdfBytes('Appendix B', 2);
    setItems([
      { id: 'sample-a', name: 'quarterly-brief-a.pdf', pages: 2, bytes: a },
      { id: 'sample-b', name: 'appendix-b.pdf', pages: 2, bytes: b },
    ]);
    setMergedBytes(null);
    setMergedSummary(null);
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff && (handoff.type === 'application/pdf' || handoff.name.toLowerCase().endsWith('.pdf'))) {
      addPdfFiles([handoff]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moveItem = (index: number, dir: -1 | 1) => {
    setItems((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
    setMergedBytes(null);
    setMergedSummary(null);
  };

  const handleMerge = async () => {
    if (items.length === 0) return;
    setError(null);
    try {
      const merged = await PDFDocument.create();
      const filesSummary: { name: string; pages: number }[] = [];
      for (const item of items) {
        const src = await PDFDocument.load(item.bytes);
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
        filesSummary.push({ name: item.name, pages: copied.length });
      }
      const bytes = await merged.save();
      setMergedBytes(bytes);
      setMergedSummary({ totalPages: merged.getPageCount(), files: filesSummary });
    } catch {
      setError('Failed to merge one or more PDF files.');
    }
  };

  const totalPages = items.reduce((sum, i) => sum + i.pages, 0);

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <BrutalButton size="sm" onClick={loadSamples} icon={<Sparkles className="w-3.5 h-3.5" />}>
          Load 2 Sample PDFs
        </BrutalButton>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <FileDropzone
            compact
            multiple
            accept="application/pdf,.pdf"
            title="Drop PDF files to merge"
            description="Reorder documents freely before combining."
            onFiles={addPdfFiles}
          />

          {error && (
            <div className="p-3 border-[1.5px] border-[#DC2626] text-xs font-medium text-[#DC2626]" role="alert">
              {error}
            </div>
          )}

          <BrutalCard className="space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span>Queue ({items.length} files · {totalPages} pages)</span>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setItems([]);
                    setMergedSummary(null);
                    setMergedBytes(null);
                  }}
                  className="text-[#DC2626] hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

            {items.length === 0 ? (
              <p className="text-sm text-[#52524E] dark:text-[#A1A19A] py-4">
                Add PDFs above or click &ldquo;Load 2 Sample PDFs&rdquo; to test local merging.
              </p>
            ) : (
              <ul className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34]">
                {items.map((item, idx) => (
                  <li key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-2">
                      <FileText className="w-4 h-4 shrink-0 text-[#FF3B1D]" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{item.name}</p>
                        <p className="text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
                          {item.pages} pages · {formatBytes(item.bytes.byteLength)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Move ${item.name} up`}
                        disabled={idx === 0}
                        onClick={() => moveItem(idx, -1)}
                        className="p-1.5 border border-[#0A0A0A]/25 dark:border-[#34343B] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${item.name} down`}
                        disabled={idx === items.length - 1}
                        onClick={() => moveItem(idx, 1)}
                        className="p-1.5 border border-[#0A0A0A]/25 dark:border-[#34343B] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => {
                          setItems((prev) => prev.filter((x) => x.id !== item.id));
                          setMergedBytes(null);
                          setMergedSummary(null);
                        }}
                        className="p-1.5 border border-[#DC2626]/50 text-[#DC2626] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <BrutalButton variant="primary" className="flex-1" disabled={items.length === 0} onClick={handleMerge}>
                Merge {totalPages} Pages
              </BrutalButton>
              {mergedBytes && (
                <BrutalButton
                  variant="accent"
                  icon={<Download className="w-4 h-4" />}
                  onClick={() =>
                    downloadBlob(new Blob([mergedBytes.buffer as ArrayBuffer], { type: 'application/pdf' }), 'merged.pdf')
                  }
                >
                  Download PDF
                </BrutalButton>
              )}
            </div>
          </BrutalCard>
        </div>

        <div className="lg:col-span-7">
          <BrutalCard className="h-full min-h-[420px] flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
              <span>Merged PDF Preview</span>
              <span>
                {mergedBytes && mergedSummary
                  ? `${mergedSummary.totalPages} pages · ${formatBytes(mergedBytes.byteLength)}`
                  : 'Pending merge'}
              </span>
            </div>
            {mergedBytes && mergedSummary ? (
              <div
                data-testid="merged-pdf-preview"
                className="flex-1 max-h-[500px] overflow-y-auto brutal-grid-bg rounded-[8px] border border-[#0A0A0A]/15 dark:border-[#2E2E34] p-5 space-y-4"
              >
                <div className="flex items-center justify-between text-xs font-mono bg-white dark:bg-[#141416] border border-[#0A0A0A]/25 dark:border-[#34343B] rounded-[6px] px-3 py-2">
                  <span className="font-semibold text-[#16A34A]">Merged PDF ready to download</span>
                  <span>merged.pdf</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {mergedSummary.files.flatMap((fileInfo, fIdx) =>
                    Array.from({ length: fileInfo.pages }, (_, pIdx) => ({
                      key: `${fIdx}-${pIdx}`,
                      sourceName: fileInfo.name,
                      sourcePage: pIdx + 1,
                    }))
                  ).map((sheet, idx) => (
                    <div
                      key={sheet.key}
                      className="bg-white text-[#0A0A0A] border-[1.5px] border-[#0A0A0A] rounded-[4px] brutal-shadow-sm p-3 flex flex-col justify-between"
                      style={{ aspectRatio: '210 / 297' }}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between font-mono text-[10px] text-[#FF3B1D] font-bold">
                          <span>PAGE {idx + 1}</span>
                          <span>#{sheet.sourcePage}</span>
                        </div>
                        <div className="h-1.5 w-3/4 bg-[#0A0A0A] rounded-[1px]" />
                        <div className="h-1 w-full bg-[#0A0A0A]/25 rounded-[1px]" />
                        <div className="h-1 w-5/6 bg-[#0A0A0A]/25 rounded-[1px]" />
                      </div>
                      <p className="font-mono text-[10px] text-[#52524E] truncate border-t border-[#0A0A0A]/15 pt-1.5">
                        {sheet.sourceName}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center brutal-grid-bg border border-[#0A0A0A]/15 dark:border-[#2E2E34] text-sm text-[#52524E] dark:text-[#A1A19A] p-6 text-center">
                Add PDF files and click &ldquo;Merge&rdquo; to render a live preview here.
              </div>
            )}
          </BrutalCard>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function PdfSplitTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [fileName, setFileName] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [rangeInput, setRangeInput] = useState('1-2');
  const [extractedPages, setExtractedPages] = useState<number[]>([]);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadBytes = async (bytes: Uint8Array, name: string) => {
    try {
      const doc = await PDFDocument.load(bytes);
      setPdfBytes(bytes);
      setFileName(name);
      setPageCount(doc.getPageCount());
      setRangeInput(doc.getPageCount() >= 2 ? '1-2' : '1');
      setResultBytes(null);
      setExtractedPages([]);
      setError(null);
    } catch {
      setError('Unable to parse PDF file. Ensure it is not password-protected.');
    }
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff && (handoff.type === 'application/pdf' || handoff.name.toLowerCase().endsWith('.pdf'))) {
      handoff.arrayBuffer().then((buf) => loadBytes(new Uint8Array(buf), handoff.name));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSample = async () => {
    const bytes = await createSamplePdfBytes('Product Specification', 5);
    await loadBytes(bytes, 'product-spec-5p.pdf');
  };

  const extractPages = async () => {
    if (!pdfBytes) return;
    setError(null);
    const indices = new Set<number>();
    for (const token of rangeInput.split(',')) {
      const trimmed = token.trim();
      if (!trimmed) continue;
      if (trimmed.includes('-')) {
        const [a, b] = trimmed.split('-').map((n) => parseInt(n.trim(), 10));
        if (!Number.isNaN(a) && !Number.isNaN(b)) {
          for (let p = Math.min(a, b); p <= Math.max(a, b); p++) {
            if (p >= 1 && p <= pageCount) indices.add(p - 1);
          }
        }
      } else {
        const p = parseInt(trimmed, 10);
        if (!Number.isNaN(p) && p >= 1 && p <= pageCount) indices.add(p - 1);
      }
    }

    const sorted = Array.from(indices).sort((a, b) => a - b);
    if (sorted.length === 0) {
      setError(`Specify valid page numbers between 1 and ${pageCount} (e.g. 1-3, 5).`);
      return;
    }

    try {
      const src = await PDFDocument.load(pdfBytes);
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, sorted);
      copied.forEach((p) => out.addPage(p));
      const saved = await out.save();
      setResultBytes(saved);
      setExtractedPages(sorted.map((i) => i + 1));
    } catch {
      setError('Failed to extract pages from this PDF.');
    }
  };

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <BrutalButton size="sm" onClick={loadSample} icon={<Sparkles className="w-3.5 h-3.5" />}>
          Load 5-Page Sample
        </BrutalButton>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <FileDropzone
            compact
            accept="application/pdf,.pdf"
            title="Drop a PDF to split"
            onFiles={async (files) => {
              if (files[0]) {
                await loadBytes(new Uint8Array(await files[0].arrayBuffer()), files[0].name);
              }
            }}
          />

          <BrutalCard className="space-y-4">
            {pdfBytes && (
              <StatStrip
                items={[
                  { label: 'Loaded', value: fileName },
                  { label: 'Total Pages', value: pageCount },
                ]}
              />
            )}

            <BrutalInput
              label="Page Range to Extract"
              hint={pageCount ? `1 to ${pageCount}` : undefined}
              placeholder="e.g. 1-3, 5"
              mono
              value={rangeInput}
              onChange={(e) => setRangeInput(e.target.value)}
              error={error ?? undefined}
            />

            <div className="flex flex-wrap gap-2">
              <BrutalButton variant="primary" className="flex-1" disabled={!pdfBytes} onClick={extractPages}>
                Extract Pages
              </BrutalButton>
              {resultBytes && (
                <BrutalButton
                  variant="accent"
                  icon={<Download className="w-4 h-4" />}
                  onClick={() =>
                    downloadBlob(
                      new Blob([resultBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
                      `extracted-${fileName || 'pages.pdf'}`
                    )
                  }
                >
                  Download
                </BrutalButton>
              )}
            </div>
          </BrutalCard>
        </div>

        <div className="lg:col-span-7">
          <BrutalCard className="h-full min-h-[420px] flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
              <span>Extracted PDF Preview</span>
              <span>
                {resultBytes ? `${extractedPages.length} pages · ${formatBytes(resultBytes.byteLength)}` : 'Waiting'}
              </span>
            </div>
            {resultBytes && extractedPages.length > 0 ? (
              <div
                data-testid="split-pdf-preview"
                className="flex-1 max-h-[500px] overflow-y-auto brutal-grid-bg rounded-[8px] border border-[#0A0A0A]/15 dark:border-[#2E2E34] p-5 space-y-4"
              >
                <div className="flex items-center justify-between text-xs font-mono bg-white dark:bg-[#141416] border border-[#0A0A0A]/25 dark:border-[#34343B] rounded-[6px] px-3 py-2">
                  <span className="font-semibold text-[#16A34A]">
                    Extracted pages: {extractedPages.join(', ')}
                  </span>
                  <span>extracted-{fileName || 'pages.pdf'}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {extractedPages.map((origPage, idx) => (
                    <div
                      key={origPage}
                      className="bg-white text-[#0A0A0A] border-[1.5px] border-[#0A0A0A] rounded-[4px] brutal-shadow-sm p-3 flex flex-col justify-between"
                      style={{ aspectRatio: '210 / 297' }}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                          <span className="text-[#FF3B1D]">NEW #{idx + 1}</span>
                          <span className="text-[#52524E]">SRC p.{origPage}</span>
                        </div>
                        <div className="h-1.5 w-4/5 bg-[#0A0A0A] rounded-[1px]" />
                        <div className="h-1 w-full bg-[#0A0A0A]/25 rounded-[1px]" />
                        <div className="h-1 w-3/4 bg-[#0A0A0A]/25 rounded-[1px]" />
                      </div>
                      <p className="font-mono text-[10px] text-[#52524E] truncate border-t border-[#0A0A0A]/15 pt-1.5">
                        {fileName}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center brutal-grid-bg border border-[#0A0A0A]/15 dark:border-[#2E2E34] text-sm text-[#52524E] dark:text-[#A1A19A] p-6 text-center">
                Load a PDF and choose page ranges to generate an extracted preview.
              </div>
            )}
          </BrutalCard>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function PdfRotateWatermarkTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [fileName, setFileName] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [rotation, setRotation] = useState('0');
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [opacity, setOpacity] = useState(25);
  const [addPageNumbers, setAddPageNumbers] = useState(true);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPdfBytes = async (bytes: Uint8Array, name: string) => {
    setError(null);
    try {
      const doc = await PDFDocument.load(bytes);
      setPdfBytes(bytes);
      setFileName(name);
      setPageCount(doc.getPageCount());
      setOutputBytes(null);
    } catch {
      setError('Could not read PDF file. Ensure it is an unencrypted PDF.');
    }
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff && (handoff.type === 'application/pdf' || handoff.name.toLowerCase().endsWith('.pdf'))) {
      handoff.arrayBuffer().then((buf) => loadPdfBytes(new Uint8Array(buf), handoff.name));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSample = async () => {
    const bytes = await createSamplePdfBytes('Design Review', 3);
    await loadPdfBytes(bytes, 'design-review.pdf');
  };

  const applyChanges = async () => {
    if (!pdfBytes) return;
    setError(null);
    try {
      const doc = await PDFDocument.load(pdfBytes);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();
      const rot = Number(rotation);
      const safeWatermark = toWinAnsiSafe(watermarkText.trim());

      pages.forEach((page, index) => {
        if (rot !== 0) {
          page.setRotation(degrees((page.getRotation().angle + rot) % 360));
        }
        const { width, height } = page.getSize();
        if (safeWatermark) {
          page.drawText(safeWatermark, {
            x: width * 0.18,
            y: height * 0.45,
            size: 46,
            font,
            color: rgb(0.95, 0.23, 0.11),
            opacity: opacity / 100,
            rotate: degrees(35),
          });
        }
        if (addPageNumbers) {
          page.drawText(`${index + 1} / ${pages.length}`, {
            x: width - 64,
            y: 24,
            size: 10,
            font,
            color: rgb(0.2, 0.2, 0.2),
          });
        }
      });

      const saved = await doc.save();
      setOutputBytes(saved);
    } catch {
      setError('Could not stamp this PDF. Verify it is not encrypted.');
    }
  };

  const rotDeg = Number(rotation);

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <BrutalButton size="sm" onClick={loadSample} icon={<Sparkles className="w-3.5 h-3.5" />}>
          Load Sample PDF
        </BrutalButton>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <FileDropzone
            compact
            accept="application/pdf,.pdf"
            title="Drop PDF to rotate or stamp"
            onFiles={async (files) => {
              if (files[0]) {
                await loadPdfBytes(new Uint8Array(await files[0].arrayBuffer()), files[0].name);
              }
            }}
          />

          {error && (
            <div className="p-3 rounded-[8px] border-[1.5px] border-[#DC2626] text-xs font-medium text-[#DC2626]" role="alert">
              {error}
            </div>
          )}

          <BrutalCard className="space-y-4">
            <BrutalSelect
              label="Rotate All Pages"
              value={rotation}
              onChange={(e) => setRotation(e.target.value)}
              options={[
                { value: '0', label: '0° (No rotation)' },
                { value: '90', label: '90° Clockwise' },
                { value: '180', label: '180° Upside down' },
                { value: '270', label: '270° Counter-clockwise' },
              ]}
            />

            <BrutalInput
              label="Diagonal Watermark Text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              placeholder="Leave empty for none"
            />

            <BrutalSlider label="Watermark Opacity" value={opacity} min={5} max={80} unit="%" onChange={setOpacity} />

            <BrutalCheckbox label="Stamp page numbers (bottom right)" checked={addPageNumbers} onChange={setAddPageNumbers} />

            <div className="flex flex-wrap gap-2">
              <BrutalButton variant="primary" className="flex-1" disabled={!pdfBytes} onClick={applyChanges}>
                Apply & Preview
              </BrutalButton>
              {outputBytes && (
                <BrutalButton
                  variant="accent"
                  icon={<Download className="w-4 h-4" />}
                  onClick={() =>
                    downloadBlob(
                      new Blob([outputBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
                      `stamped-${fileName || 'document.pdf'}`
                    )
                  }
                >
                  Download
                </BrutalButton>
              )}
            </div>
          </BrutalCard>
        </div>

        <div className="lg:col-span-7">
          <BrutalCard className="h-full min-h-[420px] flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
              <span>Stamped PDF Preview {fileName ? `· ${fileName}` : ''}</span>
              <span>
                {outputBytes ? `${pageCount} pages · ${formatBytes(outputBytes.byteLength)}` : pdfBytes ? `${pageCount} pages loaded` : 'No file'}
              </span>
            </div>
            {pdfBytes ? (
              <div
                data-testid="watermark-pdf-preview"
                className="flex-1 brutal-grid-bg rounded-[8px] border border-[#0A0A0A]/15 dark:border-[#2E2E34] p-6 flex flex-col items-center justify-center gap-4 overflow-hidden"
              >
                <div
                  className="relative w-full max-w-[300px] bg-white text-[#0A0A0A] border-[1.5px] border-[#0A0A0A] rounded-[4px] brutal-shadow-sm p-6 flex flex-col justify-between overflow-hidden transition-transform duration-200"
                  style={{
                    aspectRatio: rotDeg % 180 !== 0 ? '297 / 210' : '210 / 297',
                  }}
                >
                  <div className="space-y-2.5 opacity-30 pointer-events-none">
                    <div className="h-3.5 w-3/4 bg-[#0A0A0A] rounded-[2px]" />
                    <div className="h-2 w-full bg-[#0A0A0A]/50 rounded-[2px]" />
                    <div className="h-2 w-5/6 bg-[#0A0A0A]/50 rounded-[2px]" />
                    <div className="h-2 w-11/12 bg-[#0A0A0A]/50 rounded-[2px]" />
                  </div>

                  {watermarkText.trim() && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span
                        className="font-display font-extrabold text-2xl sm:text-3xl tracking-wider text-[#FF3B1D] select-none whitespace-nowrap"
                        style={{ opacity: opacity / 100, transform: 'rotate(-35deg)' }}
                      >
                        {watermarkText.trim()}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[10px] font-mono text-[#52524E]">
                    <span>ROTATION: {rotDeg}°</span>
                    {addPageNumbers && <span>1 / {Math.max(1, pageCount)}</span>}
                  </div>
                </div>
                {outputBytes && (
                  <span className="text-xs font-mono text-[#16A34A] font-semibold">
                    Stamped PDF compiled ({formatBytes(outputBytes.byteLength)}) — click Download
                  </span>
                )}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center brutal-grid-bg border border-[#0A0A0A]/15 dark:border-[#2E2E34] text-sm text-[#52524E] dark:text-[#A1A19A] p-6 text-center">
                Load a PDF and click &ldquo;Apply & Preview&rdquo; to see the stamped output.
              </div>
            )}
          </BrutalCard>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function PdfMetadataTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [fileName, setFileName] = useState('');
  const [pages, setPages] = useState(0);
  const [meta, setMeta] = useState({ title: '', author: '', subject: '', keywords: '', creator: '' });
  const [error, setError] = useState<string | null>(null);

  const inspectPdf = async (bytes: Uint8Array, name: string) => {
    setError(null);
    try {
      const doc = await PDFDocument.load(bytes);
      setPdfBytes(bytes);
      setFileName(name);
      setPages(doc.getPageCount());
      setMeta({
        title: doc.getTitle() ?? '',
        author: doc.getAuthor() ?? '',
        subject: doc.getSubject() ?? '',
        keywords: doc.getKeywords() ?? '',
        creator: doc.getCreator() ?? '',
      });
    } catch {
      setError('Unable to read PDF metadata. Ensure the file is valid and unencrypted.');
    }
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff && (handoff.type === 'application/pdf' || handoff.name.toLowerCase().endsWith('.pdf'))) {
      handoff.arrayBuffer().then((buf) => inspectPdf(new Uint8Array(buf), handoff.name));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSample = async () => {
    const bytes = await createSamplePdfBytes('Annual Report Draft', 2);
    await inspectPdf(bytes, 'annual-report.pdf');
  };

  const exportWithMetadata = async (stripAll: boolean) => {
    if (!pdfBytes) return;
    setError(null);
    try {
      const doc = await PDFDocument.load(pdfBytes);
      doc.setTitle(stripAll ? '' : meta.title);
      doc.setAuthor(stripAll ? '' : meta.author);
      doc.setSubject(stripAll ? '' : meta.subject);
      doc.setKeywords(stripAll ? [] : meta.keywords.split(',').map((k) => k.trim()).filter(Boolean));
      doc.setCreator(stripAll ? '' : meta.creator);
      doc.setProducer(stripAll ? '' : 'QuickMate Local');
      const saved = await doc.save();
      if (stripAll) {
        setMeta({ title: '', author: '', subject: '', keywords: '', creator: '' });
      }
      downloadBlob(
        new Blob([saved.buffer as ArrayBuffer], { type: 'application/pdf' }),
        `${stripAll ? 'cleaned' : 'updated'}-${fileName || 'document.pdf'}`
      );
    } catch {
      setError('Failed to save updated PDF metadata.');
    }
  };

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <BrutalButton size="sm" onClick={loadSample} icon={<Sparkles className="w-3.5 h-3.5" />}>
          Load Sample PDF
        </BrutalButton>
      }
    >
      <div className="space-y-6">
        <FileDropzone
          compact
          accept="application/pdf,.pdf"
          title="Drop a PDF to inspect or scrub metadata"
          onFiles={async (files) => {
            if (files[0]) {
              await inspectPdf(new Uint8Array(await files[0].arrayBuffer()), files[0].name);
            }
          }}
        />

        {error && (
          <div className="p-3 rounded-[8px] border-[1.5px] border-[#DC2626] text-xs font-medium text-[#DC2626]" role="alert">
            {error}
          </div>
        )}

        {pdfBytes && (
          <StatStrip
            items={[
              { label: 'File', value: fileName },
              { label: 'Pages', value: pages },
              { label: 'Size', value: formatBytes(pdfBytes.byteLength) },
            ]}
          />
        )}

        <BrutalCard className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <BrutalInput
              label="Title"
              value={meta.title}
              onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))}
            />
            <BrutalInput
              label="Author"
              value={meta.author}
              onChange={(e) => setMeta((m) => ({ ...m, author: e.target.value }))}
            />
            <BrutalInput
              label="Subject"
              value={meta.subject}
              onChange={(e) => setMeta((m) => ({ ...m, subject: e.target.value }))}
            />
            <BrutalInput
              label="Creator Application"
              value={meta.creator}
              onChange={(e) => setMeta((m) => ({ ...m, creator: e.target.value }))}
            />
          </div>
          <BrutalInput
            label="Keywords (comma separated)"
            value={meta.keywords}
            onChange={(e) => setMeta((m) => ({ ...m, keywords: e.target.value }))}
          />
          <div className="flex flex-wrap gap-3 pt-2">
            <BrutalButton
              variant="primary"
              disabled={!pdfBytes}
              icon={<Download className="w-4 h-4" />}
              onClick={() => exportWithMetadata(false)}
            >
              Save Updated PDF
            </BrutalButton>
            <BrutalButton
              variant="danger"
              disabled={!pdfBytes}
              onClick={() => exportWithMetadata(true)}
            >
              Strip All Metadata & Download
            </BrutalButton>
          </div>
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

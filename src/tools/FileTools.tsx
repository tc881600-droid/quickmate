import React, { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download, File as FileIcon, Trash2 } from 'lucide-react';
import { ToolMeta } from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { ToolWorkspaceLayout } from '../components/ui/ToolWorkspaceLayout';
import { BrutalButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { FileDropzone } from '../components/ui/FileDropzone';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { StatStrip } from '../components/ui/StatStrip';
import { CopyButton } from '../components/ui/CopyButton';
import { detectMagicSignature, formatBytes } from '../utils/toolEngines';
import { downloadBlob } from '../utils/download';

export function ZipStudioTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [mode, setMode] = useState<'create' | 'extract'>('create');
  const [filesToZip, setFilesToZip] = useState<File[]>([]);
  const [archiveEntries, setArchiveEntries] = useState<{ name: string; size: number; dir: boolean; file: JSZip.JSZipObject }[]>([]);
  const [archiveName, setArchiveName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const openZipFile = async (file: File) => {
    setError(null);
    try {
      const zip = await JSZip.loadAsync(file);
      const list: { name: string; size: number; dir: boolean; file: JSZip.JSZipObject }[] = [];
      for (const [name, entry] of Object.entries(zip.files)) {
        const buf = entry.dir ? new Uint8Array(0) : await entry.async('uint8array');
        list.push({ name, size: buf.byteLength, dir: entry.dir, file: entry });
      }
      setArchiveName(file.name);
      setArchiveEntries(list);
      setMode('extract');
    } catch {
      setError('Selected file is not a valid ZIP archive.');
    }
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (!handoff) return;
    if (handoff.name.toLowerCase().endsWith('.zip')) {
      openZipFile(handoff);
    } else {
      setFilesToZip([handoff]);
      setMode('create');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const buildZip = async () => {
    setError(null);
    try {
      const zip = new JSZip();
      const seen = new Map<string, number>();
      filesToZip.forEach((f) => {
        const count = seen.get(f.name) ?? 0;
        seen.set(f.name, count + 1);
        let entryName = f.name;
        if (count > 0) {
          const dotIdx = f.name.lastIndexOf('.');
          entryName = dotIdx > 0 ? `${f.name.slice(0, dotIdx)} (${count + 1})${f.name.slice(dotIdx)}` : `${f.name} (${count + 1})`;
        }
        zip.file(entryName, f);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(blob, 'quickmate-archive.zip');
    } catch {
      setError('Failed to build ZIP archive.');
    }
  };

  const addSampleBundle = () => {
    const f1 = new File(['# README\nBundled locally in browser memory.'], 'README.md', { type: 'text/markdown' });
    const f2 = new File([JSON.stringify({ studio: 'QuickMate', local: true }, null, 2)], 'config.json', {
      type: 'application/json',
    });
    setFilesToZip([f1, f2]);
    setMode('create');
  };

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <SegmentedControl
          value={mode}
          onChange={setMode}
          ariaLabel="ZIP mode"
          options={[
            { value: 'create', label: 'Create ZIP' },
            { value: 'extract', label: 'Inspect / Extract' },
          ]}
        />
      }
    >
      {mode === 'create' ? (
        <div className="space-y-5">
          <FileDropzone
            multiple
            title="Drop files to bundle into a .ZIP"
            description="All compression executes in browser RAM."
            onFiles={(files) => setFilesToZip((prev) => [...prev, ...files])}
          />

          <BrutalCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs">
                {filesToZip.length} files queued · {formatBytes(filesToZip.reduce((s, f) => s + f.size, 0))}
              </span>
              <div className="flex gap-2">
                <BrutalButton size="sm" onClick={addSampleBundle}>Add Sample Files</BrutalButton>
                {filesToZip.length > 0 && (
                  <BrutalButton size="sm" variant="danger" onClick={() => setFilesToZip([])}>
                    Clear
                  </BrutalButton>
                )}
              </div>
            </div>

            {filesToZip.length > 0 && (
              <ul className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34]">
                {filesToZip.map((f, idx) => (
                  <li key={`${f.name}-${idx}`} className="py-2 flex items-center justify-between gap-3 text-sm">
                    <span className="inline-flex items-center gap-2 truncate">
                      <FileIcon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{f.name}</span>
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-xs opacity-65">{formatBytes(f.size)}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${f.name}`}
                        onClick={() => setFilesToZip((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-[#DC2626] cursor-pointer p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <BrutalButton
              variant="primary"
              disabled={filesToZip.length === 0}
              icon={<Archive className="w-4 h-4" />}
              onClick={buildZip}
            >
              Build & Download .ZIP
            </BrutalButton>
          </BrutalCard>
        </div>
      ) : (
        <div className="space-y-5">
          <FileDropzone
            accept=".zip,application/zip"
            title="Drop a .ZIP archive to inspect and extract"
            onFiles={(files) => files[0] && openZipFile(files[0])}
          />

          {error && (
            <div className="p-3 border-[1.5px] border-[#DC2626] text-xs font-medium text-[#DC2626]" role="alert">
              {error}
            </div>
          )}

          {archiveEntries.length > 0 && (
            <BrutalCard className="space-y-3">
              <div className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A]">
                Archive: {archiveName} · {archiveEntries.length} entries
              </div>
              <ul className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34]">
                {archiveEntries.map((entry) => (
                  <li key={entry.name} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                    <span className="font-mono text-xs truncate">{entry.name}</span>
                    {!entry.dir && (
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-xs opacity-65">{formatBytes(entry.size)}</span>
                        <BrutalButton
                          size="sm"
                          icon={<Download className="w-3.5 h-3.5" />}
                          onClick={async () => {
                            const blob = await entry.file.async('blob');
                            downloadBlob(blob, entry.name.split('/').pop() || entry.name);
                          }}
                        >
                          Extract
                        </BrutalButton>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </BrutalCard>
          )}
        </div>
      )}
    </ToolWorkspaceLayout>
  );
}

export function HexInspectorTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [info, setInfo] = useState<{
    name: string;
    size: number;
    declaredMime: string;
    detected: { mime: string; label: string };
    sha256: string;
    rows: { offset: string; hex: string; ascii: string }[];
  } | null>(null);

  const inspectFile = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const detected = detectMagicSignature(bytes);
      let sha256 = 'Unavailable (requires secure context)';
      if (crypto?.subtle) {
        const hashBuf = await crypto.subtle.digest('SHA-256', buffer);
        sha256 = Array.from(new Uint8Array(hashBuf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      }

      const slice = bytes.slice(0, 512);
      const rows: { offset: string; hex: string; ascii: string }[] = [];
      for (let i = 0; i < slice.length; i += 16) {
        const chunk = slice.slice(i, i + 16);
        const offset = i.toString(16).padStart(8, '0');
        const hex = Array.from(chunk)
          .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
          .join(' ')
          .padEnd(47, ' ');
        const ascii = Array.from(chunk)
          .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
          .join('');
        rows.push({ offset, hex, ascii });
      }

      setInfo({
        name: file.name,
        size: file.size,
        declaredMime: file.type || 'unknown',
        detected,
        sha256,
        rows,
      });
    } catch {
      // ignore unreadable file
    }
  };

  useEffect(() => {
    const handoff = consumeDroppedFile();
    if (handoff) {
      inspectFile(handoff);
    } else {
      const sampleBytes = new Uint8Array([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
        0x51, 0x75, 0x69, 0x63, 0x6b, 0x4d, 0x61, 0x74, 0x65, 0x20, 0x20, 0x48, 0x65, 0x78, 0x21, 0x00,
      ]);
      inspectFile(new File([sampleBytes], 'sample-header.png', { type: 'image/png' }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="space-y-5">
        <FileDropzone
          compact
          title="Drop any binary or text file to inspect"
          description="Detects magic bytes, SHA-256 digest, and renders first 512 bytes in Hex/ASCII."
          onFiles={(f) => f[0] && inspectFile(f[0])}
        />

        {info && (
          <>
            <StatStrip
              items={[
                { label: 'File Name', value: info.name },
                { label: 'Magic Detection', value: info.detected.label, accent: true },
                { label: 'Detected MIME', value: info.detected.mime },
                { label: 'Size', value: formatBytes(info.size) },
              ]}
            />

            <BrutalCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-xs font-semibold block">SHA-256 Digest</span>
                <p className="font-mono text-xs break-all text-[#52524E] dark:text-[#A1A19A] mt-0.5">{info.sha256}</p>
              </div>
              <CopyButton text={info.sha256} label="Copy SHA-256" />
            </BrutalCard>

            <BrutalCard padded={false} className="overflow-x-auto">
              <pre className="p-4 font-mono text-xs leading-relaxed">
                {info.rows.map((r) => `${r.offset}  ${r.hex}  |${r.ascii}|`).join('\n')}
              </pre>
            </BrutalCard>
          </>
        )}
      </div>
    </ToolWorkspaceLayout>
  );
}

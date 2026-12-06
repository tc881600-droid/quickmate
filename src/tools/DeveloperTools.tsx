import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeftRight, CheckCircle2, Download } from 'lucide-react';
import { ToolMeta } from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { ToolWorkspaceLayout } from '../components/ui/ToolWorkspaceLayout';
import { BrutalButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { BrutalCheckbox, BrutalInput, BrutalTextarea } from '../components/ui/BrutalFields';
import { CopyButton } from '../components/ui/CopyButton';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { StatStrip } from '../components/ui/StatStrip';
import {
  analyzeCron,
  buildUnifiedPatch,
  ChmodState,
  chmodToStrings,
  computeLineDiff,
  decodeBase64Utf8,
  decodeJwt,
  encodeBase64Utf8,
  octalToChmod,
  runRegex,
} from '../utils/toolEngines';
import { downloadText } from '../utils/download';

const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfODQyOTAxIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc3MDAwMDAwMCwiZXhwIjoxODkzNDU2MDAwfQ.signature_verified_client_local_demo';

export function JwtDecoderTool({ tool }: { tool: ToolMeta }) {
  const [token, setToken] = useState(SAMPLE_JWT);
  const decoded = useMemo(() => decodeJwt(token), [token]);

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={<BrutalButton size="sm" onClick={() => setToken(SAMPLE_JWT)}>Sample JWT</BrutalButton>}
    >
      <div className="space-y-5">
        <BrutalTextarea
          label="Encoded JWT Token"
          rows={4}
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Paste header.payload.signature token..."
          error={!decoded.valid ? decoded.error : undefined}
        />

        {decoded.valid && (
          <>
            <div className="flex flex-wrap items-center gap-4 p-4 border-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] bg-white dark:bg-[#141416] text-xs font-mono">
              <div className="inline-flex items-center gap-2 font-semibold">
                {decoded.isExpired === true ? (
                  <>
                    <AlertCircle className="w-4 h-4 text-[#DC2626]" />
                    <span className="text-[#DC2626]">Expired Token</span>
                  </>
                ) : decoded.isExpired === false ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                    <span className="text-[#16A34A]">Active (Not Expired)</span>
                  </>
                ) : (
                  <span>No exp claim present</span>
                )}
              </div>
              {decoded.issuedAt && <span className="text-[#52524E] dark:text-[#A1A19A]">Issued: {decoded.issuedAt}</span>}
              {decoded.expiresAt && <span className="text-[#52524E] dark:text-[#A1A19A]">Expires: {decoded.expiresAt}</span>}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <BrutalCard className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-sm">Header (JOSE)</h2>
                  <CopyButton text={JSON.stringify(decoded.header, null, 2)} />
                </div>
                <pre className="p-3 bg-[#F5F4F0] dark:bg-[#0B0B0C] border border-[#0A0A0A]/15 dark:border-[#2E2E34] font-mono text-xs overflow-auto">
                  {JSON.stringify(decoded.header, null, 2)}
                </pre>
              </BrutalCard>

              <BrutalCard className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-sm">Payload (Claims)</h2>
                  <CopyButton text={JSON.stringify(decoded.payload, null, 2)} />
                </div>
                <pre className="p-3 bg-[#F5F4F0] dark:bg-[#0B0B0C] border border-[#0A0A0A]/15 dark:border-[#2E2E34] font-mono text-xs overflow-auto">
                  {JSON.stringify(decoded.payload, null, 2)}
                </pre>
              </BrutalCard>
            </div>
          </>
        )}
      </div>
    </ToolWorkspaceLayout>
  );
}

const REGEX_PRESETS = [
  { label: 'Emails', pattern: '([\\w.-]+)@([\\w.-]+\\.\\w+)', flags: 'g' },
  { label: 'URLs', pattern: 'https?:\\/\\/[\\w.-]+(?:\\/[\\w./?%&=-]*)?', flags: 'gi' },
  { label: 'Hex Colors', pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b', flags: 'g' },
  { label: 'ISO Dates', pattern: '(\\d{4})-(\\d{2})-(\\d{2})', flags: 'g' },
];

export function RegexTesterTool({ tool }: { tool: ToolMeta }) {
  const [pattern, setPattern] = useState('([\\w.-]+)@([\\w.-]+\\.\\w+)');
  const [flags, setFlags] = useState('g');
  const [text, setText] = useState(
    'Reach design@quickmate.app or engineering@studio.org before 2026-12-31.\nAccent token: #FF3B1D and ink #0A0A0A.\nDocs at https://quickmate.app/tools/regex-tester'
  );

  const result = useMemo(() => runRegex(pattern, flags, text), [pattern, flags, text]);

  const highlightedNodes = useMemo(() => {
    if (!result.valid || result.matches.length === 0) return [text];
    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    result.matches.forEach((m, idx) => {
      if (m.index > cursor) {
        nodes.push(<span key={`t-${idx}`}>{text.slice(cursor, m.index)}</span>);
      }
      nodes.push(
        <mark
          key={`m-${idx}`}
          className="bg-[#FF3B1D] text-white px-0.5 font-semibold"
        >
          {text.slice(m.index, m.end) || '∅'}
        </mark>
      );
      cursor = m.end;
    });
    if (cursor < text.length) {
      nodes.push(<span key="tail">{text.slice(cursor)}</span>);
    }
    return nodes;
  }, [result, text]);

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {REGEX_PRESETS.map((p) => (
            <BrutalButton
              key={p.label}
              size="sm"
              onClick={() => {
                setPattern(p.pattern);
                setFlags(p.flags);
              }}
            >
              {p.label}
            </BrutalButton>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-9">
            <BrutalInput
              label="Regular Expression Pattern"
              mono
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              error={!result.valid ? result.error : undefined}
            />
          </div>
          <div className="md:col-span-3">
            <BrutalInput
              label="Flags"
              hint="g i m s u"
              mono
              value={flags}
              onChange={(e) => setFlags(e.target.value.replace(/[^gimsuyd]/g, ''))}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <BrutalTextarea
            label="Test String"
            rows={10}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold">
              Live Highlighted Matches ({result.matches.length})
            </span>
            <BrutalCard className="min-h-[246px] font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-words">
              {highlightedNodes}
            </BrutalCard>
          </div>
        </div>

        {result.matches.length > 0 && (
          <BrutalCard padded={false} className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] bg-[#EAE8E1] dark:bg-[#1C1C20]">
                  <th className="px-4 py-2">#</th>
                  <th className="px-4 py-2">Match</th>
                  <th className="px-4 py-2">Index</th>
                  <th className="px-4 py-2">Capture Groups</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34]">
                {result.matches.slice(0, 40).map((m, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-2">{idx + 1}</td>
                    <td className="px-4 py-2 font-semibold text-[#FF3B1D]">{m.match}</td>
                    <td className="px-4 py-2">{m.index}..{m.end}</td>
                    <td className="px-4 py-2">{m.groups.length ? m.groups.join(' | ') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </BrutalCard>
        )}
      </div>
    </ToolWorkspaceLayout>
  );
}

export function DiffCheckerTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [left, setLeft] = useState(
    `const config = {\n  theme: "default",\n  fpsTarget: 60,\n  uploads: "cloud",\n  free: true\n};`
  );
  const [right, setRight] = useState(
    `const config = {\n  theme: "minimal-brutalism",\n  fpsTarget: 120,\n  uploads: "zero-local",\n  free: true,\n  offlineReady: true\n};`
  );

  useEffect(() => {
    const f = consumeDroppedFile();
    if (f) {
      f.text().then((txt) => setLeft(txt));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const diff = useMemo(() => computeLineDiff(left, right), [left, right]);
  const added = diff.filter((d) => d.type === 'add').length;
  const removed = diff.filter((d) => d.type === 'remove').length;
  const unchanged = diff.filter((d) => d.type === 'equal').length;
  const patch = useMemo(() => buildUnifiedPatch(diff), [diff]);

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <>
          <CopyButton text={patch} label="Copy .patch" />
          <BrutalButton
            size="sm"
            variant="primary"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={() => downloadText(patch, 'changes.patch')}
          >
            Export .patch
          </BrutalButton>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <BrutalTextarea label="Original Text" rows={9} value={left} onChange={(e) => setLeft(e.target.value)} />
          <BrutalTextarea label="Modified Text" rows={9} value={right} onChange={(e) => setRight(e.target.value)} />
        </div>

        <StatStrip
          items={[
            { label: 'Added Lines', value: `+${added}`, accent: added > 0 },
            { label: 'Removed Lines', value: `-${removed}` },
            { label: 'Unchanged', value: unchanged },
          ]}
        />

        <BrutalCard padded={false} className="overflow-x-auto">
          <div className="font-mono text-xs divide-y divide-[#0A0A0A]/10 dark:divide-[#2E2E34]">
            {diff.map((line, idx) => (
              <div
                key={idx}
                className={[
                  'px-3 py-1.5 flex items-start gap-3 whitespace-pre',
                  line.type === 'add'
                    ? 'bg-[#16A34A]/15 text-[#14532D] dark:text-[#86EFAC]'
                    : line.type === 'remove'
                    ? 'bg-[#DC2626]/15 text-[#7F1D1D] dark:text-[#FCA5A5]'
                    : 'text-[#0A0A0A] dark:text-[#F4F4F0]',
                ].join(' ')}
              >
                <span className="w-8 text-right opacity-55 select-none shrink-0">{line.oldLine ?? ''}</span>
                <span className="w-8 text-right opacity-55 select-none shrink-0">{line.newLine ?? ''}</span>
                <span className="w-4 font-bold select-none shrink-0">
                  {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' '}
                </span>
                <span className="flex-1">{line.value || ' '}</span>
              </div>
            ))}
          </div>
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

export function Base64UrlTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [codec, setCodec] = useState<'base64' | 'base64url' | 'url' | 'html'>('base64');
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('Hello from QuickMate — 100% browser-local!');

  useEffect(() => {
    const f = consumeDroppedFile();
    if (f) {
      f.text().then((txt) => setInput(txt));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const result = useMemo(() => {
    try {
      if (codec === 'base64') {
        return { ok: true, out: direction === 'encode' ? encodeBase64Utf8(input, false) : decodeBase64Utf8(input) };
      }
      if (codec === 'base64url') {
        return { ok: true, out: direction === 'encode' ? encodeBase64Utf8(input, true) : decodeBase64Utf8(input) };
      }
      if (codec === 'url') {
        return {
          ok: true,
          out: direction === 'encode' ? encodeURIComponent(input) : decodeURIComponent(input),
        };
      }
      if (direction === 'encode') {
        return {
          ok: true,
          out: input
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;'),
        };
      }
      const doc = new DOMParser().parseFromString(input, 'text/html');
      return { ok: true, out: doc.documentElement.textContent ?? '' };
    } catch (err) {
      return { ok: false, out: '', error: err instanceof Error ? err.message : 'Invalid encoded string' };
    }
  }, [codec, direction, input]);

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <SegmentedControl
          value={codec}
          onChange={setCodec}
          ariaLabel="Encoding format"
          options={[
            { value: 'base64', label: 'Base64' },
            { value: 'base64url', label: 'Base64URL' },
            { value: 'url', label: 'URL' },
            { value: 'html', label: 'HTML' },
          ]}
        />
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl
            value={direction}
            onChange={setDirection}
            ariaLabel="Direction"
            options={[
              { value: 'encode', label: 'Encode' },
              { value: 'decode', label: 'Decode' },
            ]}
          />
          <div className="flex items-center gap-2">
            <BrutalButton
              size="sm"
              icon={<ArrowLeftRight className="w-3.5 h-3.5" />}
              onClick={() => {
                if (result.ok) setInput(result.out);
                setDirection((d) => (d === 'encode' ? 'decode' : 'encode'));
              }}
            >
              Swap
            </BrutalButton>
            <CopyButton text={result.out} label="Copy Result" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <BrutalTextarea
            label={direction === 'encode' ? 'Plain Input' : 'Encoded Input'}
            rows={10}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            error={!result.ok ? result.error : undefined}
          />
          <BrutalTextarea
            label={direction === 'encode' ? 'Encoded Output' : 'Decoded Output'}
            rows={10}
            readOnly
            value={result.out}
          />
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

const CRON_PRESETS = [
  { label: 'Every 5 min', expr: '*/5 * * * *' },
  { label: 'Hourly', expr: '0 * * * *' },
  { label: 'Daily 09:00', expr: '0 9 * * *' },
  { label: 'Weekdays 08:30', expr: '30 8 * * 1-5' },
  { label: 'Monthly 1st', expr: '0 0 1 * *' },
];

export function CronParserTool({ tool }: { tool: ToolMeta }) {
  const [expr, setExpr] = useState('*/15 * * * *');
  const analysis = useMemo(() => analyzeCron(expr), [expr]);
  const parts = expr.trim().split(/\s+/);

  const updatePart = (idx: number, val: string) => {
    const padded = [parts[0] ?? '*', parts[1] ?? '*', parts[2] ?? '*', parts[3] ?? '*', parts[4] ?? '*'];
    padded[idx] = val.replace(/\s+/g, '') || '*';
    setExpr(padded.join(' '));
  };

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {CRON_PRESETS.map((p) => (
            <BrutalButton key={p.label} size="sm" onClick={() => setExpr(p.expr)}>
              {p.label}
            </BrutalButton>
          ))}
        </div>

        <BrutalCard className="space-y-5">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <BrutalInput
              className="flex-1"
              label="5-Field Cron Expression"
              mono
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              error={!analysis.valid ? analysis.error : undefined}
            />
            <CopyButton text={expr} label="Copy Cron" size="md" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {['Minute (0-59)', 'Hour (0-23)', 'Day (1-31)', 'Month (1-12)', 'Weekday (0-6)'].map((lbl, idx) => (
              <BrutalInput
                key={lbl}
                label={lbl}
                mono
                value={parts[idx] ?? '*'}
                onChange={(e) => updatePart(idx, e.target.value)}
              />
            ))}
          </div>
        </BrutalCard>

        {analysis.valid && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <BrutalCard className="lg:col-span-5 flex flex-col justify-center">
              <span className="text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">Human Schedule</span>
              <p className="font-display text-2xl font-bold mt-2">{analysis.summary}</p>
            </BrutalCard>
            <BrutalCard className="lg:col-span-7 space-y-2">
              <span className="text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">Next 5 Scheduled Runs (Local Time)</span>
              <ul className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34] font-mono text-sm">
                {analysis.nextRuns.map((d, idx) => (
                  <li key={idx} className="py-2 flex items-center justify-between gap-2">
                    <span className="opacity-60">0{idx + 1}</span>
                    <span>{d.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            </BrutalCard>
          </div>
        )}
      </div>
    </ToolWorkspaceLayout>
  );
}

export function ChmodCalculatorTool({ tool }: { tool: ToolMeta }) {
  const [state, setState] = useState<ChmodState>({
    owner: { r: true, w: true, x: true },
    group: { r: true, w: false, x: true },
    public: { r: true, w: false, x: true },
  });
  const [filename, setFilename] = useState('deploy.sh');

  const { octal, symbolic } = chmodToStrings(state);
  const cli = `chmod ${octal} ${filename || 'file.sh'}`;

  const toggle = (role: keyof ChmodState, perm: 'r' | 'w' | 'x', val: boolean) => {
    setState((prev) => ({ ...prev, [role]: { ...prev[role], [perm]: val } }));
  };

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="space-y-6">
        <StatStrip
          items={[
            { label: 'Octal Notation', value: octal, accent: true },
            { label: 'Symbolic Mode', value: symbolic },
            { label: 'Command', value: cli },
          ]}
        />

        <div className="flex flex-wrap gap-2">
          {[
            { label: '755 (Executable)', code: '755' },
            { label: '644 (Standard File)', code: '644' },
            { label: '600 (Private Key)', code: '600' },
            { label: '777 (Full Access)', code: '777' },
          ].map((preset) => (
            <BrutalButton
              key={preset.code}
              size="sm"
              onClick={() => {
                const parsed = octalToChmod(preset.code);
                if (parsed) setState(parsed);
              }}
            >
              {preset.label}
            </BrutalButton>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(['owner', 'group', 'public'] as const).map((role) => (
            <BrutalCard key={role} className="space-y-3">
              <h2 className="font-display font-bold text-base capitalize">{role}</h2>
              <div className="flex flex-col gap-1">
                <BrutalCheckbox label="Read (4)" checked={state[role].r} onChange={(v) => toggle(role, 'r', v)} />
                <BrutalCheckbox label="Write (2)" checked={state[role].w} onChange={(v) => toggle(role, 'w', v)} />
                <BrutalCheckbox label="Execute (1)" checked={state[role].x} onChange={(v) => toggle(role, 'x', v)} />
              </div>
            </BrutalCard>
          ))}
        </div>

        <BrutalCard className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <BrutalInput
            className="flex-1"
            label="Target Path / Filename"
            mono
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
          />
          <CopyButton text={cli} label="Copy Command" size="md" variant="primary" />
        </BrutalCard>
      </div>
    </ToolWorkspaceLayout>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Download } from 'lucide-react';
import { ToolMeta } from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { ToolWorkspaceLayout } from '../components/ui/ToolWorkspaceLayout';
import { BrutalButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { BrutalCheckbox, BrutalSelect, BrutalTextarea } from '../components/ui/BrutalFields';
import { CopyButton } from '../components/ui/CopyButton';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { formatSql, jsonToCsv, parseCsv, processJson, yamlToJson } from '../utils/toolEngines';
import { downloadText } from '../utils/download';

const SAMPLE_JSON = JSON.stringify(
  {
    studio: 'QuickMate',
    version: 2,
    zeroUpload: true,
    categories: ['Images', 'PDF', 'Data', 'Developer'],
    metrics: { tools: 51, latencyMs: 0, privacy: '100% browser-local' },
  },
  null,
  2
);

function JsonTreeNode({ label, value, depth = 0 }: { label?: string; value: unknown; depth?: number }) {
  const [open, setOpen] = useState(depth < 2);
  const isObject = value !== null && typeof value === 'object';

  if (!isObject) {
    const colorClass =
      typeof value === 'string'
        ? 'text-[#15803D] dark:text-[#4ADE80]'
        : typeof value === 'number'
        ? 'text-[#FF3B1D]'
        : typeof value === 'boolean'
        ? 'text-[#2563EB] dark:text-[#60A5FA]'
        : 'text-[#52524E]';
    return (
      <div className="font-mono text-xs py-0.5 flex items-baseline gap-1.5" style={{ paddingLeft: depth * 14 }}>
        {label !== undefined && <span className="font-semibold text-[#0A0A0A] dark:text-[#F4F4F0]">{label}:</span>}
        <span className={colorClass}>{JSON.stringify(value)}</span>
      </div>
    );
  }

  const entries = Array.isArray(value)
    ? value.map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>);

  return (
    <div style={{ paddingLeft: depth * 14 }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="font-mono text-xs py-0.5 inline-flex items-center gap-1 text-[#0A0A0A] dark:text-[#F4F4F0] hover:text-[#FF3B1D] cursor-pointer"
      >
        {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        {label !== undefined && <span className="font-semibold">{label}:</span>}
        <span className="opacity-65">
          {Array.isArray(value) ? `[${entries.length}]` : `{${entries.length}}`}
        </span>
      </button>
      {open && (
        <div>
          {entries.map(([k, v]) => (
            <JsonTreeNode key={k} label={k} value={v} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function JsonStudioTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [input, setInput] = useState(SAMPLE_JSON);
  const [mode, setMode] = useState<'format' | 'minify' | 'yaml' | 'tree'>('format');
  const [indent, setIndent] = useState('2');
  const [sortKeys, setSortKeys] = useState(false);

  useEffect(() => {
    const f = consumeDroppedFile();
    if (f) {
      f.text().then((txt) => setInput(txt));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const result = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) return { ok: true, output: '', parsed: undefined };
    const effectiveMode = mode === 'tree' ? 'format' : mode;
    const direct = processJson(trimmed, effectiveMode, { indent: Number(indent), sortKeys });
    if (!direct.ok && !trimmed.startsWith('{') && !trimmed.startsWith('[')) {
      const fromYaml = yamlToJson(trimmed, Number(indent));
      if (fromYaml.ok && fromYaml.parsed !== undefined) {
        return processJson(JSON.stringify(fromYaml.parsed), effectiveMode, { indent: Number(indent), sortKeys });
      }
    }
    return direct;
  }, [input, mode, indent, sortKeys]);

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <SegmentedControl
          value={mode}
          onChange={setMode}
          ariaLabel="JSON output mode"
          options={[
            { value: 'format', label: 'Pretty' },
            { value: 'minify', label: 'Minify' },
            { value: 'yaml', label: 'YAML' },
            { value: 'tree', label: 'Tree' },
          ]}
        />
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <BrutalSelect
              aria-label="Indentation"
              value={indent}
              onChange={(e) => setIndent(e.target.value)}
              options={[
                { value: '2', label: '2 spaces' },
                { value: '4', label: '4 spaces' },
              ]}
            />
            <BrutalCheckbox label="Sort keys A–Z" checked={sortKeys} onChange={setSortKeys} />
          </div>
          <div className="flex items-center gap-2">
            <BrutalButton size="sm" onClick={() => setInput(SAMPLE_JSON)}>Sample</BrutalButton>
            <CopyButton text={result.output} label="Copy Output" />
            <BrutalButton
              size="sm"
              variant="primary"
              disabled={!result.ok || !result.output}
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={() => downloadText(result.output, mode === 'yaml' ? 'data.yaml' : 'data.json')}
            >
              Export
            </BrutalButton>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <BrutalTextarea
            label="Input (JSON or YAML)"
            hint={`${input.length} chars`}
            rows={16}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            error={!result.ok ? result.error : undefined}
          />

          {mode === 'tree' ? (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold">Interactive Tree Preview</span>
              <BrutalCard className="min-h-[380px] max-h-[520px] overflow-auto">
                {result.ok && result.parsed !== undefined ? (
                  <JsonTreeNode value={result.parsed} />
                ) : (
                  <p className="text-xs text-[#DC2626] font-mono">{result.error ?? 'Enter valid JSON'}</p>
                )}
              </BrutalCard>
            </div>
          ) : (
            <BrutalTextarea
              label={`Live Output (${mode.toUpperCase()})`}
              hint={`${result.output.length} chars`}
              rows={16}
              readOnly
              value={result.output}
            />
          )}
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

const SAMPLE_CSV = `id,name,department,salary
101,"Ada Lovelace",Engineering,165000
102,"Dieter Rams",Design,152000
103,"Grace Hopper",Systems,178000`;

export function CsvJsonTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [direction, setDirection] = useState<'csv2json' | 'json2csv'>('csv2json');
  const [delimiter, setDelimiter] = useState(',');
  const [hasHeaders, setHasHeaders] = useState(true);
  const [input, setInput] = useState(SAMPLE_CSV);

  useEffect(() => {
    const f = consumeDroppedFile();
    if (f) {
      f.text().then((txt) => {
        setInput(txt);
        if (f.name.toLowerCase().endsWith('.json')) setDirection('json2csv');
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const parsedCsv = useMemo(
    () => (direction === 'csv2json' ? parseCsv(input, delimiter === '\\t' ? '\t' : delimiter, hasHeaders) : null),
    [direction, input, delimiter, hasHeaders]
  );

  const outputObj = useMemo(() => {
    if (direction === 'csv2json' && parsedCsv) {
      return { ok: true, output: JSON.stringify(parsedCsv.rows, null, 2) };
    }
    return jsonToCsv(input, delimiter === '\\t' ? '\t' : delimiter);
  }, [direction, parsedCsv, input, delimiter]);

  const handleDirectionChange = (next: 'csv2json' | 'json2csv') => {
    if (next === direction) return;
    if (outputObj.ok && outputObj.output) {
      setInput(outputObj.output);
    }
    setDirection(next);
  };

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <SegmentedControl
          value={direction}
          onChange={handleDirectionChange}
          ariaLabel="Conversion direction"
          options={[
            { value: 'csv2json', label: 'CSV → JSON' },
            { value: 'json2csv', label: 'JSON → CSV' },
          ]}
        />
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <BrutalSelect
              aria-label="Delimiter"
              value={delimiter}
              onChange={(e) => setDelimiter(e.target.value)}
              options={[
                { value: ',', label: 'Comma (,)' },
                { value: ';', label: 'Semicolon (;)' },
                { value: '\\t', label: 'Tab (\\t)' },
                { value: '|', label: 'Pipe (|)' },
              ]}
            />
            {direction === 'csv2json' && (
              <BrutalCheckbox label="First row is header" checked={hasHeaders} onChange={setHasHeaders} />
            )}
          </div>
          <div className="flex items-center gap-2">
            <CopyButton text={outputObj.output} label="Copy Output" />
            <BrutalButton
              size="sm"
              variant="primary"
              disabled={!outputObj.ok || !outputObj.output}
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={() =>
                downloadText(outputObj.output, direction === 'csv2json' ? 'converted.json' : 'converted.csv')
              }
            >
              Download
            </BrutalButton>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <BrutalTextarea
            label={direction === 'csv2json' ? 'CSV Input' : 'JSON Array Input'}
            rows={12}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            error={!outputObj.ok ? outputObj.error : undefined}
          />
          <BrutalTextarea
            label={direction === 'csv2json' ? 'JSON Output' : 'CSV Output'}
            rows={12}
            readOnly
            value={outputObj.output}
          />
        </div>

        {direction === 'csv2json' && parsedCsv && parsedCsv.headers.length > 0 && (
          <BrutalCard padded={false} className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] bg-[#EAE8E1] dark:bg-[#1C1C20]">
                  {parsedCsv.headers.map((h, colIdx) => (
                    <th key={`${h}-${colIdx}`} className="px-4 py-2.5 font-mono font-semibold whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34]">
                {parsedCsv.rows.slice(0, 20).map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F5F4F0] dark:hover:bg-[#1C1C20]">
                    {parsedCsv.headers.map((h, colIdx) => (
                      <td key={`${h}-${colIdx}`} className="px-4 py-2 font-mono whitespace-nowrap">
                        {row[h]}
                      </td>
                    ))}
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

const SAMPLE_SQL = `select u.id, u.email, count(o.id) as order_count, sum(o.total) as total_spend from users u left join orders o on o.user_id = u.id where u.active = true and o.created_at >= '2026-01-01' group by u.id, u.email order by total_spend desc limit 25;`;

export function SqlFormatterTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [input, setInput] = useState(SAMPLE_SQL);
  const [uppercase, setUppercase] = useState(true);

  useEffect(() => {
    const f = consumeDroppedFile();
    if (f) {
      f.text().then((txt) => setInput(txt));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const formatted = useMemo(() => formatSql(input, uppercase), [input, uppercase]);

  return (
    <ToolWorkspaceLayout tool={tool}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BrutalCheckbox label="Uppercase SQL keywords" checked={uppercase} onChange={setUppercase} />
          <div className="flex items-center gap-2">
            <BrutalButton size="sm" onClick={() => setInput(SAMPLE_SQL)}>Sample Query</BrutalButton>
            <CopyButton text={formatted} label="Copy SQL" />
            <BrutalButton
              size="sm"
              variant="primary"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={() => downloadText(formatted, 'query.sql')}
            >
              Export .sql
            </BrutalButton>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <BrutalTextarea label="Raw SQL Query" rows={14} value={input} onChange={(e) => setInput(e.target.value)} />
          <BrutalTextarea label="Formatted SQL" rows={14} readOnly value={formatted} />
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

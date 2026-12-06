import React, { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { ToolMeta } from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { ToolWorkspaceLayout } from '../components/ui/ToolWorkspaceLayout';
import { BrutalButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { BrutalSlider, BrutalTextarea } from '../components/ui/BrutalFields';
import { CopyButton } from '../components/ui/CopyButton';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { StatStrip } from '../components/ui/StatStrip';
import { analyzeText, convertCase, TextCaseMode } from '../utils/toolEngines';
import { downloadText } from '../utils/download';

export function WordCounterTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [text, setText] = useState(
    'Minimal aesthetic brutalism removes visual noise so daily tools stay immediate and legible.\n\nEvery action runs locally inside your browser without uploading drafts, credentials, or private files.'
  );

  useEffect(() => {
    const f = consumeDroppedFile();
    if (f) {
      f.text().then((txt) => setText(txt));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const metrics = useMemo(() => analyzeText(text), [text]);

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <>
          <CopyButton text={text} label="Copy Text" />
          <BrutalButton size="sm" onClick={() => setText('')}>Clear</BrutalButton>
        </>
      }
    >
      <div className="space-y-5">
        <StatStrip
          items={[
            { label: 'Words', value: metrics.words, accent: true },
            { label: 'Characters', value: metrics.characters },
            { label: 'No Spaces', value: metrics.charactersNoSpaces },
            { label: 'Sentences', value: metrics.sentences },
            { label: 'Paragraphs', value: metrics.paragraphs },
            { label: 'Read Time', value: `${metrics.readingTimeMin}m` },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8">
            <BrutalTextarea
              label="Document Editor"
              mono={false}
              rows={14}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Start typing or paste text to analyze..."
            />
          </div>
          <div className="lg:col-span-4">
            <BrutalCard className="space-y-3">
              <h2 className="font-display font-bold text-sm">Top Keyword Density</h2>
              {metrics.topKeywords.length === 0 ? (
                <p className="text-xs text-[#52524E] dark:text-[#A1A19A]">Add words to compute density.</p>
              ) : (
                <ul className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34] text-xs font-mono">
                  {metrics.topKeywords.map((kw) => (
                    <li key={kw.word} className="py-2 flex items-center justify-between gap-2">
                      <span className="font-semibold">{kw.word}</span>
                      <span className="text-[#52524E] dark:text-[#A1A19A]">
                        {kw.count}× ({kw.percent}%)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </BrutalCard>
          </div>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

const CASE_BUTTONS: { mode: TextCaseMode; label: string }[] = [
  { mode: 'camel', label: 'camelCase' },
  { mode: 'pascal', label: 'PascalCase' },
  { mode: 'snake', label: 'snake_case' },
  { mode: 'kebab', label: 'kebab-case' },
  { mode: 'constant', label: 'CONSTANT_CASE' },
  { mode: 'title', label: 'Title Case' },
  { mode: 'sentence', label: 'Sentence case' },
  { mode: 'upper', label: 'UPPERCASE' },
  { mode: 'lower', label: 'lowercase' },
];

export function CaseConverterTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [text, setText] = useState('Minimal Brutalist Design System\nfast 120fps animations\nreusable_ui_modules\nfast 120fps animations');

  useEffect(() => {
    const f = consumeDroppedFile();
    if (f) {
      f.text().then((txt) => setText(txt));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const transformLines = (fn: (lines: string[]) => string[]) => {
    const lines = text.split('\n');
    setText(fn(lines).join('\n'));
  };

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <>
          <CopyButton text={text} label="Copy Text" />
          <BrutalButton size="sm" onClick={() => setText('')}>Clear</BrutalButton>
        </>
      }
    >
      <div className="space-y-5">
        <BrutalCard className="space-y-3">
          <span className="text-xs font-semibold block">Case Transforms (line-by-line)</span>
          <div className="flex flex-wrap gap-2">
            {CASE_BUTTONS.map((btn) => (
              <BrutalButton
                key={btn.mode}
                size="sm"
                onClick={() => transformLines((lines) => lines.map((l) => convertCase(l, btn.mode)))}
              >
                {btn.label}
              </BrutalButton>
            ))}
          </div>

          <span className="text-xs font-semibold block pt-2 border-t border-[#0A0A0A]/15 dark:border-[#2E2E34]">
            List & Line Cleaners
          </span>
          <div className="flex flex-wrap gap-2">
            <BrutalButton size="sm" onClick={() => transformLines((l) => Array.from(new Set(l)))}>
              Deduplicate Lines
            </BrutalButton>
            <BrutalButton size="sm" onClick={() => transformLines((l) => [...l].sort((a, b) => a.localeCompare(b)))}>
              Sort A–Z
            </BrutalButton>
            <BrutalButton size="sm" onClick={() => transformLines((l) => l.map((s) => s.trim()).filter(Boolean))}>
              Trim & Remove Empty
            </BrutalButton>
            <BrutalButton size="sm" onClick={() => transformLines((l) => [...l].reverse())}>
              Reverse Order
            </BrutalButton>
          </div>
        </BrutalCard>

        <BrutalTextarea
          label="Editable Text Buffer"
          hint={`${text.split('\n').length} lines`}
          rows={12}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
    </ToolWorkspaceLayout>
  );
}

/** Safe, zero-XSS React Markdown renderer for live preview */
function renderMarkdownSafe(md: string): React.ReactNode[] {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let inCode = false;
  let codeLines: string[] = [];

  const renderInline = (line: string, keyPrefix: string): React.ReactNode[] => {
    const tokens = line.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g);
    return tokens.map((tok, i) => {
      if (tok.startsWith('`') && tok.endsWith('`')) {
        return (
          <code key={`${keyPrefix}-${i}`} className="px-1.5 py-0.5 bg-[#EAE8E1] dark:bg-[#1C1C20] font-mono text-xs">
            {tok.slice(1, -1)}
          </code>
        );
      }
      if (tok.startsWith('**') && tok.endsWith('**')) {
        return <strong key={`${keyPrefix}-${i}`}>{tok.slice(2, -2)}</strong>;
      }
      if (tok.startsWith('*') && tok.endsWith('*')) {
        return <em key={`${keyPrefix}-${i}`}>{tok.slice(1, -1)}</em>;
      }
      const linkMatch = tok.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      if (linkMatch) {
        return (
          <a
            key={`${keyPrefix}-${i}`}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#FF3B1D] underline underline-offset-2"
          >
            {linkMatch[1]}
          </a>
        );
      }
      return <React.Fragment key={`${keyPrefix}-${i}`}>{tok}</React.Fragment>;
    });
  };

  let listBuffer: React.ReactNode[] = [];
  const flushList = (keySuffix: string | number) => {
    if (listBuffer.length > 0) {
      blocks.push(
        <ul key={`ul-${keySuffix}`} className="ml-5 list-disc space-y-1 my-2">
          {listBuffer}
        </ul>
      );
      listBuffer = [];
    }
  };

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      flushList(idx);
      if (inCode) {
        blocks.push(
          <pre
            key={`code-${idx}`}
            className="p-3 bg-[#0A0A0A] text-[#F5F4F0] font-mono text-xs overflow-x-auto my-3"
          >
            {codeLines.join('\n')}
          </pre>
        );
        codeLines = [];
        inCode = false;
      } else {
        inCode = true;
      }
      return;
    }
    if (inCode) {
      codeLines.push(line);
      return;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      listBuffer.push(
        <li key={idx} className="text-sm leading-relaxed">
          {renderInline(line.slice(2), `li-${idx}`)}
        </li>
      );
      return;
    }
    flushList(idx);
    if (line.startsWith('### ')) {
      blocks.push(<h3 key={idx} className="font-display font-bold text-lg mt-4 mb-1.5">{renderInline(line.slice(4), `h3-${idx}`)}</h3>);
    } else if (line.startsWith('## ')) {
      blocks.push(<h2 key={idx} className="font-display font-bold text-xl mt-5 mb-2 border-b border-[#0A0A0A]/15 dark:border-[#2E2E34] pb-1">{renderInline(line.slice(3), `h2-${idx}`)}</h2>);
    } else if (line.startsWith('# ')) {
      blocks.push(<h1 key={idx} className="font-display font-extrabold text-2xl mt-2 mb-3">{renderInline(line.slice(2), `h1-${idx}`)}</h1>);
    } else if (line.startsWith('> ')) {
      blocks.push(
        <blockquote key={idx} className="my-3 p-3 bg-[#EAE8E1] dark:bg-[#1C1C20] border border-[#0A0A0A]/20 text-sm italic">
          {renderInline(line.slice(2), `bq-${idx}`)}
        </blockquote>
      );
    } else if (line.trim() === '---') {
      blocks.push(<hr key={idx} className="my-4 border-[#0A0A0A]/20 dark:border-[#2E2E34]" />);
    } else if (line.trim() !== '') {
      blocks.push(
        <p key={idx} className="text-sm leading-relaxed my-2">
          {renderInline(line, `p-${idx}`)}
        </p>
      );
    }
  });

  flushList('end');
  if (inCode && codeLines.length > 0) {
    blocks.push(
      <pre
        key="code-unclosed"
        className="p-3 bg-[#0A0A0A] text-[#F5F4F0] font-mono text-xs overflow-x-auto my-3"
      >
        {codeLines.join('\n')}
      </pre>
    );
  }

  return blocks;
}

const SAMPLE_MD = `# Release Notes — QuickMate

A crisp **browser-local** workspace built with *minimal brutalist* discipline.

## Highlights
- All 12 categories live on dedicated multi-page routes
- Compositor-only \`transform\` and \`opacity\` animations
- Export **.md** directly from your browser

> Zero uploads. Everything executes locally in RAM.

\`\`\`ts
export const mode = "local-first";
\`\`\`
`;

export function MarkdownPreviewTool({ tool }: { tool: ToolMeta }) {
  const { consumeDroppedFile } = useStudio();
  const [md, setMd] = useState(SAMPLE_MD);

  useEffect(() => {
    const f = consumeDroppedFile();
    if (f) {
      f.text().then((txt) => setMd(txt));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <>
          <CopyButton text={md} label="Copy Markdown" />
          <BrutalButton
            size="sm"
            variant="primary"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={() => downloadText(md, 'document.md', 'text/markdown')}
          >
            Export .md
          </BrutalButton>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <BrutalTextarea
          label="Markdown Source"
          rows={18}
          value={md}
          onChange={(e) => setMd(e.target.value)}
        />
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold">Live Document Preview</span>
          <BrutalCard className="min-h-[420px] max-h-[560px] overflow-auto">
            {renderMarkdownSafe(md)}
          </BrutalCard>
        </div>
      </div>
    </ToolWorkspaceLayout>
  );
}

const EDITORIAL_SENTENCES = [
  'Architectural grids establish predictable rhythm across wide desktop monitors and compact handheld screens.',
  'Browser-local computation eliminates network roundtrips while keeping sensitive documents strictly on your device.',
  'High-contrast ink on warm alabaster surfaces preserves reading comfort across long engineering sessions.',
  'Modular components share keyboard accessibility, predictable focus rings, and tabular numeric alignment.',
  'Compositor-only motion curves ensure interactive panels respond effortlessly up to 120 frames per second.',
  'Clean separation between pure calculation engines and presentation layers simplifies automated verification.',
];

export function LoremGeneratorTool({ tool }: { tool: ToolMeta }) {
  const [format, setFormat] = useState<'paragraphs' | 'bullets' | 'json'>('paragraphs');
  const [count, setCount] = useState(3);

  const output = useMemo(() => {
    if (format === 'paragraphs') {
      return Array.from({ length: count }, (_, i) => {
        const s1 = EDITORIAL_SENTENCES[i % EDITORIAL_SENTENCES.length];
        const s2 = EDITORIAL_SENTENCES[(i + 2) % EDITORIAL_SENTENCES.length];
        const s3 = EDITORIAL_SENTENCES[(i + 4) % EDITORIAL_SENTENCES.length];
        return `${s1} ${s2} ${s3}`;
      }).join('\n\n');
    }
    if (format === 'bullets') {
      return Array.from({ length: count }, (_, i) => `- ${EDITORIAL_SENTENCES[i % EDITORIAL_SENTENCES.length]}`).join(
        '\n'
      );
    }
    const items = Array.from({ length: count }, (_, i) => ({
      id: i + 1,
      title: `Module ${String(i + 1).padStart(2, '0')}`,
      summary: EDITORIAL_SENTENCES[i % EDITORIAL_SENTENCES.length],
      active: i % 2 === 0,
    }));
    return JSON.stringify(items, null, 2);
  }, [format, count]);

  return (
    <ToolWorkspaceLayout
      tool={tool}
      actions={
        <SegmentedControl
          value={format}
          onChange={setFormat}
          ariaLabel="Output format"
          options={[
            { value: 'paragraphs', label: 'Paragraphs' },
            { value: 'bullets', label: 'Bullets' },
            { value: 'json', label: 'Mock JSON' },
          ]}
        />
      }
    >
      <div className="space-y-5">
        <BrutalCard className="flex flex-col sm:flex-row items-stretch sm:items-end gap-4">
          <div className="flex-1">
            <BrutalSlider label="Item Count" value={count} min={1} max={12} onChange={setCount} />
          </div>
          <CopyButton text={output} label="Copy Generated Output" size="md" variant="primary" />
        </BrutalCard>

        <BrutalTextarea label="Live Output" rows={13} readOnly value={output} />
      </div>
    </ToolWorkspaceLayout>
  );
}

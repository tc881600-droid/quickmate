import * as yaml from 'js-yaml';

// ==========================================
// 1. JSON / YAML / CSV / SQL DATA ENGINES
// ==========================================

export function sortObjectKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortObjectKeysDeep);
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return Object.keys(record)
      .sort((a, b) => a.localeCompare(b))
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = sortObjectKeysDeep(record[key]);
        return acc;
      }, {});
  }
  return value;
}

export interface JsonProcessResult {
  ok: boolean;
  output: string;
  parsed?: unknown;
  error?: string;
}

export function processJson(
  input: string,
  mode: 'format' | 'minify' | 'yaml',
  options?: { indent?: number; sortKeys?: boolean }
): JsonProcessResult {
  try {
    const raw = JSON.parse(input);
    const data = options?.sortKeys ? sortObjectKeysDeep(raw) : raw;
    if (mode === 'minify') {
      return { ok: true, output: JSON.stringify(data), parsed: data };
    }
    if (mode === 'yaml') {
      return { ok: true, output: yaml.dump(data, { indent: options?.indent ?? 2, lineWidth: -1 }), parsed: data };
    }
    return { ok: true, output: JSON.stringify(data, null, options?.indent ?? 2), parsed: data };
  } catch (err) {
    return {
      ok: false,
      output: '',
      error: err instanceof Error ? err.message : 'Invalid JSON input',
    };
  }
}

export function yamlToJson(input: string, indent = 2): JsonProcessResult {
  try {
    const parsed = yaml.load(input);
    return { ok: true, output: JSON.stringify(parsed, null, indent), parsed };
  } catch (err) {
    return {
      ok: false,
      output: '',
      error: err instanceof Error ? err.message : 'Invalid YAML input',
    };
  }
}

export function parseCsv(csvText: string, delimiter = ',', hasHeaders = true): {
  headers: string[];
  rows: Record<string, string>[];
  matrix: string[][];
} {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  const clean = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentCell += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (char === '\n') {
      currentRow.push(currentCell);
      if (currentRow.some((c) => c.trim() !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  currentRow.push(currentCell);
  if (currentRow.some((c) => c.trim() !== '')) {
    rows.push(currentRow);
  }

  if (rows.length === 0) {
    return { headers: [], rows: [], matrix: [] };
  }

  const maxCols = Math.max(...rows.map((r) => r.length));
  const headers = hasHeaders
    ? rows[0].map((h, idx) => h.trim() || `column_${idx + 1}`)
    : Array.from({ length: maxCols }, (_, idx) => `column_${idx + 1}`);

  const dataRows = hasHeaders ? rows.slice(1) : rows;
  const objects = dataRows.map((row) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = row[idx] ?? '';
    });
    return obj;
  });

  return { headers, rows: objects, matrix: dataRows };
}

export function jsonToCsv(jsonInput: string, delimiter = ','): { ok: boolean; output: string; error?: string } {
  try {
    const parsed = JSON.parse(jsonInput);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    if (list.length === 0) return { ok: true, output: '' };

    const headers = Array.from(
      list.reduce<Set<string>>((set, item) => {
        if (item && typeof item === 'object') {
          Object.keys(item as Record<string, unknown>).forEach((k) => set.add(k));
        }
        return set;
      }, new Set<string>())
    );

    const escapeCell = (val: unknown) => {
      const str = val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
      if (str.includes(delimiter) || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const lines = [
      headers.map(escapeCell).join(delimiter),
      ...list.map((item) => {
        const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return headers.map((h) => escapeCell(rec[h])).join(delimiter);
      }),
    ];

    return { ok: true, output: lines.join('\n') };
  } catch (err) {
    return { ok: false, output: '', error: err instanceof Error ? err.message : 'Invalid JSON array' };
  }
}

export function formatSql(sql: string, uppercaseKeywords = true): string {
  const normalized = sql.replace(/\s+/g, ' ').trim();
  if (!normalized) return '';

  const majorClauses = [
    'SELECT',
    'FROM',
    'WHERE',
    'INNER JOIN',
    'LEFT JOIN',
    'RIGHT JOIN',
    'FULL JOIN',
    'CROSS JOIN',
    'JOIN',
    'GROUP BY',
    'ORDER BY',
    'HAVING',
    'LIMIT',
    'OFFSET',
    'UNION ALL',
    'UNION',
    'INSERT INTO',
    'VALUES',
    'UPDATE',
    'SET',
    'DELETE FROM',
    'RETURNING',
  ];

  const keywords = [
    'AS', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'ON', 'DISTINCT', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'ASC', 'DESC', 'BETWEEN', 'LIKE', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX',
  ];

  let out = normalized;

  if (uppercaseKeywords) {
    for (const kw of [...majorClauses, ...keywords]) {
      const re = new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'gi');
      out = out.replace(re, kw);
    }
  }

  for (const clause of majorClauses) {
    const re = new RegExp(`\\s+\\b(${clause.replace(/\s+/g, '\\s+')})\\b`, 'gi');
    out = out.replace(re, '\n$1');
  }

  out = out.replace(/,\s*/g, ',\n  ');
  out = out.replace(/\n(SELECT|SET)\s+/gi, (_, kw) => `\n${kw}\n  `);
  out = out.replace(/^(SELECT|SET)\s+/i, (_, kw) => `${kw}\n  `);
  out = out.replace(/\s+\b(AND|OR)\b\s+/gi, '\n  $1 ');

  return out.trim();
}

// ==========================================
// 2. DEVELOPER ENGINES (JWT, REGEX, DIFF, CODECS, CRON, CHMOD)
// ==========================================

export interface DecodedJwt {
  valid: boolean;
  header?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  signature?: string;
  isExpired?: boolean;
  expiresAt?: string;
  issuedAt?: string;
  error?: string;
}

function base64UrlDecodeToString(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function decodeJwt(token: string, nowMs = Date.now()): DecodedJwt {
  const trimmed = token.trim();
  if (!trimmed) return { valid: false, error: 'Paste a JWT token to decode.' };
  const parts = trimmed.split('.');
  if (parts.length !== 3) {
    return { valid: false, error: `Expected 3 dot-separated segments, found ${parts.length}.` };
  }
  try {
    const header = JSON.parse(base64UrlDecodeToString(parts[0])) as Record<string, unknown>;
    const payload = JSON.parse(base64UrlDecodeToString(parts[1])) as Record<string, unknown>;
    const exp = typeof payload.exp === 'number' && Number.isFinite(payload.exp) ? payload.exp * 1000 : undefined;
    const iat = typeof payload.iat === 'number' && Number.isFinite(payload.iat) ? payload.iat * 1000 : undefined;
    const expDate = exp !== undefined ? new Date(exp) : undefined;
    const iatDate = iat !== undefined ? new Date(iat) : undefined;
    const validExp = expDate && !Number.isNaN(expDate.getTime());
    const validIat = iatDate && !Number.isNaN(iatDate.getTime());

    return {
      valid: true,
      header,
      payload,
      signature: parts[2],
      isExpired: validExp ? exp! < nowMs : undefined,
      expiresAt: validExp ? expDate.toISOString() : undefined,
      issuedAt: validIat ? iatDate.toISOString() : undefined,
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Unable to parse Base64URL JWT segments.',
    };
  }
}

export interface RegexMatchItem {
  index: number;
  end: number;
  match: string;
  groups: string[];
}

export function runRegex(pattern: string, flags: string, text: string): {
  valid: boolean;
  matches: RegexMatchItem[];
  error?: string;
} {
  if (!pattern) return { valid: true, matches: [] };
  try {
    const safeFlags = flags.includes('g') ? flags : `${flags}g`;
    const re = new RegExp(pattern, safeFlags);
    const matches: RegexMatchItem[] = [];
    let guard = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null && guard < 1000) {
      guard++;
      matches.push({
        index: m.index,
        end: m.index + m[0].length,
        match: m[0],
        groups: m.slice(1).map((g) => g ?? ''),
      });
      if (m[0].length === 0) {
        re.lastIndex++;
      }
      if (!flags.includes('g')) break;
    }
    return { valid: true, matches };
  } catch (err) {
    return {
      valid: false,
      matches: [],
      error: err instanceof Error ? err.message : 'Invalid regular expression',
    };
  }
}

export interface DiffLine {
  type: 'equal' | 'add' | 'remove';
  value: string;
  oldLine?: number;
  newLine?: number;
}

export function computeLineDiff(leftText: string, rightText: string): DiffLine[] {
  const a = leftText.split('\n');
  const b = rightText.split('\n');
  const n = a.length;
  const m = b.length;

  // Guard against excessive O(n*m) memory allocation on very large files
  if (n * m > 400_000) {
    const fallback: DiffLine[] = [];
    const maxLen = Math.max(n, m);
    let oldLine = 1;
    let newLine = 1;
    for (let k = 0; k < maxLen; k++) {
      if (k < n && k < m && a[k] === b[k]) {
        fallback.push({ type: 'equal', value: a[k], oldLine: oldLine++, newLine: newLine++ });
      } else {
        if (k < n) fallback.push({ type: 'remove', value: a[k], oldLine: oldLine++ });
        if (k < m) fallback.push({ type: 'add', value: b[k], newLine: newLine++ });
      }
    }
    return fallback;
  }

  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let oldNum = 1;
  let newNum = 1;

  while (i < n && j < m) {
    if (a[i] === b[j]) {
      result.push({ type: 'equal', value: a[i], oldLine: oldNum++, newLine: newNum++ });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'remove', value: a[i], oldLine: oldNum++ });
      i++;
    } else {
      result.push({ type: 'add', value: b[j], newLine: newNum++ });
      j++;
    }
  }
  while (i < n) {
    result.push({ type: 'remove', value: a[i++], oldLine: oldNum++ });
  }
  while (j < m) {
    result.push({ type: 'add', value: b[j++], newLine: newNum++ });
  }

  return result;
}

export function buildUnifiedPatch(diff: DiffLine[], fileA = 'original.txt', fileB = 'modified.txt'): string {
  const header = `--- ${fileA}\n+++ ${fileB}\n@@ -1,${diff.filter((d) => d.type !== 'add').length} +1,${diff.filter((d) => d.type !== 'remove').length} @@\n`;
  const body = diff
    .map((line) => {
      if (line.type === 'add') return `+${line.value}`;
      if (line.type === 'remove') return `-${line.value}`;
      return ` ${line.value}`;
    })
    .join('\n');
  return header + body;
}

export function encodeBase64Utf8(str: string, urlSafe = false): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  const encoded = btoa(binary);
  return urlSafe ? encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : encoded;
}

export function decodeBase64Utf8(input: string): string {
  const normalized = input.trim().replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export interface ChmodState {
  owner: { r: boolean; w: boolean; x: boolean };
  group: { r: boolean; w: boolean; x: boolean };
  public: { r: boolean; w: boolean; x: boolean };
}

export function chmodToStrings(state: ChmodState): { octal: string; symbolic: string } {
  const calc = (g: { r: boolean; w: boolean; x: boolean }) =>
    (g.r ? 4 : 0) + (g.w ? 2 : 0) + (g.x ? 1 : 0);
  const sym = (g: { r: boolean; w: boolean; x: boolean }) =>
    `${g.r ? 'r' : '-'}${g.w ? 'w' : '-'}${g.x ? 'x' : '-'}`;

  return {
    octal: `${calc(state.owner)}${calc(state.group)}${calc(state.public)}`,
    symbolic: `-${sym(state.owner)}${sym(state.group)}${sym(state.public)}`,
  };
}

export function octalToChmod(octal: string): ChmodState | null {
  const clean = octal.trim();
  if (!/^[0-7]{3}$/.test(clean)) return null;
  const parseDigit = (d: number) => ({
    r: Boolean(d & 4),
    w: Boolean(d & 2),
    x: Boolean(d & 1),
  });
  return {
    owner: parseDigit(Number(clean[0])),
    group: parseDigit(Number(clean[1])),
    public: parseDigit(Number(clean[2])),
  };
}

export interface CronAnalysis {
  valid: boolean;
  summary: string;
  nextRuns: Date[];
  error?: string;
}

function matchCronPart(part: string, value: number, min: number, max: number): boolean {
  if (part === '*') return true;
  return part.split(',').some((segment) => {
    const [rangePart, stepPart] = segment.split('/');
    const step = stepPart ? parseInt(stepPart, 10) : 1;
    if (Number.isNaN(step) || step <= 0) return false;

    if (rangePart === '*') {
      return (value - min) % step === 0;
    }
    if (rangePart.includes('-')) {
      const [s, e] = rangePart.split('-').map((x) => parseInt(x, 10));
      if (Number.isNaN(s) || Number.isNaN(e) || s < min || e > max) return false;
      return value >= s && value <= e && (value - s) % step === 0;
    }
    const single = parseInt(rangePart, 10);
    if (Number.isNaN(single)) return false;
    return value === single;
  });
}

function isValidCronField(part: string, min: number, max: number): boolean {
  const partPattern = /^(\*|\d+(-\d+)?)(,\d+(-\d+)?)*(\/\d+)?$|^\*\/\d+$/;
  if (!partPattern.test(part)) return false;
  return part.split(',').every((segment) => {
    const [rangePart, stepPart] = segment.split('/');
    if (stepPart !== undefined) {
      const step = parseInt(stepPart, 10);
      if (Number.isNaN(step) || step <= 0) return false;
    }
    if (rangePart === '*') return true;
    if (rangePart.includes('-')) {
      const [s, e] = rangePart.split('-').map((x) => parseInt(x, 10));
      return !Number.isNaN(s) && !Number.isNaN(e) && s >= min && e <= max && s <= e;
    }
    const single = parseInt(rangePart, 10);
    return !Number.isNaN(single) && single >= min && single <= max;
  });
}

export function analyzeCron(expression: string, fromDate = new Date()): CronAnalysis {
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) {
    return {
      valid: false,
      summary: '',
      nextRuns: [],
      error: 'Standard cron expressions require exactly 5 fields: minute hour day month weekday.',
    };
  }

  const [minPart, hourPart, domPart, monPart, dowPart] = parts;
  const fieldBounds: [string, number, number, string][] = [
    [minPart, 0, 59, 'Minute (0-59)'],
    [hourPart, 0, 23, 'Hour (0-23)'],
    [domPart, 1, 31, 'Day (1-31)'],
    [monPart, 1, 12, 'Month (1-12)'],
    [dowPart, 0, 6, 'Weekday (0-6)'],
  ];
  for (const [val, min, max, label] of fieldBounds) {
    if (!isValidCronField(val, min, max)) {
      return {
        valid: false,
        summary: '',
        nextRuns: [],
        error: `Invalid cron syntax or out-of-range value in ${label}.`,
      };
    }
  }

  const summaryBits: string[] = [];
  if (minPart === '*' && hourPart === '*') {
    summaryBits.push('Every minute');
  } else if (minPart.startsWith('*/')) {
    summaryBits.push(`Every ${minPart.slice(2)} minutes`);
  } else if (hourPart === '*') {
    summaryBits.push(`At minute ${minPart} of every hour`);
  } else {
    summaryBits.push(`At ${hourPart.padStart(2, '0')}:${minPart.padStart(2, '0')}`);
  }

  if (domPart !== '*') summaryBits.push(`on day ${domPart} of the month`);
  if (monPart !== '*') summaryBits.push(`in month ${monPart}`);
  if (dowPart !== '*') summaryBits.push(`on weekday ${dowPart}`);

  const nextRuns: Date[] = [];
  const cursor = new Date(fromDate.getTime());
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);

  const maxIterations = 60 * 24 * 60; // up to 60 days ahead
  for (let i = 0; i < maxIterations && nextRuns.length < 5; i++) {
    const m = cursor.getMinutes();
    const h = cursor.getHours();
    const dom = cursor.getDate();
    const mon = cursor.getMonth() + 1;
    const dow = cursor.getDay();

    if (
      matchCronPart(minPart, m, 0, 59) &&
      matchCronPart(hourPart, h, 0, 23) &&
      matchCronPart(domPart, dom, 1, 31) &&
      matchCronPart(monPart, mon, 1, 12) &&
      matchCronPart(dowPart, dow, 0, 6)
    ) {
      nextRuns.push(new Date(cursor.getTime()));
    }
    cursor.setMinutes(cursor.getMinutes() + 1);
  }

  return {
    valid: true,
    summary: summaryBits.join(' '),
    nextRuns,
  };
}

// ==========================================
// 3. TEXT ENGINES (COUNTER, CASES, MARKDOWN, THREADS)
// ==========================================

export interface TextMetrics {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  readingTimeMin: number;
  speakingTimeMin: number;
  topKeywords: { word: string; count: number; percent: number }[];
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'your', 'have', 'are', 'was', 'were', 'will', 'into', 'about', 'they', 'their', 'not', 'but', 'you', 'all', 'can', 'has', 'our', 'more', 'one', 'out',
]);

export function analyzeText(text: string): TextMetrics {
  const trimmed = text.trim();
  const wordsArr = trimmed ? trimmed.split(/\s+/) : [];
  const words = wordsArr.length;
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length : 0;

  const freq = new Map<string, number>();
  for (const rawWord of wordsArr) {
    const w = rawWord.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (w.length >= 3 && !STOP_WORDS.has(w)) {
      freq.set(w, (freq.get(w) ?? 0) + 1);
    }
  }

  const topKeywords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word, count]) => ({
      word,
      count,
      percent: words > 0 ? Math.round((count / words) * 1000) / 10 : 0,
    }));

  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    readingTimeMin: words > 0 ? Math.max(0.1, Math.round((words / 225) * 10) / 10) : 0,
    speakingTimeMin: words > 0 ? Math.max(0.1, Math.round((words / 140) * 10) / 10) : 0,
    topKeywords,
  };
}

export type TextCaseMode =
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'kebab'
  | 'constant'
  | 'title'
  | 'sentence'
  | 'upper'
  | 'lower';

function splitWordsForCase(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_\-\s]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function convertCase(input: string, mode: TextCaseMode): string {
  if (!input.trim()) return '';
  if (mode === 'upper') return input.toUpperCase();
  if (mode === 'lower') return input.toLowerCase();
  if (mode === 'sentence') {
    return input
      .toLowerCase()
      .replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
  }

  const words = splitWordsForCase(input);
  switch (mode) {
    case 'camel':
      return words
        .map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
        .join('');
    case 'pascal':
      return words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
    case 'snake':
      return words.map((w) => w.toLowerCase()).join('_');
    case 'kebab':
      return words.map((w) => w.toLowerCase()).join('-');
    case 'constant':
      return words.map((w) => w.toUpperCase()).join('_');
    case 'title':
      return words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    default:
      return input;
  }
}

export function splitIntoThread(text: string, maxChars = 280, includeCounter = true): string[] {
  const clean = text.trim();
  if (!clean) return [];

  const counterReserve = includeCounter ? 8 : 0;
  const limit = Math.max(40, maxChars - counterReserve);
  const paragraphs = clean.split(/\n\n+/);
  const chunks: string[] = [];
  let current = '';

  const flush = () => {
    if (current.trim()) {
      chunks.push(current.trim());
      current = '';
    }
  };

  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length <= limit) {
        current = candidate;
      } else {
        flush();
        if (word.length > limit) {
          for (let idx = 0; idx < word.length; idx += limit) {
            chunks.push(word.slice(idx, idx + limit));
          }
        } else {
          current = word;
        }
      }
    }
    flush();
  }

  if (!includeCounter || chunks.length <= 1) return chunks;
  return chunks.map((c, idx) => `${c} (${idx + 1}/${chunks.length})`);
}

// ==========================================
// 4. DESIGN ENGINES (WCAG CONTRAST, COLOR, TYPE SCALE)
// ==========================================

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.trim().replace(/^#/, '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

export function normalizeHex(hex: string, fallback = '#000000'): string {
  const rgbVal = hexToRgb(hex);
  return rgbVal ? rgbToHex(rgbVal.r, rgbVal.g, rgbVal.b) : fallback;
}

/** Sanitizes text for pdf-lib StandardFonts (WinAnsi encoding) so emojis/unsupported Unicode never crash PDF export */
export function toWinAnsiSafe(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, '--')
    .replace(/\u2013/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u00D7/g, 'x')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
        break;
      case gn:
        h = ((bn - rn) / d + 2) / 6;
        break;
      case bn:
        h = ((rn - gn) / d + 4) / 6;
        break;
    }
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function relativeLuminance(r: number, g: number, b: number): number {
  const transform = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * transform(r) + 0.7152 * transform(g) + 0.0722 * transform(b);
}

export function computeWcagContrast(fgHex: string, bgHex: string): {
  ratio: number;
  aaNormal: boolean;
  aaLarge: boolean;
  aaaNormal: boolean;
  aaaLarge: boolean;
} {
  const fg = hexToRgb(fgHex) ?? { r: 0, g: 0, b: 0 };
  const bg = hexToRgb(bgHex) ?? { r: 255, g: 255, b: 255 };
  const l1 = relativeLuminance(fg.r, fg.g, fg.b);
  const l2 = relativeLuminance(bg.r, bg.g, bg.b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  const ratio = Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;

  return {
    ratio,
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3.0,
    aaaNormal: ratio >= 7.0,
    aaaLarge: ratio >= 4.5,
  };
}

// ==========================================
// 5. UTILITIES, BUSINESS & SECURITY MATH
// ==========================================

export type UnitCategory = 'length' | 'weight' | 'temperature' | 'data' | 'speed' | 'time';

export const UNIT_FACTORS: Record<Exclude<UnitCategory, 'temperature'>, Record<string, { label: string; toBase: number }>> = {
  length: {
    mm: { label: 'Millimeters (mm)', toBase: 0.001 },
    cm: { label: 'Centimeters (cm)', toBase: 0.01 },
    m: { label: 'Meters (m)', toBase: 1 },
    km: { label: 'Kilometers (km)', toBase: 1000 },
    in: { label: 'Inches (in)', toBase: 0.0254 },
    ft: { label: 'Feet (ft)', toBase: 0.3048 },
    mi: { label: 'Miles (mi)', toBase: 1609.344 },
  },
  weight: {
    mg: { label: 'Milligrams (mg)', toBase: 0.000001 },
    g: { label: 'Grams (g)', toBase: 0.001 },
    kg: { label: 'Kilograms (kg)', toBase: 1 },
    oz: { label: 'Ounces (oz)', toBase: 0.028349523125 },
    lb: { label: 'Pounds (lb)', toBase: 0.45359237 },
  },
  data: {
    B: { label: 'Bytes (B)', toBase: 1 },
    KB: { label: 'Kilobytes (KB)', toBase: 1024 },
    MB: { label: 'Megabytes (MB)', toBase: 1024 ** 2 },
    GB: { label: 'Gigabytes (GB)', toBase: 1024 ** 3 },
    TB: { label: 'Terabytes (TB)', toBase: 1024 ** 4 },
  },
  speed: {
    'm/s': { label: 'Meters/sec (m/s)', toBase: 1 },
    'km/h': { label: 'Km/hour (km/h)', toBase: 1 / 3.6 },
    mph: { label: 'Miles/hour (mph)', toBase: 0.44704 },
    knots: { label: 'Knots (kn)', toBase: 0.514444 },
  },
  time: {
    ms: { label: 'Milliseconds (ms)', toBase: 0.001 },
    s: { label: 'Seconds (s)', toBase: 1 },
    min: { label: 'Minutes (min)', toBase: 60 },
    hr: { label: 'Hours (hr)', toBase: 3600 },
    day: { label: 'Days (d)', toBase: 86400 },
  },
};

export function convertUnit(value: number, fromUnit: string, toUnit: string, category: UnitCategory): number {
  if (category === 'temperature') {
    let celsius = value;
    if (fromUnit === 'F') celsius = ((value - 32) * 5) / 9;
    else if (fromUnit === 'K') celsius = value - 273.15;

    if (toUnit === 'F') return (celsius * 9) / 5 + 32;
    if (toUnit === 'K') return celsius + 273.15;
    return celsius;
  }

  const table = UNIT_FACTORS[category];
  const from = table[fromUnit];
  const to = table[toUnit];
  if (!from || !to) return NaN;
  const baseVal = value * from.toBase;
  return baseVal / to.toBase;
}

export interface AmortizationRow {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

export function calculateLoan(principal: number, annualRatePercent: number, months: number): {
  monthlyPayment: number;
  totalPayment: number;
  totalInterest: number;
  schedule: AmortizationRow[];
} {
  if (!Number.isFinite(principal) || !Number.isFinite(annualRatePercent) || !Number.isFinite(months) || principal <= 0 || months <= 0) {
    return { monthlyPayment: 0, totalPayment: 0, totalInterest: 0, schedule: [] };
  }
  const safeRate = Math.max(0, annualRatePercent);
  const safeMonths = Math.max(1, Math.min(600, Math.round(months)));
  const monthlyRate = safeRate / 100 / 12;
  const growthFactor = Math.pow(1 + monthlyRate, safeMonths);
  const monthlyPayment =
    monthlyRate === 0
      ? principal / safeMonths
      : !Number.isFinite(growthFactor)
      ? principal * monthlyRate
      : (principal * (monthlyRate * growthFactor)) / (growthFactor - 1);

  let balance = principal;
  const schedule: AmortizationRow[] = [];

  for (let month = 1; month <= safeMonths; month++) {
    const interest = balance * monthlyRate;
    const principalPaid = Math.min(balance, Math.max(0, monthlyPayment - interest));
    balance = Math.max(0, balance - principalPaid);
    schedule.push({
      month,
      payment: monthlyPayment,
      principal: principalPaid,
      interest,
      balance,
    });
  }

  const totalPayment = monthlyPayment * safeMonths;
  return {
    monthlyPayment,
    totalPayment,
    totalInterest: totalPayment - principal,
    schedule,
  };
}

export function calculateBusinessMetrics(input: {
  cost: number;
  revenue: number;
  fixedCosts: number;
  adSpend: number;
}): {
  profit: number;
  marginPercent: number;
  markupPercent: number;
  breakEvenUnits: number | null;
  roas: number | null;
} {
  const profit = input.revenue - input.cost;
  const marginPercent = input.revenue > 0 ? (profit / input.revenue) * 100 : 0;
  const markupPercent = input.cost > 0 ? (profit / input.cost) * 100 : 0;
  const breakEvenUnits = profit > 0 ? Math.ceil(input.fixedCosts / profit) : null;
  const roas = input.adSpend > 0 ? input.revenue / input.adSpend : null;

  return { profit, marginPercent, markupPercent, breakEvenUnits, roas };
}

export function detectMagicSignature(bytes: Uint8Array): { mime: string; label: string } {
  const hex = Array.from(bytes.slice(0, 12))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');

  if (hex.startsWith('89 50 4E 47 0D 0A 1A 0A')) return { mime: 'image/png', label: 'PNG Image' };
  if (hex.startsWith('FF D8 FF')) return { mime: 'image/jpeg', label: 'JPEG Image' };
  if (hex.startsWith('47 49 46 38')) return { mime: 'image/gif', label: 'GIF Image' };
  if (hex.startsWith('25 50 44 46')) return { mime: 'application/pdf', label: 'PDF Document' };
  if (hex.startsWith('50 4B 03 04') || hex.startsWith('50 4B 05 06')) {
    return { mime: 'application/zip', label: 'ZIP / Office Archive' };
  }
  if (hex.startsWith('52 49 46 46') && bytes.length >= 12) {
    const sub = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (sub === 'WEBP') return { mime: 'image/webp', label: 'WebP Image' };
    if (sub === 'WAVE') return { mime: 'audio/wav', label: 'WAV Audio' };
  }
  if (hex.startsWith('49 44 33') || hex.startsWith('FF FB')) return { mime: 'audio/mpeg', label: 'MP3 Audio' };
  if (hex.startsWith('1F 8B')) return { mime: 'application/gzip', label: 'GZIP Archive' };

  return { mime: 'application/octet-stream', label: 'Plain Text / Unknown Binary' };
}

export function calculatePasswordEntropy(length: number, charsetSize: number): {
  bits: number;
  strength: 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
} {
  if (length <= 0 || charsetSize <= 1) return { bits: 0, strength: 'Weak' };
  const bits = Math.round(length * Math.log2(charsetSize) * 10) / 10;
  let strength: 'Weak' | 'Fair' | 'Strong' | 'Very Strong' = 'Weak';
  if (bits >= 90) strength = 'Very Strong';
  else if (bits >= 65) strength = 'Strong';
  else if (bits >= 45) strength = 'Fair';
  return { bits, strength };
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, i);
  return `${val < 10 && i > 0 ? val.toFixed(2) : val.toFixed(1)} ${units[i]}`;
}

export function rgbToCmyk(r: number, g: number, b: number): { c: number; m: number; y: number; k: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
  const c = (1 - rn - k) / (1 - k);
  const m = (1 - gn - k) / (1 - k);
  const y = (1 - bn - k) / (1 - k);
  return {
    c: Math.round(c * 100),
    m: Math.round(m * 100),
    y: Math.round(y * 100),
    k: Math.round(k * 100),
  };
}

export function calculatePercentages(input: {
  percentOfX: number;
  percentOfY: number;
  changeFrom: number;
  changeTo: number;
  originalPrice: number;
  discountPercent: number;
  taxPercent: number;
}): {
  percentOfResult: number;
  percentChange: number | null;
  savingsAmount: number;
  discountedPrice: number;
  finalWithTax: number;
} {
  const percentOfResult = (input.percentOfX / 100) * input.percentOfY;
  const percentChange =
    input.changeFrom !== 0 ? ((input.changeTo - input.changeFrom) / Math.abs(input.changeFrom)) * 100 : null;
  const rawSavings = Math.max(0, input.originalPrice) * (Math.max(0, input.discountPercent) / 100);
  const savingsAmount = Math.min(Math.max(0, input.originalPrice), rawSavings);
  const discountedPrice = Math.max(0, input.originalPrice - savingsAmount);
  const finalWithTax = discountedPrice * (1 + Math.max(0, input.taxPercent) / 100);

  return {
    percentOfResult,
    percentChange,
    savingsAmount,
    discountedPrice,
    finalWithTax,
  };
}

export function calculateDateSpan(startIso: string, endIso: string): {
  valid: boolean;
  totalDays: number;
  weeks: number;
  remainingDays: number;
  years: number;
  months: number;
  days: number;
} {
  const a = new Date(`${startIso}T00:00:00Z`);
  const b = new Date(`${endIso}T00:00:00Z`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) {
    return { valid: false, totalDays: 0, weeks: 0, remainingDays: 0, years: 0, months: 0, days: 0 };
  }
  const [start, end] = a.getTime() <= b.getTime() ? [a, b] : [b, a];
  const totalDays = Math.round((end.getTime() - start.getTime()) / 86400000);
  const weeks = Math.floor(totalDays / 7);
  const remainingDays = totalDays % 7;

  let years = end.getUTCFullYear() - start.getUTCFullYear();
  let months = end.getUTCMonth() - start.getUTCMonth();
  let days = end.getUTCDate() - start.getUTCDate();

  if (days < 0) {
    months -= 1;
    const prevMonthEnd = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 0));
    days += prevMonthEnd.getUTCDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return { valid: true, totalDays, weeks, remainingDays, years, months, days };
}

// ==========================================
// 7. AUTO-CROP DOCUMENT BOUNDS & BACKGROUND REMOVAL ENGINES
// ==========================================

export interface DocumentBounds {
  x: number;
  y: number;
  w: number;
  h: number;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  detected: boolean;
}

/**
 * Estimates frame border background color and computes a tight bounding box
 * around high-contrast foreground paper/document regions for auto-crop.
 */
export function detectDocumentBounds(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  threshold = 36
): DocumentBounds {
  if (width < 4 || height < 4 || rgba.length < width * height * 4) {
    return { x: 0, y: 0, w: width, h: height, xPct: 0, yPct: 0, wPct: 100, hPct: 100, detected: false };
  }

  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  let borderSamples = 0;
  const samplePixel = (px: number, py: number) => {
    const i = (py * width + px) * 4;
    bgR += rgba[i];
    bgG += rgba[i + 1];
    bgB += rgba[i + 2];
    borderSamples++;
  };

  const stepX = Math.max(1, Math.floor(width / 24));
  const stepY = Math.max(1, Math.floor(height / 24));
  for (let x = 0; x < width; x += stepX) {
    samplePixel(x, 0);
    samplePixel(x, height - 1);
  }
  for (let y = 0; y < height; y += stepY) {
    samplePixel(0, y);
    samplePixel(width - 1, y);
  }

  bgR /= Math.max(1, borderSamples);
  bgG /= Math.max(1, borderSamples);
  bgB /= Math.max(1, borderSamples);

  const rowCounts = new Uint32Array(height);
  const colCounts = new Uint32Array(width);
  const threshSq = threshold * threshold;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const dr = rgba[i] - bgR;
      const dg = rgba[i + 1] - bgG;
      const db = rgba[i + 2] - bgB;
      if (dr * dr + dg * dg + db * db > threshSq) {
        rowCounts[y]++;
        colCounts[x]++;
      }
    }
  }

  const minRowPixels = Math.max(2, Math.floor(width * 0.04));
  const minColPixels = Math.max(2, Math.floor(height * 0.04));

  let minY = 0;
  while (minY < height && rowCounts[minY] < minRowPixels) minY++;
  let maxY = height - 1;
  while (maxY > minY && rowCounts[maxY] < minRowPixels) maxY--;

  let minX = 0;
  while (minX < width && colCounts[minX] < minColPixels) minX++;
  let maxX = width - 1;
  while (maxX > minX && colCounts[maxX] < minColPixels) maxX--;

  const rawW = maxX - minX + 1;
  const rawH = maxY - minY + 1;
  const areaRatio = (rawW * rawH) / (width * height);

  if (minX >= maxX || minY >= maxY || areaRatio < 0.05 || areaRatio > 0.98) {
    return { x: 0, y: 0, w: width, h: height, xPct: 0, yPct: 0, wPct: 100, hPct: 100, detected: false };
  }

  const padX = Math.round(width * 0.015);
  const padY = Math.round(height * 0.015);
  const x = Math.max(0, minX - padX);
  const y = Math.max(0, minY - padY);
  const x2 = Math.min(width, maxX + 1 + padX);
  const y2 = Math.min(height, maxY + 1 + padY);
  const w = Math.max(1, x2 - x);
  const h = Math.max(1, y2 - y);

  return {
    x,
    y,
    w,
    h,
    xPct: Math.round((x / width) * 100),
    yPct: Math.round((y / height) * 100),
    wPct: Math.max(10, Math.round((w / width) * 100)),
    hPct: Math.max(10, Math.round((h / height) * 100)),
    detected: true,
  };
}

export function removeBackgroundRgba(
  rgba: Uint8ClampedArray | Uint8Array,
  target: { r: number; g: number; b: number },
  tolerance: number,
  feather = 14
): { output: Uint8ClampedArray; clearedPixels: number } {
  const out = new Uint8ClampedArray(rgba.length);
  out.set(rgba);
  let clearedPixels = 0;
  const hardLimit = Math.max(0, tolerance);
  const softLimit = hardLimit + Math.max(1, feather);

  for (let i = 0; i < out.length; i += 4) {
    const dr = out[i] - target.r;
    const dg = out[i + 1] - target.g;
    const db = out[i + 2] - target.b;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist <= hardLimit) {
      out[i + 3] = 0;
      clearedPixels++;
    } else if (dist < softLimit) {
      const factor = (dist - hardLimit) / (softLimit - hardLimit);
      out[i + 3] = Math.round(out[i + 3] * factor);
    }
  }
  return { output: out, clearedPixels };
}



import test from 'node:test';
import assert from 'node:assert/strict';
import {
  processJson,
  yamlToJson,
  parseCsv,
  jsonToCsv,
  formatSql,
  decodeJwt,
  runRegex,
  computeLineDiff,
  buildUnifiedPatch,
  encodeBase64Utf8,
  decodeBase64Utf8,
  chmodToStrings,
  octalToChmod,
  analyzeCron,
  analyzeText,
  convertCase,
  splitIntoThread,
  computeWcagContrast,
  convertUnit,
  calculateLoan,
  calculateBusinessMetrics,
  detectMagicSignature,
  calculatePasswordEntropy,
} from './toolEngines';

test('JSON Studio formats, minifies, sorts keys, and converts to/from YAML', () => {
  const input = '{"z":1,"a":[3,2]}';
  const formatted = processJson(input, 'format', { indent: 2, sortKeys: true });
  assert.equal(formatted.ok, true);
  assert.ok(formatted.output.indexOf('"a"') < formatted.output.indexOf('"z"'));

  const minified = processJson(formatted.output, 'minify');
  assert.equal(minified.output, '{"a":[3,2],"z":1}');

  const asYaml = processJson(input, 'yaml', { sortKeys: true });
  assert.equal(asYaml.ok, true);
  const backToJson = yamlToJson(asYaml.output);
  assert.equal(backToJson.ok, true);
  assert.deepEqual(backToJson.parsed, { a: [3, 2], z: 1 });
});

test('CSV and JSON bidirectional conversion preserves quoted delimiters', () => {
  const csv = 'name,role,note\n"Ada, L.",Engineer,"Writes ""clean"" code"\nAlan,Mathematician,Enigma';
  const parsed = parseCsv(csv, ',', true);
  assert.deepEqual(parsed.headers, ['name', 'role', 'note']);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0].name, 'Ada, L.');
  assert.equal(parsed.rows[0].note, 'Writes "clean" code');

  const roundTrip = jsonToCsv(JSON.stringify(parsed.rows), ',');
  assert.equal(roundTrip.ok, true);
  assert.ok(roundTrip.output.includes('"Ada, L."'));
});

test('SQL formatter uppercases keywords and breaks major clauses', () => {
  const formatted = formatSql('select id, email from users where active = true order by id desc');
  assert.ok(formatted.includes('SELECT'));
  assert.ok(formatted.includes('\nFROM users'));
  assert.ok(formatted.includes('\nWHERE active = true'));
});

test('JWT decoder extracts header, payload, and expiry accurately', () => {
  const header = encodeBase64Utf8(JSON.stringify({ alg: 'HS256', typ: 'JWT' }), true);
  const payload = encodeBase64Utf8(JSON.stringify({ sub: 'u_42', exp: 2000000000 }), true);
  const token = `${header}.${payload}.sig_demo`;

  const decoded = decodeJwt(token, 1900000000 * 1000);
  assert.equal(decoded.valid, true);
  assert.equal(decoded.header?.alg, 'HS256');
  assert.equal(decoded.payload?.sub, 'u_42');
  assert.equal(decoded.isExpired, false);

  const expired = decodeJwt(token, 2100000000 * 1000);
  assert.equal(expired.isExpired, true);
});

test('Regex engine captures groups and handles invalid syntax safely', () => {
  const res = runRegex('(\\w+)@(\\w+\\.\\w+)', 'g', 'Contact hi@kit.dev or ops@kit.io');
  assert.equal(res.valid, true);
  assert.equal(res.matches.length, 2);
  assert.deepEqual(res.matches[0].groups, ['hi', 'kit.dev']);

  const bad = runRegex('[unclosed', 'g', 'abc');
  assert.equal(bad.valid, false);
  assert.ok(bad.error);
});

test('LCS line diff and unified patch output accurate additions and removals', () => {
  const diff = computeLineDiff('alpha\nbeta\ngamma', 'alpha\nbeta-2\ngamma\ndelta');
  assert.equal(diff.filter((d) => d.type === 'remove').length, 1);
  assert.equal(diff.filter((d) => d.type === 'add').length, 2);
  const patch = buildUnifiedPatch(diff);
  assert.ok(patch.includes('-beta'));
  assert.ok(patch.includes('+beta-2'));
  assert.ok(patch.includes('+delta'));
});

test('UTF-8 Base64 codec round-trips Unicode safely', () => {
  const sample = 'Brutalist Studio — 120fps ⚡';
  const encoded = encodeBase64Utf8(sample);
  assert.equal(decodeBase64Utf8(encoded), sample);
});

test('Chmod calculator converts between permission matrix and octal/symbolic', () => {
  const state = octalToChmod('755');
  assert.ok(state);
  const out = chmodToStrings(state!);
  assert.equal(out.octal, '755');
  assert.equal(out.symbolic, '-rwxr-xr-x');
});

test('Cron analyzer parses expressions and calculates 5 upcoming schedules', () => {
  const fixed = new Date('2026-06-01T10:00:00Z');
  const analysis = analyzeCron('*/15 * * * *', fixed);
  assert.equal(analysis.valid, true);
  assert.equal(analysis.nextRuns.length, 5);
  assert.equal(analysis.nextRuns[0].getMinutes(), 15);
});

test('Text analyzer, case converter, and thread splitter produce accurate output', () => {
  const metrics = analyzeText('Hello world. Brutalist design scales cleanly.\n\nSecond paragraph here!');
  assert.equal(metrics.words, 9);
  assert.equal(metrics.paragraphs, 2);
  assert.equal(metrics.sentences, 3);

  assert.equal(convertCase('minimal_brutalist_ui', 'camel'), 'minimalBrutalistUi');
  assert.equal(convertCase('minimalBrutalistUi', 'kebab'), 'minimal-brutalist-ui');
  assert.equal(convertCase('minimal brutalist ui', 'constant'), 'MINIMAL_BRUTALIST_UI');

  const posts = splitIntoThread('Word '.repeat(90), 120, true);
  assert.ok(posts.length >= 4);
  assert.ok(posts.every((p) => p.length <= 120));
});

test('WCAG contrast, unit converter, loan EMI, business margin, magic bytes, and entropy math', () => {
  const bw = computeWcagContrast('#000000', '#FFFFFF');
  assert.equal(bw.ratio, 21);
  assert.equal(bw.aaaNormal, true);

  assert.equal(Math.round(convertUnit(100, 'C', 'F', 'temperature')), 212);
  assert.equal(convertUnit(1, 'GB', 'MB', 'data'), 1024);

  const loan = calculateLoan(12000, 0, 12);
  assert.equal(loan.monthlyPayment, 1000);
  assert.equal(loan.schedule.length, 12);

  const biz = calculateBusinessMetrics({ cost: 40, revenue: 100, fixedCosts: 600, adSpend: 25 });
  assert.equal(biz.profit, 60);
  assert.equal(biz.marginPercent, 60);
  assert.equal(biz.markupPercent, 150);
  assert.equal(biz.breakEvenUnits, 10);
  assert.equal(biz.roas, 4);

  const pngSig = detectMagicSignature(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  assert.equal(pngSig.mime, 'image/png');

  const ent = calculatePasswordEntropy(16, 64);
  assert.equal(ent.bits, 96);
  assert.equal(ent.strength, 'Very Strong');
});

test('CMYK color conversion, percentage/discount calculator, and date span math', async () => {
  const { rgbToCmyk, calculatePercentages, calculateDateSpan } = await import('./toolEngines');

  assert.deepEqual(rgbToCmyk(255, 59, 29), { c: 0, m: 77, y: 89, k: 0 });
  assert.deepEqual(rgbToCmyk(0, 0, 0), { c: 0, m: 0, y: 0, k: 100 });

  const pct = calculatePercentages({
    percentOfX: 25,
    percentOfY: 200,
    changeFrom: 80,
    changeTo: 100,
    originalPrice: 100,
    discountPercent: 20,
    taxPercent: 10,
  });
  assert.equal(pct.percentOfResult, 50);
  assert.equal(pct.percentChange, 25);
  assert.equal(pct.discountedPrice, 80);
  assert.equal(Math.round(pct.finalWithTax), 88);

  const span = calculateDateSpan('2020-01-15', '2026-12-06');
  assert.equal(span.valid, true);
  assert.equal(span.years, 6);
  assert.equal(span.months, 10);
  assert.equal(span.days, 21);
});

test('Auto-crop document bounds detection and background removal engine', async () => {
  const { detectDocumentBounds, removeBackgroundRgba } = await import('./toolEngines');

  // Create a 100x100 dark desk frame with a bright white paper sheet at (20..80, 15..85)
  const w = 100;
  const h = 100;
  const frame = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const isPaper = x >= 20 && x < 80 && y >= 15 && y < 85;
      frame[i] = isPaper ? 248 : 30;
      frame[i + 1] = isPaper ? 248 : 32;
      frame[i + 2] = isPaper ? 245 : 38;
      frame[i + 3] = 255;
    }
  }

  const bounds = detectDocumentBounds(frame, w, h, 40);
  assert.equal(bounds.detected, true);
  assert.ok(bounds.xPct >= 17 && bounds.xPct <= 21);
  assert.ok(bounds.yPct >= 12 && bounds.yPct <= 16);
  assert.ok(bounds.wPct >= 58 && bounds.wPct <= 66);
  assert.ok(bounds.hPct >= 68 && bounds.hPct <= 76);

  const removed = removeBackgroundRgba(frame, { r: 30, g: 32, b: 38 }, 25, 10);
  // Desk has 10000 - (60 * 70) = 5800 pixels
  assert.equal(removed.clearedPixels, 5800);
  // Corner pixel is now transparent, center paper pixel remains opaque
  assert.equal(removed.output[3], 0);
  assert.equal(removed.output[(50 * w + 50) * 4 + 3], 255);
});

test('Regression guards: extreme JWT exp, invalid cron ranges/steps, extreme loan rates, discount cap, hex normalization, WinAnsi, and large diff', async () => {
  const {
    normalizeHex,
    toWinAnsiSafe,
    calculatePercentages,
  } = await import('./toolEngines');

  // Extreme JWT exp should not throw RangeError
  const hdr = encodeBase64Utf8(JSON.stringify({ alg: 'HS256' }), true);
  const pay = encodeBase64Utf8(JSON.stringify({ exp: 1e20, iat: -1e20 }), true);
  const jwt = decodeJwt(`${hdr}.${pay}.sig`);
  assert.equal(jwt.valid, true);
  assert.equal(jwt.expiresAt, undefined);

  // Invalid cron ranges and /0 steps fail fast instead of looping
  assert.equal(analyzeCron('99 * * * *').valid, false);
  assert.equal(analyzeCron('*/0 * * * *').valid, false);
  assert.equal(analyzeCron('* 25 * * *').valid, false);

  // Extreme loan interest rate never produces NaN/Infinity
  const extremeLoan = calculateLoan(10000, 1000, 480);
  assert.equal(Number.isFinite(extremeLoan.monthlyPayment), true);
  assert.equal(Number.isFinite(extremeLoan.totalPayment), true);

  // Discount > 100% caps savings to originalPrice and floors sale price at 0
  const overDiscount = calculatePercentages({
    percentOfX: 10,
    percentOfY: 100,
    changeFrom: 10,
    changeTo: 20,
    originalPrice: 50,
    discountPercent: 150,
    taxPercent: 10,
  });
  assert.equal(overDiscount.savingsAmount, 50);
  assert.equal(overDiscount.discountedPrice, 0);
  assert.equal(overDiscount.finalWithTax, 0);

  // normalizeHex expands shorthand and falls back cleanly
  assert.equal(normalizeHex('#0f8'), '#00FF88');
  assert.equal(normalizeHex('zzz', '#112233'), '#112233');

  // toWinAnsiSafe strips emojis and normalizes punctuation
  const safe = toWinAnsiSafe('Brief — 2026 🚀 → Ready “OK”');
  assert.equal(safe, 'Brief -- 2026  -> Ready "OK"');

  // Large diff uses linear fallback cleanly without throwing or freezing
  const bigA = Array.from({ length: 700 }, (_, i) => `line-${i}`).join('\n');
  const bigB = Array.from({ length: 700 }, (_, i) => (i === 350 ? 'changed-line' : `line-${i}`)).join('\n');
  const bigDiff = computeLineDiff(bigA, bigB);
  assert.ok(bigDiff.some((l) => l.type === 'remove' && l.value === 'line-350'));
  assert.ok(bigDiff.some((l) => l.type === 'add' && l.value === 'changed-line'));
});

export type CategoryId =
  | 'images'
  | 'pdf'
  | 'data'
  | 'developer'
  | 'text'
  | 'design'
  | 'files'
  | 'utilities'
  | 'business'
  | 'social'
  | 'security'
  | 'media';

export interface CategoryMeta {
  id: CategoryId;
  index: string;
  name: string;
  description: string;
}

export interface ToolMeta {
  slug: string;
  name: string;
  shortName: string;
  category: CategoryId;
  description: string;
  keywords: string[];
  popular?: boolean;
  quickAction?: boolean;
  acceptsFileTypes?: ('image' | 'pdf' | 'csv' | 'json' | 'zip' | 'text' | 'audio' | 'any')[];
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'images',
    index: '01',
    name: 'Images',
    description: 'Compress, convert, resize, crop, apply photo filters, and create favicons locally.',
  },
  {
    id: 'pdf',
    index: '02',
    name: 'PDF',
    description: 'Convert images or text to PDF, merge, split, compress, rotate, watermark, and clean metadata.',
  },
  {
    id: 'data',
    index: '03',
    name: 'Data',
    description: 'Format JSON, convert YAML and CSV spreadsheets, browse data trees, and clean SQL queries.',
  },
  {
    id: 'developer',
    index: '04',
    name: 'Developer',
    description: 'Decode JWTs, test regex patterns, compare code diffs, Base64/URL encode, cron, and chmod.',
  },
  {
    id: 'text',
    index: '05',
    name: 'Text',
    description: 'Count words and reading time, switch text cases, preview Markdown, and generate sample text.',
  },
  {
    id: 'design',
    index: '06',
    name: 'Design',
    description: 'Pick and convert colors, check WCAG contrast, craft CSS gradients, shadows, and type scales.',
  },
  {
    id: 'files',
    index: '07',
    name: 'Files',
    description: 'Create and unzip ZIP archives locally, inspect file signatures, and view raw hex dumps.',
  },
  {
    id: 'utilities',
    index: '08',
    name: 'Utilities',
    description: 'Generate QR codes, convert units, calculate percentages, dates, loans, timestamps, and timers.',
  },
  {
    id: 'business',
    index: '09',
    name: 'Business',
    description: 'Create clean printable PDF invoices and receipts, plus calculate margins, break-even, and ROAS.',
  },
  {
    id: 'social',
    index: '10',
    name: 'Social',
    description: 'Design OpenGraph cards, YouTube thumbnails, Instagram posts, and split long threads.',
  },
  {
    id: 'security',
    index: '11',
    name: 'Security',
    description: 'Generate strong passwords, SHA-256 checksums, AES-256 encryption, UUIDs, and 2FA codes.',
  },
  {
    id: 'media',
    index: '12',
    name: 'Media',
    description: 'Generate audio tones with oscilloscope preview, inspect waveforms, and trim WAV clips.',
  },
];

export const TOOLS: ToolMeta[] = [
  // 01 IMAGES
  {
    slug: 'image-compress',
    name: 'Compress & Convert Image',
    shortName: 'Compress Image',
    category: 'images',
    description: 'Shrink image file size and convert between PNG, JPG, and WebP with live quality preview.',
    keywords: ['compress', 'webp', 'jpg', 'jpeg', 'png', 'optimize', 'convert', 'photo', 'shrink'],
    popular: true,
    quickAction: true,
    acceptsFileTypes: ['image'],
  },
  {
    slug: 'image-resize',
    name: 'Resize & Rotate Image',
    shortName: 'Resize Image',
    category: 'images',
    description: 'Change pixel dimensions with aspect-ratio lock, social presets, rotation, and flip.',
    keywords: ['resize', 'dimensions', 'rotate', 'flip', 'scale', 'width', 'height'],
    popular: true,
    quickAction: true,
    acceptsFileTypes: ['image'],
  },
  {
    slug: 'image-crop',
    name: 'Crop Image',
    shortName: 'Crop Image',
    category: 'images',
    description: 'Trim photos to exact aspect ratios (1:1, 16:9, 4:3, 9:16) or custom crop boxes locally.',
    keywords: ['crop', 'trim', 'cut', 'square', 'aspect ratio', 'photo', 'frame'],
    popular: true,
    acceptsFileTypes: ['image'],
  },
  {
    slug: 'image-filters',
    name: 'Image Filters & Editor',
    shortName: 'Image Filters',
    category: 'images',
    description: 'Adjust brightness, contrast, saturation, grayscale, sepia, blur, and hue in real time.',
    keywords: ['filter', 'photo', 'edit', 'brightness', 'contrast', 'grayscale', 'blur'],
    acceptsFileTypes: ['image'],
  },
  {
    slug: 'bg-remover',
    name: 'Remove Image Background',
    shortName: 'Remove BG',
    category: 'images',
    description: 'Cut out solid or studio photo backgrounds into crisp transparent PNGs locally.',
    keywords: ['background', 'remove bg', 'transparent', 'png', 'cutout', 'eraser', 'chroma'],
    popular: true,
    acceptsFileTypes: ['image'],
  },
  {
    slug: 'favicon-generator',
    name: 'Favicon & App Icon Maker',
    shortName: 'Favicon Maker',
    category: 'images',
    description: 'Design monogram or logo icons and export all browser & app sizes in one ZIP.',
    keywords: ['favicon', 'icon', 'app icon', 'pwa', 'png', 'logo'],
    acceptsFileTypes: ['image'],
  },

  // 02 PDF
  {
    slug: 'image-to-pdf',
    name: 'Image to PDF',
    shortName: 'Image to PDF',
    category: 'pdf',
    description: 'Turn JPG, PNG, or WebP photos into a clean multi-page PDF with custom page size and order.',
    keywords: ['image to pdf', 'jpg to pdf', 'png to pdf', 'photo to pdf', 'pictures to pdf', 'convert pdf'],
    popular: true,
    quickAction: true,
    acceptsFileTypes: ['image'],
  },
  {
    slug: 'pdf-merge',
    name: 'Merge PDF',
    shortName: 'Merge PDF',
    category: 'pdf',
    description: 'Combine multiple PDF files in your preferred order with instant live preview.',
    keywords: ['pdf', 'merge', 'combine', 'join', 'documents'],
    popular: true,
    quickAction: true,
    acceptsFileTypes: ['pdf'],
  },
  {
    slug: 'pdf-split',
    name: 'Split PDF',
    shortName: 'Split PDF',
    category: 'pdf',
    description: 'Extract specific page ranges or pull out individual pages into a new PDF file.',
    keywords: ['pdf', 'split', 'extract', 'pages', 'range', 'separate'],
    popular: true,
    acceptsFileTypes: ['pdf'],
  },
  {
    slug: 'pdf-compress',
    name: 'Compress PDF',
    shortName: 'Compress PDF',
    category: 'pdf',
    description: 'Optimize PDF streams and strip hidden metadata to reduce file size without uploading.',
    keywords: ['compress pdf', 'shrink pdf', 'reduce pdf size', 'optimize pdf', 'smallpdf'],
    popular: true,
    acceptsFileTypes: ['pdf'],
  },
  {
    slug: 'text-to-pdf',
    name: 'Text to PDF',
    shortName: 'Text to PDF',
    category: 'pdf',
    description: 'Convert plain text, letters, or notes into a cleanly paginated downloadable PDF.',
    keywords: ['text to pdf', 'txt to pdf', 'notes to pdf', 'document', 'create pdf'],
    acceptsFileTypes: ['text'],
  },
  {
    slug: 'pdf-rotate-watermark',
    name: 'Rotate & Watermark PDF',
    shortName: 'Watermark PDF',
    category: 'pdf',
    description: 'Rotate pages, stamp custom diagonal watermarks, and add page numbers locally.',
    keywords: ['pdf', 'rotate', 'watermark', 'stamp', 'page numbers'],
    acceptsFileTypes: ['pdf'],
  },
  {
    slug: 'pdf-sign',
    name: 'Sign PDF',
    shortName: 'Sign PDF',
    category: 'pdf',
    description: 'Draw or type your signature and place it directly onto any PDF page locally.',
    keywords: ['sign pdf', 'signature', 'esign', 'contract', 'stamp', 'pdf'],
    popular: true,
    acceptsFileTypes: ['pdf'],
  },
  {
    slug: 'pdf-metadata',
    name: 'Edit & Clean PDF Info',
    shortName: 'PDF Info',
    category: 'pdf',
    description: 'View and edit PDF title and author fields, or strip metadata completely for privacy.',
    keywords: ['pdf', 'metadata', 'strip', 'clean', 'inspect', 'author'],
    acceptsFileTypes: ['pdf'],
  },

  // 03 DATA
  {
    slug: 'json-studio',
    name: 'JSON Formatter & YAML',
    shortName: 'JSON Formatter',
    category: 'data',
    description: 'Format, minify, validate, sort keys, browse trees, and convert JSON to YAML.',
    keywords: ['json', 'formatter', 'validator', 'yaml', 'minify', 'tree', 'pretty'],
    popular: true,
    quickAction: true,
    acceptsFileTypes: ['json', 'text'],
  },
  {
    slug: 'csv-to-json',
    name: 'CSV to JSON Converter',
    shortName: 'CSV to JSON',
    category: 'data',
    description: 'Convert spreadsheets between CSV and JSON with custom delimiters and live table preview.',
    keywords: ['csv', 'json', 'table', 'spreadsheet', 'delimiter', 'convert', 'excel'],
    popular: true,
    quickAction: true,
    acceptsFileTypes: ['csv', 'json'],
  },
  {
    slug: 'sql-formatter',
    name: 'SQL Formatter',
    shortName: 'SQL Formatter',
    category: 'data',
    description: 'Beautify SQL queries with uppercase keywords, clean indentation, and instant copy.',
    keywords: ['sql', 'format', 'query', 'postgres', 'mysql', 'beautify'],
    acceptsFileTypes: ['text'],
  },

  // 04 DEVELOPER
  {
    slug: 'jwt-decoder',
    name: 'JWT Decoder',
    shortName: 'JWT Decoder',
    category: 'developer',
    description: 'Inspect JWT headers, payload claims, and expiration timestamps safely in your browser.',
    keywords: ['jwt', 'token', 'auth', 'decode', 'claims', 'bearer'],
    popular: true,
    quickAction: true,
  },
  {
    slug: 'regex-tester',
    name: 'Regex Tester',
    shortName: 'Regex Tester',
    category: 'developer',
    description: 'Test regular expressions with live highlighted matches and capture group breakdowns.',
    keywords: ['regex', 'regexp', 'pattern', 'match', 'groups', 'flags'],
    popular: true,
  },
  {
    slug: 'diff-checker',
    name: 'Text & Code Diff Checker',
    shortName: 'Diff Checker',
    category: 'developer',
    description: 'Compare two versions of text or code line by line and export standard .patch files.',
    keywords: ['diff', 'compare', 'patch', 'git', 'code', 'merge'],
    popular: true,
    acceptsFileTypes: ['text'],
  },
  {
    slug: 'base64-url',
    name: 'Base64 & URL Encoder',
    shortName: 'Base64 / URL',
    category: 'developer',
    description: 'Encode and decode UTF-8 Base64, Base64URL, URL strings, and HTML entities.',
    keywords: ['base64', 'url', 'encode', 'decode', 'html', 'escape'],
    acceptsFileTypes: ['text'],
  },
  {
    slug: 'cron-parser',
    name: 'Cron Schedule Builder',
    shortName: 'Cron Builder',
    category: 'developer',
    description: 'Build and explain 5-field cron schedules with the next 5 upcoming run times.',
    keywords: ['cron', 'schedule', 'crontab', 'jobs', 'timer'],
  },
  {
    slug: 'chmod-calculator',
    name: 'Chmod Permissions Calculator',
    shortName: 'Chmod Calc',
    category: 'developer',
    description: 'Calculate Unix read/write/execute permissions with live octal and symbolic commands.',
    keywords: ['chmod', 'unix', 'linux', 'permissions', 'octal', 'rwx'],
  },

  // 05 TEXT
  {
    slug: 'word-counter',
    name: 'Word & Character Counter',
    shortName: 'Word Counter',
    category: 'text',
    description: 'Count words, characters, sentences, reading time, and top keyword density as you type.',
    keywords: ['word', 'character', 'count', 'reading time', 'density', 'writing'],
    popular: true,
    acceptsFileTypes: ['text'],
  },
  {
    slug: 'case-converter',
    name: 'Text Case & List Cleaner',
    shortName: 'Case Converter',
    category: 'text',
    description: 'Convert between UPPER, lower, Title, camelCase, snake_case, and clean or sort lists.',
    keywords: ['case', 'camel', 'snake', 'kebab', 'title', 'sort', 'dedupe', 'uppercase'],
    acceptsFileTypes: ['text'],
  },
  {
    slug: 'markdown-preview',
    name: 'Markdown Editor & Preview',
    shortName: 'Markdown Editor',
    category: 'text',
    description: 'Write Markdown with live formatted preview and export clean .md files.',
    keywords: ['markdown', 'md', 'preview', 'html', 'editor', 'docs'],
    acceptsFileTypes: ['text'],
  },
  {
    slug: 'lorem-generator',
    name: 'Dummy Text & Mock Data',
    shortName: 'Dummy Text',
    category: 'text',
    description: 'Generate clean placeholder paragraphs, bullet lists, or mock JSON datasets.',
    keywords: ['lorem', 'ipsum', 'placeholder', 'mock', 'dummy', 'copy'],
  },

  // 06 DESIGN
  {
    slug: 'color-picker',
    name: 'Color Picker & Converter',
    shortName: 'Color Picker',
    category: 'design',
    description: 'Pick any color, convert HEX, RGB, HSL, and CMYK, and copy matching tint/shade palettes.',
    keywords: ['color', 'picker', 'hex', 'rgb', 'hsl', 'cmyk', 'palette', 'shades'],
    popular: true,
  },
  {
    slug: 'contrast-checker',
    name: 'Color Contrast Checker',
    shortName: 'Color Contrast',
    category: 'design',
    description: 'Check WCAG AA and AAA text readability ratios between any foreground and background.',
    keywords: ['wcag', 'contrast', 'accessibility', 'color', 'readability'],
    popular: true,
    quickAction: true,
  },
  {
    slug: 'gradient-generator',
    name: 'CSS Gradient Maker',
    shortName: 'CSS Gradients',
    category: 'design',
    description: 'Create linear, radial, and conic CSS gradients with live preview and one-click CSS copy.',
    keywords: ['css', 'gradient', 'linear', 'radial', 'conic', 'color'],
    popular: true,
  },
  {
    slug: 'shadow-generator',
    name: 'CSS Box Shadow Maker',
    shortName: 'Box Shadows',
    category: 'design',
    description: 'Craft hard offset or soft elevation box shadows with live preview and CSS export.',
    keywords: ['css', 'shadow', 'box-shadow', 'elevation'],
  },
  {
    slug: 'type-scale',
    name: 'Font Type Scale Calculator',
    shortName: 'Type Scale',
    category: 'design',
    description: 'Preview balanced heading and body font scales and export CSS variables.',
    keywords: ['typography', 'font', 'scale', 'ratio', 'css'],
  },

  // 07 FILES
  {
    slug: 'zip-studio',
    name: 'Create & Unzip ZIP Files',
    shortName: 'ZIP Archive',
    category: 'files',
    description: 'Bundle files into a .ZIP archive or inspect and extract files from existing ZIPs locally.',
    keywords: ['zip', 'unzip', 'archive', 'extract', 'compress', 'files'],
    popular: true,
    acceptsFileTypes: ['zip', 'any'],
  },
  {
    slug: 'hex-inspector',
    name: 'File Type & Hex Viewer',
    shortName: 'File Inspector',
    category: 'files',
    description: 'Identify real file types by magic bytes, compute SHA-256, and view Hex/ASCII dumps.',
    keywords: ['hex', 'binary', 'magic bytes', 'file', 'inspect', 'mime'],
    acceptsFileTypes: ['any'],
  },

  // 08 UTILITIES
  {
    slug: 'qr-generator',
    name: 'QR Code & Wi-Fi Maker',
    shortName: 'QR Code',
    category: 'utilities',
    description: 'Create crisp QR codes for links, text, or Wi-Fi logins and download PNG or SVG.',
    keywords: ['qr', 'qrcode', 'wifi', 'barcode', 'svg', 'png', 'link'],
    popular: true,
    quickAction: true,
  },
  {
    slug: 'percentage-calculator',
    name: 'Percentage & Discount Calc',
    shortName: 'Percentage Calc',
    category: 'utilities',
    description: 'Instantly calculate percentages, percent change, sale discounts, and tax totals.',
    keywords: ['percentage', 'percent', 'discount', 'sale', 'tax', 'math', 'calculator'],
    popular: true,
  },
  {
    slug: 'date-calculator',
    name: 'Age & Date Calculator',
    shortName: 'Date & Age Calc',
    category: 'utilities',
    description: 'Calculate exact age, days between two dates, or add and subtract days from any date.',
    keywords: ['age', 'date', 'days between', 'birthday', 'calendar', 'duration'],
    popular: true,
  },
  {
    slug: 'unit-converter',
    name: 'Unit Converter',
    shortName: 'Unit Converter',
    category: 'utilities',
    description: 'Convert length, weight, temperature, digital storage, speed, and time units instantly.',
    keywords: ['unit', 'convert', 'metric', 'imperial', 'temperature', 'bytes', 'km', 'miles'],
  },
  {
    slug: 'loan-calculator',
    name: 'Loan & EMI Calculator',
    shortName: 'Loan Calculator',
    category: 'utilities',
    description: 'Compute monthly loan payments, total interest, and a month-by-month payoff schedule.',
    keywords: ['loan', 'emi', 'mortgage', 'interest', 'finance', 'amortization'],
  },
  {
    slug: 'world-clock-timer',
    name: 'Timestamp, Stopwatch & Timer',
    shortName: 'Timer & Epoch',
    category: 'utilities',
    description: 'Convert Unix timestamps, track laps with a stopwatch, or run a Pomodoro focus timer.',
    keywords: ['unix', 'timestamp', 'epoch', 'timer', 'pomodoro', 'stopwatch', 'clock'],
  },

  // 09 BUSINESS
  {
    slug: 'invoice-generator',
    name: 'Invoice & Receipt Maker',
    shortName: 'Invoice PDF',
    category: 'business',
    description: 'Build clean, watermark-free itemized invoices with live preview and Print/Save PDF.',
    keywords: ['invoice', 'receipt', 'pdf', 'billing', 'quote', 'business'],
    popular: true,
    quickAction: true,
  },
  {
    slug: 'margin-calculator',
    name: 'Profit Margin & ROAS Calc',
    shortName: 'Profit Margin',
    category: 'business',
    description: 'Calculate gross profit margin, markup percentage, break-even units, and ad ROAS.',
    keywords: ['margin', 'markup', 'profit', 'break-even', 'roas', 'pricing'],
  },

  // 10 SOCIAL
  {
    slug: 'og-card-maker',
    name: 'Social Banner & Thumbnail Maker',
    shortName: 'Banner Maker',
    category: 'social',
    description: 'Create OpenGraph cards, YouTube thumbnails, and Instagram squares and export PNG.',
    keywords: ['og', 'opengraph', 'thumbnail', 'youtube', 'instagram', 'banner', 'social'],
    popular: true,
  },
  {
    slug: 'thread-splitter',
    name: 'Social Thread Splitter',
    shortName: 'Thread Splitter',
    category: 'social',
    description: 'Split long drafts cleanly into numbered posts for X, Bluesky, or Mastodon.',
    keywords: ['thread', 'twitter', 'x', 'bluesky', 'mastodon', 'split', 'posts'],
    acceptsFileTypes: ['text'],
  },

  // 11 SECURITY
  {
    slug: 'password-generator',
    name: 'Password Generator',
    shortName: 'Password Gen',
    category: 'security',
    description: 'Create strong random passwords and memorable passphrases with real entropy ratings.',
    keywords: ['password', 'passphrase', 'crypto', 'entropy', 'security', 'random'],
    popular: true,
    quickAction: true,
  },
  {
    slug: 'hash-generator',
    name: 'Hash & Checksum Tool',
    shortName: 'SHA Checksum',
    category: 'security',
    description: 'Generate SHA-1, SHA-256, SHA-384, and SHA-512 checksums for text or local files.',
    keywords: ['hash', 'sha256', 'sha512', 'checksum', 'digest', 'verify'],
    acceptsFileTypes: ['any'],
  },
  {
    slug: 'aes-encrypt',
    name: 'Encrypt & Decrypt Text',
    shortName: 'Text Encrypt',
    category: 'security',
    description: 'Lock and unlock private messages with password-based AES-256-GCM encryption locally.',
    keywords: ['aes', 'encrypt', 'decrypt', 'cipher', 'vault', 'crypto', 'secret'],
  },
  {
    slug: 'uuid-totp',
    name: 'UUID & 2FA Code Generator',
    shortName: 'UUID & 2FA',
    category: 'security',
    description: 'Batch-generate UUID v4 identifiers and preview live 6-digit TOTP authenticator codes.',
    keywords: ['uuid', 'guid', 'totp', '2fa', 'authenticator'],
  },

  // 12 MEDIA
  {
    slug: 'tone-generator',
    name: 'Sound & Tone Generator',
    shortName: 'Tone Synth',
    category: 'media',
    description: 'Play pure sine, square, triangle, or sawtooth frequencies with oscilloscope and WAV export.',
    keywords: ['audio', 'tone', 'frequency', 'hz', 'synth', 'oscilloscope', 'wav', 'sound'],
    popular: true,
    quickAction: true,
  },
  {
    slug: 'audio-inspector',
    name: 'Trim Audio & Waveform',
    shortName: 'Trim Audio',
    category: 'media',
    description: 'Visualize audio waveforms, set start and end trim markers, and export trimmed WAV clips.',
    keywords: ['audio', 'trim', 'cut', 'waveform', 'wav', 'clip', 'sound'],
    acceptsFileTypes: ['audio'],
  },
  {
    slug: 'media-recorder',
    name: 'Voice & Screen Recorder',
    shortName: 'Recorder',
    category: 'media',
    description: 'Record microphone voice notes or screen videos directly in your browser and download locally.',
    keywords: ['record', 'voice', 'microphone', 'screen recorder', 'video', 'audio', 'capture'],
    popular: true,
  },
];

export function getCategoryById(id: string | undefined): CategoryMeta | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function getToolBySlug(slug: string | undefined): ToolMeta | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export function getToolsByCategory(categoryId: CategoryId): ToolMeta[] {
  return TOOLS.filter((t) => t.category === categoryId);
}

export type DetectedFileKind = 'image' | 'pdf' | 'csv' | 'json' | 'zip' | 'text' | 'audio' | 'any';

export function detectFileKind(file: { name: string; type: string }): DetectedFileKind {
  const lower = file.name.toLowerCase();
  const mime = file.type.toLowerCase();

  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif|svg)$/.test(lower)) return 'image';
  if (mime === 'application/pdf' || lower.endsWith('.pdf')) return 'pdf';
  if (mime === 'text/csv' || lower.endsWith('.csv') || lower.endsWith('.tsv')) return 'csv';
  if (mime === 'application/json' || lower.endsWith('.json')) return 'json';
  if (mime.includes('zip') || lower.endsWith('.zip')) return 'zip';
  if (mime.startsWith('audio/') || /\.(wav|mp3|ogg|m4a|flac|aac)$/.test(lower)) return 'audio';
  if (
    mime.startsWith('text/') ||
    /\.(txt|md|markdown|sql|js|ts|tsx|jsx|css|html|xml|yaml|yml|log|env)$/.test(lower)
  ) {
    return 'text';
  }
  return 'any';
}

export function matchToolsForFile(file: { name: string; type: string }): ToolMeta[] {
  const kind = detectFileKind(file);
  const direct = TOOLS.filter((t) => t.acceptsFileTypes?.includes(kind));
  const generic = TOOLS.filter(
    (t) => t.acceptsFileTypes?.includes('any') && !direct.some((d) => d.slug === t.slug)
  );
  return [...direct, ...generic];
}

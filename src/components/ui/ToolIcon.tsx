import React from 'react';
import {
  AudioWaveform,
  Binary,
  Braces,
  Briefcase,
  Calculator,
  CalendarClock,
  CalendarDays,
  CaseSensitive,
  Clock,
  Contrast,
  Crop,
  Database,
  Eraser,
  FileArchive,
  FileCode2,
  FileImage,
  FileKey2,
  FileOutput,
  FilePlus2,
  FileStack,
  FileText,
  FileType,
  Fingerprint,
  GitCompareArrows,
  Image as ImageIcon,
  ImageDown,
  KeyRound,
  Landmark,
  Layers,
  Lock,
  MessageSquareText,
  Minimize2,
  Music,
  Palette,
  PenTool,
  Percent,
  Pipette,
  QrCode,
  ReceiptText,
  Regex,
  Ruler,
  Scaling,
  Scissors,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  SquareDashed,
  Stamp,
  Table2,
  Terminal,
  TrendingUp,
  Type,
  Video,
  Wrench,
} from 'lucide-react';
import { CategoryId } from '../../data/catalog';

const TOOL_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  // 01 Images
  'image-compress': ImageDown,
  'image-resize': Scaling,
  'image-crop': Crop,
  'image-filters': SlidersHorizontal,
  'bg-remover': Eraser,
  'favicon-generator': Sparkles,
  // 02 PDF
  'image-to-pdf': FileImage,
  'pdf-merge': FileStack,
  'pdf-split': Scissors,
  'pdf-compress': Minimize2,
  'pdf-rotate-watermark': Stamp,
  'pdf-sign': PenTool,
  'pdf-metadata': FileText,
  'text-to-pdf': FileOutput,
  // 03 Data
  'json-studio': Braces,
  'csv-to-json': Table2,
  'sql-formatter': Database,
  // 04 Developer
  'jwt-decoder': KeyRound,
  'regex-tester': Regex,
  'diff-checker': GitCompareArrows,
  'base64-url': FileCode2,
  'cron-parser': CalendarClock,
  'chmod-calculator': Terminal,
  // 05 Text
  'word-counter': FileType,
  'case-converter': CaseSensitive,
  'markdown-preview': FileText,
  'lorem-generator': FilePlus2,
  // 06 Design
  'gradient-generator': Palette,
  'shadow-generator': SquareDashed,
  'contrast-checker': Contrast,
  'color-picker': Pipette,
  'type-scale': Type,
  // 07 Files
  'zip-studio': FileArchive,
  'hex-inspector': Binary,
  // 08 Utilities
  'qr-generator': QrCode,
  'unit-converter': Ruler,
  'percentage-calculator': Percent,
  'date-calculator': CalendarDays,
  'loan-calculator': Landmark,
  'world-clock-timer': Clock,
  // 09 Business
  'invoice-generator': ReceiptText,
  'margin-calculator': TrendingUp,
  // 10 Social
  'og-card-maker': Layers,
  'thread-splitter': MessageSquareText,
  // 11 Security
  'password-generator': ShieldCheck,
  'hash-generator': Fingerprint,
  'aes-encrypt': Lock,
  'uuid-totp': FileKey2,
  // 12 Media
  'tone-generator': AudioWaveform,
  'audio-inspector': Music,
  'media-recorder': Video,
};

const CATEGORY_ICON_MAP: Record<CategoryId, React.ComponentType<{ className?: string }>> = {
  images: ImageIcon,
  pdf: FileText,
  data: Database,
  developer: Terminal,
  text: Type,
  design: Palette,
  files: FileArchive,
  utilities: Calculator,
  business: Briefcase,
  social: Share2,
  security: ShieldCheck,
  media: AudioWaveform,
};

interface ToolIconProps {
  slug: string;
  size?: 'sm' | 'md' | 'lg';
  framed?: boolean;
  className?: string;
}

export function ToolIcon({ slug, size = 'md', framed = true, className = '' }: ToolIconProps) {
  const Icon = TOOL_ICON_MAP[slug] ?? Wrench;
  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-[18px] h-[18px]';

  if (!framed) {
    return <Icon className={`${iconSize} shrink-0 ${className}`} />;
  }

  const boxSize = size === 'sm' ? 'w-8 h-8 rounded-[7px]' : size === 'lg' ? 'w-12 h-12 rounded-[10px]' : 'w-9 h-9 rounded-[8px]';
  return (
    <span
      aria-hidden="true"
      className={[
        'inline-flex items-center justify-center shrink-0 border-[1.5px] border-[#0A0A0A] dark:border-[#34343B]',
        'bg-[#F5F4F0] dark:bg-[#1C1C20] text-[#0A0A0A] dark:text-[#F4F4F0]',
        boxSize,
        className,
      ].join(' ')}
    >
      <Icon className={iconSize} />
    </span>
  );
}

export function CategoryIcon({
  categoryId,
  size = 'md',
  framed = true,
  className = '',
}: {
  categoryId: CategoryId;
  size?: 'sm' | 'md';
  framed?: boolean;
  className?: string;
}) {
  const Icon = CATEGORY_ICON_MAP[categoryId] ?? Wrench;
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]';
  if (!framed) {
    return <Icon className={`${iconSize} shrink-0 ${className}`} />;
  }
  return (
    <span
      aria-hidden="true"
      className={[
        'inline-flex items-center justify-center shrink-0 w-9 h-9 rounded-[8px] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B]',
        'bg-[#F5F4F0] dark:bg-[#1C1C20] text-[#0A0A0A] dark:text-[#F4F4F0]',
        className,
      ].join(' ')}
    >
      <Icon className={iconSize} />
    </span>
  );
}

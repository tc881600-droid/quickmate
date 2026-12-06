import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { getToolBySlug, getToolsByCategory, ToolMeta } from '../data/catalog';
import { ToolIcon } from '../components/ui/ToolIcon';
import {
  FaviconGeneratorTool,
  ImageCompressTool,
  ImageFiltersTool,
  ImageResizeTool,
} from '../tools/ImageTools';
import {
  PdfMergeTool,
  PdfMetadataTool,
  PdfRotateWatermarkTool,
  PdfSplitTool,
} from '../tools/PdfTools';
import {
  ColorPickerTool,
  DateCalculatorTool,
  ImageCropTool,
  ImageToPdfTool,
  PdfCompressTool,
  PercentageCalculatorTool,
  TextToPdfTool,
} from '../tools/ExtraDailyTools';
import { BackgroundRemoverTool, MediaRecorderTool, SignPdfTool } from '../tools/ProUtilityTools';
import { CsvJsonTool, JsonStudioTool, SqlFormatterTool } from '../tools/DataTools';
import {
  Base64UrlTool,
  ChmodCalculatorTool,
  CronParserTool,
  DiffCheckerTool,
  JwtDecoderTool,
  RegexTesterTool,
} from '../tools/DeveloperTools';
import {
  CaseConverterTool,
  LoremGeneratorTool,
  MarkdownPreviewTool,
  WordCounterTool,
} from '../tools/TextTools';
import {
  ContrastCheckerTool,
  GradientGeneratorTool,
  ShadowGeneratorTool,
  TypeScaleTool,
} from '../tools/DesignTools';
import { HexInspectorTool, ZipStudioTool } from '../tools/FileTools';
import {
  LoanCalculatorTool,
  QrGeneratorTool,
  UnitConverterTool,
  WorldClockTimerTool,
} from '../tools/UtilityTools';
import {
  InvoiceGeneratorTool,
  MarginCalculatorTool,
  OgCardMakerTool,
  ThreadSplitterTool,
} from '../tools/BusinessSocialTools';
import {
  AesEncryptTool,
  AudioInspectorTool,
  HashGeneratorTool,
  PasswordGeneratorTool,
  ToneGeneratorTool,
  UuidTotpTool,
} from '../tools/SecurityMediaTools';

const TOOL_COMPONENTS: Record<string, React.ComponentType<{ tool: ToolMeta }>> = {
  // 01 Images
  'image-compress': ImageCompressTool,
  'image-resize': ImageResizeTool,
  'image-crop': ImageCropTool,
  'image-filters': ImageFiltersTool,
  'bg-remover': BackgroundRemoverTool,
  'favicon-generator': FaviconGeneratorTool,
  // 02 PDF
  'image-to-pdf': ImageToPdfTool,
  'pdf-merge': PdfMergeTool,
  'pdf-split': PdfSplitTool,
  'pdf-compress': PdfCompressTool,
  'text-to-pdf': TextToPdfTool,
  'pdf-rotate-watermark': PdfRotateWatermarkTool,
  'pdf-sign': SignPdfTool,
  'pdf-metadata': PdfMetadataTool,
  // 03 Data
  'json-studio': JsonStudioTool,
  'csv-to-json': CsvJsonTool,
  'sql-formatter': SqlFormatterTool,
  // 04 Developer
  'jwt-decoder': JwtDecoderTool,
  'regex-tester': RegexTesterTool,
  'diff-checker': DiffCheckerTool,
  'base64-url': Base64UrlTool,
  'cron-parser': CronParserTool,
  'chmod-calculator': ChmodCalculatorTool,
  // 05 Text
  'word-counter': WordCounterTool,
  'case-converter': CaseConverterTool,
  'markdown-preview': MarkdownPreviewTool,
  'lorem-generator': LoremGeneratorTool,
  // 06 Design
  'color-picker': ColorPickerTool,
  'gradient-generator': GradientGeneratorTool,
  'shadow-generator': ShadowGeneratorTool,
  'contrast-checker': ContrastCheckerTool,
  'type-scale': TypeScaleTool,
  // 07 Files
  'zip-studio': ZipStudioTool,
  'hex-inspector': HexInspectorTool,
  // 08 Utilities
  'qr-generator': QrGeneratorTool,
  'percentage-calculator': PercentageCalculatorTool,
  'date-calculator': DateCalculatorTool,
  'unit-converter': UnitConverterTool,
  'loan-calculator': LoanCalculatorTool,
  'world-clock-timer': WorldClockTimerTool,
  // 09 Business
  'invoice-generator': InvoiceGeneratorTool,
  'margin-calculator': MarginCalculatorTool,
  // 10 Social
  'og-card-maker': OgCardMakerTool,
  'thread-splitter': ThreadSplitterTool,
  // 11 Security
  'password-generator': PasswordGeneratorTool,
  'hash-generator': HashGeneratorTool,
  'aes-encrypt': AesEncryptTool,
  'uuid-totp': UuidTotpTool,
  // 12 Media
  'tone-generator': ToneGeneratorTool,
  'audio-inspector': AudioInspectorTool,
  'media-recorder': MediaRecorderTool,
};

export function ToolPage() {
  const { slug } = useParams();
  const tool = getToolBySlug(slug);
  const Component = slug ? TOOL_COMPONENTS[slug] : undefined;

  if (!tool || !Component) {
    return (
      <div className="p-10 rounded-[10px] border-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] bg-white dark:bg-[#141416] space-y-3">
        <h1 className="font-display text-2xl font-bold">Tool not found</h1>
        <p className="text-sm text-[#52524E] dark:text-[#A1A19A]">
          The requested utility does not exist.
        </p>
        <Link to="/tools" className="text-sm font-mono text-[#FF3B1D] underline">
          Browse all tools →
        </Link>
      </div>
    );
  }

  const related = getToolsByCategory(tool.category).filter((t) => t.slug !== tool.slug);

  return (
    <div className="space-y-12">
      <Component key={tool.slug} tool={tool} />

      {related.length > 0 && (
        <section className="pt-8 border-t-[1.5px] border-[#0A0A0A]/20 dark:border-[#2E2E34] space-y-4 no-print">
          <h2 className="font-display font-bold text-lg">More in this category</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {related.map((rel) => (
              <Link
                key={rel.slug}
                to={`/tools/${rel.slug}`}
                className="group p-4 rounded-[10px] bg-white dark:bg-[#141416] border-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] brutal-shadow-sm brutal-interactive flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ToolIcon slug={rel.slug} size="sm" />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm group-hover:text-[#FF3B1D] truncate">
                      {rel.name}
                    </div>
                    <div className="text-xs text-[#52524E] dark:text-[#A1A19A] truncate mt-0.5">
                      {rel.description}
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

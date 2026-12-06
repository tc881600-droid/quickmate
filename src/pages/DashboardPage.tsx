import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Search, Star } from 'lucide-react';
import {
  CATEGORIES,
  detectFileKind,
  getCategoryById,
  getToolBySlug,
  getToolsByCategory,
  matchToolsForFile,
  TOOLS,
} from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { BrutalButton, BrutalLinkButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { FileDropzone } from '../components/ui/FileDropzone';
import { CategoryIcon, ToolIcon } from '../components/ui/ToolIcon';
import { formatBytes } from '../utils/toolEngines';

export function DashboardPage() {
  const { recent, favorites, setCommandOpen, setDroppedFile } = useStudio();
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const navigate = useNavigate();

  const quickTools = TOOLS.filter((t) => t.quickAction);
  const matchedTools = pendingFile ? matchToolsForFile(pendingFile) : [];

  const launchWithFile = (slug: string) => {
    if (pendingFile) {
      setDroppedFile(pendingFile);
    }
    navigate(`/tools/${slug}`);
  };

  return (
    <div className="space-y-12">
      {/* Hero + Universal Drop Zone */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between gap-6 py-2">
          <div className="space-y-4">
            <div className="text-xs font-mono text-[#52524E] dark:text-[#A1A19A]">
              {TOOLS.length} Free Tools · 12 Categories · Zero Uploads
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.05] text-[#0A0A0A] dark:text-[#F4F4F0]">
              Daily browser tools, engineered for speed.
            </h1>
            <p className="text-base text-[#52524E] dark:text-[#A1A19A] max-w-xl leading-relaxed">
              Edit images, merge PDFs, inspect JSON and JWTs, verify WCAG contrast, generate QR codes, invoices, and audio waveforms — all locally on your device.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <BrutalLinkButton to="/tools" variant="primary" size="lg" icon={<ArrowRight className="w-4 h-4" />}>
              Browse All Tools
            </BrutalLinkButton>
            <BrutalButton
              variant="secondary"
              size="lg"
              icon={<Search className="w-4 h-4" />}
              onClick={() => setCommandOpen(true)}
            >
              Quick Search (⌘K)
            </BrutalButton>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col">
          {pendingFile ? (
            <BrutalCard className="h-full flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#FF3B1D]">
                  <span>Detected: {detectFileKind(pendingFile).toUpperCase()}</span>
                  <button
                    type="button"
                    onClick={() => setPendingFile(null)}
                    className="text-[#52524E] dark:text-[#A1A19A] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <p className="font-display font-bold text-base truncate">{pendingFile.name}</p>
                <p className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A]">
                  {formatBytes(pendingFile.size)} · Ready to open locally
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold block">Open directly in:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {matchedTools.slice(0, 6).map((t) => (
                    <BrutalButton
                      key={t.slug}
                      size="sm"
                      variant="secondary"
                      className="justify-between"
                      onClick={() => launchWithFile(t.slug)}
                    >
                      <span className="truncate">{t.shortName}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    </BrutalButton>
                  ))}
                </div>
              </div>
            </BrutalCard>
          ) : (
            <FileDropzone
              className="h-full flex items-center justify-center"
              title="Universal Drop Zone"
              description="Drop any file and we detect it locally to open matching tools."
              supportedLabel="Image · PDF · CSV · JSON · ZIP · Audio · Text"
              onFiles={(files) => files[0] && setPendingFile(files[0])}
            />
          )}
        </div>
      </section>

      {/* Quick Launch Strip */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4 border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] pb-2.5">
          <h2 className="font-display text-xl font-bold">Quick Launch</h2>
          <span className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A]">Instant dedicated workspaces</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {quickTools.map((tool) => {
            const cat = getCategoryById(tool.category);
            return (
              <Link
                key={tool.slug}
                to={`/tools/${tool.slug}`}
                className="group p-3.5 bg-white dark:bg-[#141416] border-[1.5px] rounded-[10px] border-[#0A0A0A] dark:border-[#2E2E34] brutal-shadow-sm brutal-interactive flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <ToolIcon slug={tool.slug} size="sm" />
                  <span className="font-mono text-[11px] text-[#52524E] dark:text-[#A1A19A] truncate">
                    {cat?.name ?? tool.category}
                  </span>
                </div>
                <span className="font-display font-bold text-sm leading-snug group-hover:text-[#FF3B1D] transition-colors flex items-center justify-between gap-1">
                  <span className="truncate">{tool.shortName}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-60 group-hover:opacity-100" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recently Used & Pinned Favorites */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <BrutalCard className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base">Recently Used</h2>
            <Link to="/recent" className="font-mono text-xs hover:text-[#FF3B1D]">
              View all →
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="text-sm text-[#52524E] dark:text-[#A1A19A]">
              Tools you open appear here automatically. History stays strictly in your browser.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {recent.slice(0, 6).map((slug) => {
                const t = getToolBySlug(slug);
                if (!t) return null;
                return (
                  <BrutalLinkButton key={slug} to={`/tools/${slug}`} size="sm">
                    {t.shortName}
                  </BrutalLinkButton>
                );
              })}
            </div>
          )}
        </BrutalCard>

        <BrutalCard className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base">Pinned Favorites</h2>
            <Link to="/favorites" className="font-mono text-xs hover:text-[#FF3B1D]">
              Manage →
            </Link>
          </div>
          {favorites.length === 0 ? (
            <p className="text-sm text-[#52524E] dark:text-[#A1A19A]">
              Star any tool from its workspace header to pin it here and in your sidebar.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {favorites.slice(0, 6).map((slug) => {
                const t = getToolBySlug(slug);
                if (!t) return null;
                return (
                  <BrutalLinkButton
                    key={slug}
                    to={`/tools/${slug}`}
                    size="sm"
                    icon={<Star className="w-3 h-3 fill-current text-[#FF3B1D]" />}
                  >
                    {t.shortName}
                  </BrutalLinkButton>
                );
              })}
            </div>
          )}
        </BrutalCard>
      </section>

      {/* All 12 Categories Directory */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4 border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] pb-2.5">
          <h2 className="font-display text-xl font-bold">Browse All 12 Categories</h2>
          <Link to="/tools" className="font-mono text-xs hover:text-[#FF3B1D]">
            All {TOOLS.length} tools →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {CATEGORIES.map((cat) => {
            const count = getToolsByCategory(cat.id).length;
            return (
              <Link
                key={cat.id}
                to={`/category/${cat.id}`}
                className="group p-5 bg-white dark:bg-[#141416] border-[1.5px] rounded-[10px] border-[#0A0A0A] dark:border-[#2E2E34] brutal-shadow brutal-interactive flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <CategoryIcon categoryId={cat.id} size="md" />
                    <div className="flex items-center gap-2 font-mono text-xs text-[#52524E] dark:text-[#A1A19A]">
                      <span className="font-bold text-[#FF3B1D]">{cat.index}</span>
                      <span>·</span>
                      <span>{count} {count === 1 ? 'tool' : 'tools'}</span>
                    </div>
                  </div>
                  <h3 className="font-display font-bold text-lg group-hover:text-[#FF3B1D] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#52524E] dark:text-[#A1A19A]">
                    {cat.description}
                  </p>
                </div>
                <div className="font-mono text-xs font-semibold inline-flex items-center gap-1 pt-2 border-t border-[#0A0A0A]/10 dark:border-[#2E2E34]">
                  <span>Open Category</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

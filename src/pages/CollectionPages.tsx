import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Download, Moon, Star, Sun, Trash2, Upload } from 'lucide-react';
import { getToolBySlug, TOOLS } from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { BrutalButton, BrutalLinkButton } from '../components/ui/BrutalButton';
import { BrutalCard } from '../components/ui/BrutalCard';
import { ToolIcon } from '../components/ui/ToolIcon';
import { PWAInstallButton } from '../components/ui/PWAInstallButton';
import { downloadText } from '../utils/download';

export function RecentPage() {
  const { recent, clearHistory } = useStudio();
  const items = recent.map(getToolBySlug).filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] pb-5">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-extrabold">Recently Used Tools</h1>
          <p className="text-sm text-[#52524E] dark:text-[#A1A19A]">
            Stored exclusively in your browser localStorage.
          </p>
        </div>
        {items.length > 0 && (
          <BrutalButton size="sm" variant="danger" icon={<Trash2 className="w-3.5 h-3.5" />} onClick={clearHistory}>
            Clear History
          </BrutalButton>
        )}
      </div>

      {items.length === 0 ? (
        <BrutalCard className="py-12 text-center space-y-4">
          <p className="font-display font-bold text-lg">No tools opened yet</p>
          <p className="text-sm text-[#52524E] dark:text-[#A1A19A]">
            Launch any tool from the directory and it will be logged here automatically.
          </p>
          <BrutalLinkButton to="/tools" variant="primary">
            Browse All Tools
          </BrutalLinkButton>
        </BrutalCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((tool) => (
            <Link
              key={tool.slug}
              to={`/tools/${tool.slug}`}
              className="group p-5 bg-white dark:bg-[#141416] border-[1.5px] rounded-[10px] border-[#0A0A0A] dark:border-[#2E2E34] brutal-shadow brutal-interactive flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <ToolIcon slug={tool.slug} size="sm" />
                  <span className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A] capitalize">{tool.category}</span>
                </div>
                <h2 className="font-display font-bold text-lg group-hover:text-[#FF3B1D]">{tool.name}</h2>
                <p className="text-xs text-[#52524E] dark:text-[#A1A19A]">{tool.description}</p>
              </div>
              <span className="font-mono text-xs font-semibold inline-flex items-center gap-1">
                Reopen <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function FavoritesPage() {
  const { favorites, toggleFavorite, clearFavorites } = useStudio();
  const items = favorites.map(getToolBySlug).filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] pb-5">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-extrabold">Pinned Favorites</h1>
          <p className="text-sm text-[#52524E] dark:text-[#A1A19A]">
            Pin your daily-driver tools for one-click access from the dashboard.
          </p>
        </div>
        {items.length > 0 && (
          <BrutalButton size="sm" variant="danger" icon={<Trash2 className="w-3.5 h-3.5" />} onClick={clearFavorites}>
            Clear All
          </BrutalButton>
        )}
      </div>

      {items.length === 0 ? (
        <BrutalCard className="py-12 text-center space-y-4">
          <p className="font-display font-bold text-lg">No favorites pinned yet</p>
          <p className="text-sm text-[#52524E] dark:text-[#A1A19A]">
            Open any tool and click the &ldquo;Favorite&rdquo; button in its header bar.
          </p>
          <BrutalLinkButton to="/tools" variant="primary">
            Explore Tools
          </BrutalLinkButton>
        </BrutalCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((tool) => (
            <BrutalCard key={tool.slug} className="flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <ToolIcon slug={tool.slug} size="sm" />
                    <span className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A] capitalize">{tool.category}</span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${tool.name} from favorites`}
                    onClick={() => toggleFavorite(tool.slug)}
                    className="text-[#FF3B1D] p-1 cursor-pointer"
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                </div>
                <Link to={`/tools/${tool.slug}`} className="block group">
                  <h2 className="font-display font-bold text-lg group-hover:text-[#FF3B1D]">{tool.name}</h2>
                  <p className="text-xs text-[#52524E] dark:text-[#A1A19A] mt-1">{tool.description}</p>
                </Link>
              </div>
              <BrutalLinkButton to={`/tools/${tool.slug}`} size="sm" variant="primary" className="w-full">
                Open Tool
              </BrutalLinkButton>
            </BrutalCard>
          ))}
        </div>
      )}
    </div>
  );
}

export function SettingsPage() {
  const { theme, toggleTheme, recent, favorites, clearHistory, clearFavorites } = useStudio();
  const [importNote, setImportNote] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const exportBackup = () => {
    const payload = JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        theme,
        favorites,
        recent,
      },
      null,
      2
    );
    downloadText(payload, 'quickmate-preferences.json', 'application/json');
  };

  const handleImport = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as {
        theme?: 'light' | 'dark';
        favorites?: string[];
        recent?: string[];
      };
      if (parsed.theme === 'light' || parsed.theme === 'dark') {
        localStorage.setItem('kinetikkit_theme', parsed.theme);
      }
      if (Array.isArray(parsed.favorites)) {
        localStorage.setItem('kinetikkit_favorites', JSON.stringify(parsed.favorites));
      }
      if (Array.isArray(parsed.recent)) {
        localStorage.setItem('kinetikkit_recent', JSON.stringify(parsed.recent));
      }
      setImportNote('Preferences restored. Reloading workspace...');
      setTimeout(() => window.location.reload(), 350);
    } catch {
      setImportNote('Invalid backup file. Please choose a valid QuickMate JSON backup.');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] pb-5 space-y-1">
        <h1 className="font-display text-3xl font-extrabold">Settings & Local Storage</h1>
        <p className="text-sm text-[#52524E] dark:text-[#A1A19A]">
          Manage your appearance, offline app installation, and browser-local preferences.
        </p>
      </div>

      <BrutalCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-base">Appearance Theme</h2>
          <p className="text-xs text-[#52524E] dark:text-[#A1A19A] mt-0.5">
            Current mode: <strong className="capitalize">{theme}</strong> Minimal Brutalism
          </p>
        </div>
        <BrutalButton
          variant="primary"
          icon={theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          onClick={toggleTheme}
        >
          Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
        </BrutalButton>
      </BrutalCard>

      <BrutalCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-base">Offline App Installation</h2>
          <p className="text-xs text-[#52524E] dark:text-[#A1A19A] mt-0.5">
            Install on desktop or mobile to run all {TOOLS.length} tools offline with zero internet.
          </p>
        </div>
        <PWAInstallButton />
      </BrutalCard>

      <BrutalCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-base">Browser Storage Data</h2>
          <div className="flex items-center gap-2">
            <BrutalButton size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={exportBackup}>
              Export Backup
            </BrutalButton>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImport(f);
                e.target.value = '';
              }}
            />
            <BrutalButton size="sm" icon={<Upload className="w-3.5 h-3.5" />} onClick={() => fileRef.current?.click()}>
              Import Backup
            </BrutalButton>
          </div>
        </div>
        {importNote && (
          <p className="text-xs font-mono text-[#FF3B1D]" role="status">
            {importNote}
          </p>
        )}
        <div className="divide-y divide-[#0A0A0A]/15 dark:divide-[#2E2E34] text-sm">
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <p className="font-medium">Recent Tool History</p>
              <p className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A]">{recent.length} entries stored locally</p>
            </div>
            <BrutalButton size="sm" variant="danger" disabled={recent.length === 0} onClick={clearHistory}>
              Clear
            </BrutalButton>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <p className="font-medium">Pinned Favorites</p>
              <p className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A]">{favorites.length} tools pinned</p>
            </div>
            <BrutalButton size="sm" variant="danger" disabled={favorites.length === 0} onClick={clearFavorites}>
              Clear
            </BrutalButton>
          </div>
        </div>
      </BrutalCard>

      <BrutalCard subtle className="space-y-2 text-xs text-[#52524E] dark:text-[#A1A19A]">
        <h2 className="font-display font-bold text-sm text-[#0A0A0A] dark:text-[#F4F4F0]">
          Zero-Upload Architecture
        </h2>
        <p className="leading-relaxed">
          All {TOOLS.length} tools in QuickMate execute exclusively in your browser tab using Canvas, pdf-lib, JSZip, Web Crypto, and Web Audio APIs. Files and text never leave your machine.
        </p>
      </BrutalCard>
    </div>
  );
}

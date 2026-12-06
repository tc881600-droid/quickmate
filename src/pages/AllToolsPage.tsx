import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search, Star } from 'lucide-react';
import { CATEGORIES, CategoryId, TOOLS } from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { ToolIcon } from '../components/ui/ToolIcon';

export function AllToolsPage() {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategoryId>('all');
  const { isFavorite } = useStudio();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      if (selectedCategory !== 'all' && tool.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [query, selectedCategory]);

  return (
    <div className="space-y-6">
      <div className="border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] pb-5 space-y-2">
        <div className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A]">
          Complete Directory · {TOOLS.length} Local Tools
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
          All Browser-Local Tools
        </h1>
        <p className="text-sm text-[#52524E] dark:text-[#A1A19A] max-w-2xl">
          Every utility opens on its own full workspace page with real-time editing, preview, and zero server uploads.
        </p>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#52524E] dark:text-[#A1A19A]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by tool name, format, or keyword..."
            aria-label="Filter tools"
            className="w-full min-h-[42px] pl-10 pr-4 py-2 text-sm rounded-[8px] bg-white dark:bg-[#141416] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] focus:border-[#FF3B1D]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={[
              'px-3 py-1.5 text-xs font-semibold border-[1.5px] rounded-[8px] cursor-pointer whitespace-nowrap transition-colors',
              selectedCategory === 'all'
                ? 'bg-[#0A0A0A] text-[#F5F4F0] border-[#0A0A0A] dark:bg-[#F4F4F0] dark:text-[#0B0B0C] dark:border-[#F4F4F0]'
                : 'bg-white dark:bg-[#141416] text-[#0A0A0A] dark:text-[#F4F4F0] border-[#0A0A0A]/30 dark:border-[#2E2E34] hover:border-[#0A0A0A]',
            ].join(' ')}
          >
            All ({TOOLS.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={[
                'px-3 py-1.5 text-xs font-semibold border-[1.5px] rounded-[8px] cursor-pointer whitespace-nowrap transition-colors',
                selectedCategory === cat.id
                  ? 'bg-[#FF3B1D] text-white border-[#0A0A0A] dark:border-[#FF3B1D]'
                  : 'bg-white dark:bg-[#141416] text-[#0A0A0A] dark:text-[#F4F4F0] border-[#0A0A0A]/30 dark:border-[#2E2E34] hover:border-[#0A0A0A]',
              ].join(' ')}
            >
              {cat.index} {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Filtered Tool Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 text-center border-[1.5px] rounded-[10px] border-[#0A0A0A] dark:border-[#2E2E34] bg-white dark:bg-[#141416] space-y-3">
          <p className="font-display font-bold text-lg">No tools match &ldquo;{query}&rdquo;</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('all');
            }}
            className="text-xs font-mono text-[#FF3B1D] underline cursor-pointer"
          >
            Reset search and filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((tool) => {
            const cat = CATEGORIES.find((c) => c.id === tool.category);
            return (
              <Link
                key={tool.slug}
                to={`/tools/${tool.slug}`}
                className="group p-5 bg-white dark:bg-[#141416] border-[1.5px] rounded-[10px] border-[#0A0A0A] dark:border-[#2E2E34] brutal-shadow brutal-interactive flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <ToolIcon slug={tool.slug} size="md" />
                    <div className="flex items-center gap-2 font-mono text-xs text-[#52524E] dark:text-[#A1A19A]">
                      <span>
                        {cat?.index} · {cat?.name}
                      </span>
                      {isFavorite(tool.slug) && <Star className="w-3.5 h-3.5 fill-current text-[#FF3B1D]" />}
                    </div>
                  </div>
                  <h2 className="font-display font-bold text-lg group-hover:text-[#FF3B1D] transition-colors">
                    {tool.name}
                  </h2>
                  <p className="text-xs leading-relaxed text-[#52524E] dark:text-[#A1A19A]">
                    {tool.description}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#0A0A0A]/10 dark:border-[#2E2E34] font-mono text-xs font-semibold">
                  <span>Open Workspace</span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

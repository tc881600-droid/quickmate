import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Search, X } from 'lucide-react';
import { CATEGORIES, TOOLS } from '../../data/catalog';
import { useStudio } from '../../context/StudioContext';
import { ToolIcon } from './ToolIcon';

export function CommandPalette() {
  const { commandOpen, setCommandOpen } = useStudio();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TOOLS.slice(0, 10);
    return TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.shortName.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.toLowerCase().includes(q))
    ).slice(0, 12);
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (commandOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [commandOpen]);

  const handleSelect = (slug: string) => {
    setCommandOpen(false);
    navigate(`/tools/${slug}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setCommandOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      handleSelect(results[activeIndex].slug);
    }
  };

  return (
    <AnimatePresence>
      {commandOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Search tools"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setCommandOpen(false)}
            className="fixed inset-0 bg-[#0A0A0A]/55"
          />

          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onKeyDown={handleKeyDown}
            className="relative z-10 w-full max-w-xl bg-white dark:bg-[#141416] border-[1.5px] rounded-[10px] border-[#0A0A0A] dark:border-[#3E3E47] brutal-shadow overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34]">
              <Search className="w-4 h-4 text-[#52524E] dark:text-[#A1A19A] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tools, formats, or categories..."
                aria-label="Search tools"
                className="w-full bg-transparent text-sm text-[#0A0A0A] dark:text-[#F4F4F0] placeholder:text-[#787872] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                aria-label="Close search"
                className="p-1.5 text-[#52524E] dark:text-[#A1A19A] hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[56vh] overflow-y-auto divide-y divide-[#0A0A0A]/10 dark:divide-[#2E2E34]">
              {results.length === 0 ? (
                <div className="p-6 text-center text-sm text-[#52524E] dark:text-[#A1A19A]">
                  No tools match &ldquo;{query}&rdquo;.
                </div>
              ) : (
                results.map((tool, idx) => {
                  const cat = CATEGORIES.find((c) => c.id === tool.category);
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={tool.slug}
                      type="button"
                      onClick={() => handleSelect(tool.slug)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={[
                        'w-full px-4 py-3 text-left flex items-center justify-between gap-4 cursor-pointer transition-colors duration-100',
                        isActive
                          ? 'bg-[#0A0A0A] text-[#F5F4F0] dark:bg-[#F4F4F0] dark:text-[#0B0B0C]'
                          : 'text-[#0A0A0A] dark:text-[#F4F4F0] hover:bg-[#EAE8E1] dark:hover:bg-[#1C1C20]',
                      ].join(' ')}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ToolIcon
                          slug={tool.slug}
                          size="sm"
                          className={isActive ? 'bg-white/15 border-current text-current dark:bg-black/10' : ''}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs opacity-75 font-mono">
                            <span>{cat?.index}</span>
                            <span>/</span>
                            <span>{cat?.name}</span>
                          </div>
                          <div className="font-display font-bold text-sm truncate mt-0.5">
                            {tool.name}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 shrink-0 opacity-75" />
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-4 py-2 bg-[#F5F4F0] dark:bg-[#0B0B0C] border-t-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] flex items-center justify-between text-[11px] font-mono text-[#52524E] dark:text-[#A1A19A]">
              <span>↑↓ Navigate · Enter Open · Esc Close</span>
              <span>{TOOLS.length} local tools</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

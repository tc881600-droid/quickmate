import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Star } from 'lucide-react';
import { CATEGORIES, getCategoryById, getToolsByCategory } from '../data/catalog';
import { useStudio } from '../context/StudioContext';
import { CategoryIcon, ToolIcon } from '../components/ui/ToolIcon';

export function CategoryPage() {
  const { categoryId } = useParams();
  const category = getCategoryById(categoryId);
  const { isFavorite } = useStudio();

  if (!category) {
    return (
      <div className="p-10 border-[1.5px] rounded-[10px] border-[#0A0A0A] dark:border-[#2E2E34] bg-white dark:bg-[#141416] space-y-3">
        <h1 className="font-display text-2xl font-bold">Category not found</h1>
        <Link to="/tools" className="text-sm font-mono text-[#FF3B1D] underline">
          Browse all tools →
        </Link>
      </div>
    );
  }

  const tools = getToolsByCategory(category.id);

  return (
    <div className="space-y-8">
      <div className="border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] pb-5 space-y-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#52524E] dark:text-[#A1A19A] hover:text-[#0A0A0A] dark:hover:text-[#F4F4F0]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Dashboard
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <CategoryIcon categoryId={category.id} size="md" />
          <span className="font-mono text-sm font-bold text-[#FF3B1D]">{category.index}</span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">{category.name}</h1>
          <span className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A]">
            · {tools.length} {tools.length === 1 ? 'tool' : 'tools'}
          </span>
        </div>

        <p className="text-sm text-[#52524E] dark:text-[#A1A19A] max-w-2xl">{category.description}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {tools.map((tool, idx) => (
          <Link
            key={tool.slug}
            to={`/tools/${tool.slug}`}
            className="group p-6 bg-white dark:bg-[#141416] border-[1.5px] rounded-[10px] border-[#0A0A0A] dark:border-[#2E2E34] brutal-shadow brutal-interactive flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <ToolIcon slug={tool.slug} size="md" />
                <div className="flex items-center gap-2 font-mono text-xs text-[#52524E] dark:text-[#A1A19A]">
                  <span>{String(idx + 1).padStart(2, '0')}</span>
                  {isFavorite(tool.slug) && <Star className="w-3.5 h-3.5 fill-current text-[#FF3B1D]" />}
                </div>
              </div>
              <h2 className="font-display font-bold text-xl group-hover:text-[#FF3B1D] transition-colors">
                {tool.name}
              </h2>
              <p className="text-sm leading-relaxed text-[#52524E] dark:text-[#A1A19A]">{tool.description}</p>
            </div>
            <div className="pt-3 border-t border-[#0A0A0A]/10 dark:border-[#2E2E34] flex items-center justify-between font-mono text-xs font-semibold">
              <span>Launch Tool</span>
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </Link>
        ))}
      </div>

      {/* Sibling Categories Quick Switch */}
      <div className="pt-6 border-t-[1.5px] border-[#0A0A0A]/15 dark:border-[#2E2E34] space-y-3">
        <span className="font-mono text-xs text-[#52524E] dark:text-[#A1A19A] block">Jump to another category</span>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.filter((c) => c.id !== category.id).map((c) => (
            <Link
              key={c.id}
              to={`/category/${c.id}`}
              className="px-3 py-1.5 text-xs font-mono rounded-[8px] border border-[#0A0A0A]/25 dark:border-[#2E2E34] bg-white dark:bg-[#141416] hover:border-[#FF3B1D] transition-colors"
            >
              {c.index} {c.name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Star } from 'lucide-react';
import { getCategoryById, ToolMeta } from '../../data/catalog';
import { useStudio } from '../../context/StudioContext';
import { BrutalButton } from './BrutalButton';
import { ToolIcon } from './ToolIcon';
import { usePageSeo } from '../../utils/seo';

interface ToolWorkspaceLayoutProps {
  tool: ToolMeta;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function ToolWorkspaceLayout({ tool, actions, children }: ToolWorkspaceLayoutProps) {
  const { isFavorite, toggleFavorite, recordRecent } = useStudio();
  const category = getCategoryById(tool.category);
  const starred = isFavorite(tool.slug);

  usePageSeo({
    title: tool.name,
    description: `${tool.description} Free and 100% browser-local with zero uploads.`,
  });

  useEffect(() => {
    recordRecent(tool.slug);
  }, [tool.slug, recordRecent]);

  return (
    <div className="space-y-6">
      <div className="border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] pb-5 no-print">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#52524E] dark:text-[#A1A19A] mb-3">
          <Link
            to="/"
            className="hover:text-[#0A0A0A] dark:hover:text-[#F4F4F0] transition-colors inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </Link>
          <span aria-hidden="true">/</span>
          {category && (
            <>
              <Link
                to={`/category/${category.id}`}
                className="hover:text-[#0A0A0A] dark:hover:text-[#F4F4F0] transition-colors"
              >
                {category.index} {category.name}
              </Link>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span className="text-[#0A0A0A] dark:text-[#F4F4F0] font-medium">{tool.shortName}</span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <ToolIcon slug={tool.slug} size="lg" className="mt-0.5" />
            <div className="space-y-1.5 min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A] dark:text-[#F4F4F0]">
                {tool.name}
              </h1>
              <p className="text-sm text-[#52524E] dark:text-[#A1A19A] max-w-2xl">
                {tool.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {actions}
            <BrutalButton
              variant={starred ? 'accent' : 'secondary'}
              size="sm"
              onClick={() => toggleFavorite(tool.slug)}
              aria-label={starred ? `Remove ${tool.name} from favorites` : `Add ${tool.name} to favorites`}
              icon={<Star className={`w-3.5 h-3.5 ${starred ? 'fill-current' : ''}`} />}
            >
              {starred ? 'Pinned' : 'Favorite'}
            </BrutalButton>
          </div>
        </div>
      </div>

      <div className="min-w-0">{children}</div>
    </div>
  );
}

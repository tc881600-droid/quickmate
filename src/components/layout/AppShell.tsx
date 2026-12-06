import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Clock,
  Grid2x2,
  Home,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Star,
  Sun,
  X,
} from 'lucide-react';
import { CATEGORIES, getCategoryById, getToolBySlug, getToolsByCategory, TOOLS } from '../../data/catalog';
import { useStudio } from '../../context/StudioContext';
import { CommandPalette } from '../ui/CommandPalette';
import { BrandLogo } from '../ui/BrandLogo';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme, favorites, setCommandOpen } = useStudio();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  const currentBreadcrumb = (() => {
    const p = location.pathname;
    if (p === '/') return 'Dashboard';
    if (p === '/tools') return 'All Tools';
    if (p === '/recent') return 'Recent';
    if (p === '/favorites') return 'Favorites';
    if (p === '/settings') return 'Settings';
    if (p.startsWith('/category/')) {
      const cat = getCategoryById(p.replace('/category/', ''));
      return cat ? `${cat.index} ${cat.name}` : 'Category';
    }
    if (p.startsWith('/tools/')) {
      const tool = getToolBySlug(p.replace('/tools/', ''));
      return tool ? tool.shortName : 'Tool';
    }
    return 'Workspace';
  })();

  const renderNavContent = (compact = false) => (
    <div className="flex flex-col h-full">
      <div className="px-4 h-14 flex items-center justify-between border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] shrink-0">
        <Link
          to="/"
          className="font-display font-extrabold text-lg tracking-tight text-[#0A0A0A] dark:text-[#F4F4F0] whitespace-nowrap shrink-0 flex items-center gap-2"
        >
          <BrandLogo size={26} />
          {!compact && <span>QuickMate</span>}
        </Link>
        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex p-1.5 rounded-[8px] text-[#52524E] dark:text-[#A1A19A] hover:text-[#0A0A0A] dark:hover:text-[#F4F4F0] cursor-pointer"
        >
          {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      {!compact && (
        <div className="p-3 border-b-[1.5px] border-[#0A0A0A]/15 dark:border-[#2E2E34]">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs rounded-[8px] bg-white dark:bg-[#0F0F12] text-[#52524E] dark:text-[#A1A19A] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] hover:border-[#FF3B1D] cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span>Search {TOOLS.length} tools</span>
            </span>
            <kbd className="font-mono text-[11px] text-[#0A0A0A] dark:text-[#F4F4F0]">⌘K</kbd>
          </button>
        </div>
      )}

      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto py-3 px-2 space-y-5">
        <div className="space-y-0.5">
          {[
            { to: '/', label: 'Home', icon: Home, end: true },
            { to: '/tools', label: 'All Tools', icon: Grid2x2, end: true },
            { to: '/recent', label: 'Recent', icon: Clock, end: true },
            { to: '/favorites', label: `Favorites${favorites.length ? ` (${favorites.length})` : ''}`, icon: Star, end: true },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-2.5 px-2.5 py-2 text-sm font-medium rounded-[8px] transition-colors whitespace-nowrap',
                    isActive
                      ? 'bg-[#0A0A0A] text-[#F5F4F0] dark:bg-[#F4F4F0] dark:text-[#0B0B0C]'
                      : 'text-[#0A0A0A] dark:text-[#F4F4F0] hover:bg-[#EAE8E1] dark:hover:bg-[#1C1C20]',
                  ].join(' ')
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!compact && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </div>

        <div className="space-y-1">
          {!compact && (
            <div className="px-2.5 pb-1 text-[11px] font-mono text-[#52524E] dark:text-[#A1A19A]">
              12 Categories
            </div>
          )}
          <div className="space-y-0.5">
            {CATEGORIES.map((cat) => {
              const count = getToolsByCategory(cat.id).length;
              const activeToolCategory = location.pathname.startsWith('/tools/')
                ? getToolBySlug(location.pathname.replace('/tools/', ''))?.category
                : undefined;
              return (
                <NavLink
                  key={cat.id}
                  to={`/category/${cat.id}`}
                  title={`${cat.index} ${cat.name}`}
                  className={({ isActive }) =>
                    [
                      'flex items-center justify-between gap-2 px-2.5 py-1.5 text-sm rounded-[8px] transition-colors whitespace-nowrap',
                      isActive || activeToolCategory === cat.id
                        ? 'bg-[#FF3B1D] text-white font-semibold'
                        : 'text-[#0A0A0A] dark:text-[#F4F4F0] hover:bg-[#EAE8E1] dark:hover:bg-[#1C1C20]',
                    ].join(' ')
                  }
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs opacity-70 shrink-0">{cat.index}</span>
                    {!compact && <span className="truncate">{cat.name}</span>}
                  </span>
                  {!compact && (
                    <span className="font-mono text-xs opacity-65 tabular-nums shrink-0">{count}</span>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="p-2 border-t-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] shrink-0">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            [
              'flex items-center gap-2.5 px-2.5 py-2 text-sm font-medium rounded-[8px] transition-colors whitespace-nowrap',
              isActive
                ? 'bg-[#0A0A0A] text-[#F5F4F0] dark:bg-[#F4F4F0] dark:text-[#0B0B0C]'
                : 'text-[#0A0A0A] dark:text-[#F4F4F0] hover:bg-[#EAE8E1] dark:hover:bg-[#1C1C20]',
            ].join(' ')
          }
        >
          <Settings className="w-4 h-4 shrink-0" />
          {!compact && <span>Settings</span>}
        </NavLink>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F4F0] text-[#0A0A0A] dark:bg-[#0B0B0C] dark:text-[#F4F4F0]">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Main navigation"
        className={[
          'hidden lg:flex flex-col shrink-0 border-r-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] bg-[#F5F4F0] dark:bg-[#0E0E10] sticky top-0 h-screen no-print',
          sidebarCollapsed ? 'w-16' : 'w-64',
        ].join(' ')}
      >
        {renderNavContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden no-print" role="dialog" aria-modal="true" aria-label="Mobile navigation">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#0A0A0A]/60"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-[#F5F4F0] dark:bg-[#0E0E10] border-r-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] z-10 flex flex-col"
            >
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-3 right-3 p-2 text-[#0A0A0A] dark:text-[#F4F4F0] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              {renderNavContent(false)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Strict Single-Row Compact Top Header (56px <= 15% mobile sticky cap) */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] bg-[#F5F4F0]/95 dark:bg-[#0B0B0C]/95 backdrop-blur-sm no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#0A0A0A] dark:text-[#F4F4F0] cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link
              to="/"
              className="lg:hidden font-display font-extrabold text-base tracking-tight whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <BrandLogo size={22} />
              <span>QuickMate</span>
            </Link>
            <span className="hidden lg:inline-block font-mono text-xs text-[#52524E] dark:text-[#A1A19A] truncate">
              {currentBreadcrumb}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Search tools"
              className="inline-flex items-center gap-2 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-[8px] bg-white dark:bg-[#141416] text-[#0A0A0A] dark:text-[#F4F4F0] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] hover:border-[#FF3B1D] cursor-pointer whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="font-mono text-[11px] opacity-70">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-[8px] bg-white dark:bg-[#141416] text-[#0A0A0A] dark:text-[#F4F4F0] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] hover:bg-[#0A0A0A] hover:text-white dark:hover:bg-[#F4F4F0] dark:hover:text-[#0B0B0C] cursor-pointer transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main id="main-content" className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 min-w-0">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </main>

        <footer className="border-t-[1.5px] border-[#0A0A0A] dark:border-[#2E2E34] px-4 sm:px-6 lg:px-8 py-5 text-xs text-[#52524E] dark:text-[#A1A19A] no-print">
          <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <strong className="text-[#0A0A0A] dark:text-[#F4F4F0] font-display">QuickMate</strong>
              <span className="mx-2">·</span>
              <span>{TOOLS.length} browser-local tools across 12 categories. Zero uploads, zero sign-up.</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/tools" className="hover:text-[#0A0A0A] dark:hover:text-[#F4F4F0]">All Tools</Link>
              <Link to="/favorites" className="hover:text-[#0A0A0A] dark:hover:text-[#F4F4F0]">Favorites</Link>
              <Link to="/settings" className="hover:text-[#0A0A0A] dark:hover:text-[#F4F4F0]">Settings</Link>
            </div>
          </div>
        </footer>
      </div>

      <CommandPalette />
    </div>
  );
}

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface StudioContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  favorites: string[];
  toggleFavorite: (slug: string) => void;
  isFavorite: (slug: string) => boolean;
  recent: string[];
  recordRecent: (slug: string) => void;
  clearHistory: () => void;
  clearFavorites: () => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  droppedFile: File | null;
  setDroppedFile: (file: File | null) => void;
  consumeDroppedFile: () => File | null;
}

const StudioContext = createContext<StudioContextValue | null>(null);

const STORAGE_KEYS = {
  theme: 'kinetikkit_theme',
  favorites: 'kinetikkit_favorites',
  recent: 'kinetikkit_recent',
};

function readStorageArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  const [favorites, setFavorites] = useState<string[]>(() => readStorageArray(STORAGE_KEYS.favorites));
  const [recent, setRecent] = useState<string[]>(() => readStorageArray(STORAGE_KEYS.recent));
  const [commandOpen, setCommandOpen] = useState(false);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const toggleFavorite = useCallback((slug: string) => {
    setFavorites((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [slug, ...prev];
      try {
        localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const isFavorite = useCallback((slug: string) => favorites.includes(slug), [favorites]);

  const recordRecent = useCallback((slug: string) => {
    setRecent((prev) => {
      const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 24);
      try {
        localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setRecent([]);
    try {
      localStorage.removeItem(STORAGE_KEYS.recent);
    } catch {
      // ignore
    }
  }, []);

  const clearFavorites = useCallback(() => {
    setFavorites([]);
    try {
      localStorage.removeItem(STORAGE_KEYS.favorites);
    } catch {
      // ignore
    }
  }, []);

  const consumeDroppedFile = useCallback(() => {
    const current = droppedFile;
    if (current) setDroppedFile(null);
    return current;
  }, [droppedFile]);

  return (
    <StudioContext.Provider
      value={{
        theme,
        toggleTheme,
        favorites,
        toggleFavorite,
        isFavorite,
        recent,
        recordRecent,
        clearHistory,
        clearFavorites,
        commandOpen,
        setCommandOpen,
        droppedFile,
        setDroppedFile,
        consumeDroppedFile,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}

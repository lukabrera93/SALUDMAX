import {useCallback, useEffect, useState} from 'react';
import type {ThemeMode} from '../types/dental';

const THEME_KEY = 'dental_theme_mode';

function resolveDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // Ignore
    }
    return 'system';
  });

  const [isDark, setIsDark] = useState<boolean>(() => resolveDark(mode));

  useEffect(() => {
    const apply = () => {
      const dark = resolveDark(mode);
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    };

    apply();
    try {
      localStorage.setItem(THEME_KEY, mode);
    } catch {
      // Ignore
    }

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => {
      if (mode === 'system') apply();
    };
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, [mode]);

  const toggleDark = useCallback(() => {
    setMode((prev) => {
      const currentlyDark = resolveDark(prev);
      return currentlyDark ? 'light' : 'dark';
    });
  }, []);

  return {mode, setMode, isDark, toggleDark};
}

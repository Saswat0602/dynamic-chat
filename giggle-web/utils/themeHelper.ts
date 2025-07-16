import { useEffect, useState } from 'react';

export function useThemeMode(): 'light' | 'dark' {
  const [mode, setMode] = useState<'light' | 'dark'>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const matcher = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setMode(matcher.matches ? 'dark' : 'light');
    matcher.addEventListener('change', onChange);
    return () => matcher.removeEventListener('change', onChange);
  }, []);

  return mode;
}

/**
 * getCssVar - Helper to get a CSS variable value from :root
 * @param {string} name - The CSS variable name (e.g. '--primary')
 * @param {string} fallback - Fallback value if the variable is not found
 * @returns {string} The value of the CSS variable or fallback
 */
export function getCssVar(name: string, fallback = ''): string {
  if (typeof window === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}


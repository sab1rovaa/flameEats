import { useState, useEffect, useCallback } from 'react';

export function useRouter() {
  const getPath = () => {
    const hash = window.location.hash;
    return hash ? hash.slice(1) : '/';
  };

  const [path, setPath] = useState(getPath);

  useEffect(() => {
    const handler = () => setPath(getPath());
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);

  const navigate = useCallback((to: string) => {
    window.location.hash = to;
  }, []);

  const getParam = (segment: string, index: number): string | null => {
    const parts = path.split('/').filter(Boolean);
    const segParts = segment.split('/').filter(Boolean);
    if (parts.length !== segParts.length) return null;
    for (let i = 0; i < segParts.length; i++) {
      if (segParts[i] !== ':param' && segParts[i] !== parts[i]) return null;
    }
    const paramIdx = segParts.findIndex(s => s === ':param');
    return paramIdx >= 0 ? parts[paramIdx + index] : null;
  };

  const matchRoute = (pattern: string): Record<string, string> | null => {
    const patternParts = pattern.split('/').filter(Boolean);
    const pathParts = path.split('/').filter(Boolean);
    if (patternParts.length !== pathParts.length) return null;
    const params: Record<string, string> = {};
    for (let i = 0; i < patternParts.length; i++) {
      if (patternParts[i].startsWith(':')) {
        params[patternParts[i].slice(1)] = pathParts[i];
      } else if (patternParts[i] !== pathParts[i]) {
        return null;
      }
    }
    return params;
  };

  return { path, navigate, matchRoute, getParam };
}

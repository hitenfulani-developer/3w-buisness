import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

/** Dark (default, like TaskPlanet) / light theme, persisted in localStorage. */
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('social_theme') || 'dark');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0b1120' : '#f1f5fb');
    localStorage.setItem('social_theme', theme);
  }, [theme]);

  const toggle = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

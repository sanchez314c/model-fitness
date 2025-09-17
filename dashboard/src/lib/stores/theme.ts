/**
 * Theme store for managing light/dark mode preference.
 * Persists to localStorage and applies theme to document.
 */

import { browser } from '$app/environment';
import { writable } from 'svelte/store';

const THEME_KEY = 'model-fitness-theme';
const DEFAULT_THEME: Theme = 'dark';

export type Theme = 'light' | 'dark';

/**
 * Get the initial theme from localStorage or system preference.
 */
function getInitialTheme(): Theme {
  if (!browser) return DEFAULT_THEME;

  // Check localStorage first
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'light' || stored === 'dark') {
    return stored;
  }

  // Fall back to system preference
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }

  return DEFAULT_THEME;
}

/**
 * Apply theme to document element.
 */
function applyTheme(theme: Theme): void {
  if (!browser) return;

  const root = document.documentElement;
  if (theme === 'light') {
    root.setAttribute('data-theme', 'light');
  } else {
    root.removeAttribute('data-theme');
  }
}

// Create the theme store using standard Svelte writable
function createThemeStore() {
  const initialTheme = getInitialTheme();
  const { subscribe, set, update } = writable<Theme>(initialTheme);

  // Apply initial theme on client
  if (browser) {
    applyTheme(initialTheme);

    // Listen for system theme changes (only if no manual preference stored)
    const mediaQuery = window.matchMedia('(prefers-color-scheme: light)');
    mediaQuery.addEventListener('change', (e) => {
      if (!localStorage.getItem(THEME_KEY)) {
        const newTheme = e.matches ? 'light' : 'dark';
        set(newTheme);
        applyTheme(newTheme);
      }
    });
  }

  return {
    subscribe,
    set(value: Theme) {
      set(value);
      if (browser) {
        localStorage.setItem(THEME_KEY, value);
        applyTheme(value);
      }
    },
    update(fn: (value: Theme) => Theme) {
      update(value => {
        const newTheme = fn(value);
        if (browser) {
          localStorage.setItem(THEME_KEY, newTheme);
          applyTheme(newTheme);
        }
        return newTheme;
      });
    },
    toggle() {
      update(current => {
        const newTheme = current === 'dark' ? 'light' : 'dark';
        if (browser) {
          localStorage.setItem(THEME_KEY, newTheme);
          applyTheme(newTheme);
        }
        return newTheme;
      });
    },
    getTheme(): Theme {
      let value: Theme = DEFAULT_THEME;
      subscribe(v => value = v)();
      return value;
    },
    isDark(): boolean {
      let value: Theme = DEFAULT_THEME;
      subscribe(v => value = v)();
      return value === 'dark';
    },
    isLight(): boolean {
      let value: Theme = DEFAULT_THEME;
      subscribe(v => value = v)();
      return value === 'light';
    }
  };
}

export const theme = createThemeStore();

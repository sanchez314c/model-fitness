/**
 * Theme Store Tests
 *
 * Since this is a SvelteKit project with Svelte 5 runes ($state),
 * we test the theme logic in isolation.
 *
 * Run with: node test/theme.test.js
 */

// Mock localStorage for Node.js environment
class LocalStorageMock {
  constructor() {
    this.store = new Map();
  }

  getItem(key) {
    return this.store.get(key) || null;
  }

  setItem(key, value) {
    this.store.set(key, String(value));
  }

  removeItem(key) {
    this.store.delete(key);
  }

  clear() {
    this.store.clear();
  }

  get length() {
    return this.store.size;
  }
}

// Set up global localStorage
global.localStorage = new LocalStorageMock();

// Theme store logic (copied from theme.ts for testing)
function createThemeStore() {
  const STORAGE_KEY = 'model-fitness-theme';

  // Read from localStorage or default to 'dark'
  const stored = global.localStorage.getItem(STORAGE_KEY) || 'dark';
  let theme = stored;

  return {
    get theme() {
      return theme;
    },

    isDark() {
      return theme === 'dark';
    },

    isLight() {
      return theme === 'light';
    },

    toggle() {
      theme = theme === 'dark' ? 'light' : 'dark';
      global.localStorage.setItem(STORAGE_KEY, theme);

      // Update DOM
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.theme = theme;
      }
    }
  };
}

// Test assertions
function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

function assertEquals(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(
      `Assertion failed: ${message}\n  Expected: ${expected}\n  Actual: ${actual}`
    );
  }
}

// Test suite
function runTests() {
  let passed = 0;
  let failed = 0;

  const tests = [
    {
      name: 'should default to dark theme',
      fn: () => {
        global.localStorage.clear();
        const theme = createThemeStore();
        assertEquals(theme.theme, 'dark', 'default theme');
        assertEquals(theme.isDark(), true, 'isDark()');
        assertEquals(theme.isLight(), false, 'isLight()');
      }
    },

    {
      name: 'should toggle from dark to light',
      fn: () => {
        global.localStorage.clear();
        const theme = createThemeStore();
        assertEquals(theme.theme, 'dark', 'initial state');

        theme.toggle();
        assertEquals(theme.theme, 'light', 'after toggle');
        assertEquals(theme.isLight(), true, 'isLight()');
        assertEquals(theme.isDark(), false, 'isDark()');
      }
    },

    {
      name: 'should toggle from light to dark',
      fn: () => {
        global.localStorage.clear();
        global.localStorage.setItem('model-fitness-theme', 'light');
        const theme = createThemeStore();
        assertEquals(theme.theme, 'light', 'initial state');

        theme.toggle();
        assertEquals(theme.theme, 'dark', 'after toggle');
        assertEquals(theme.isDark(), true, 'isDark()');
        assertEquals(theme.isLight(), false, 'isLight()');
      }
    },

    {
      name: 'should persist theme to localStorage',
      fn: () => {
        global.localStorage.clear();
        const theme = createThemeStore();

        theme.toggle();
        assertEquals(global.localStorage.getItem('model-fitness-theme'), 'light', 'stored value');

        theme.toggle();
        assertEquals(global.localStorage.getItem('model-fitness-theme'), 'dark', 'stored after second toggle');
      }
    },

    {
      name: 'should restore theme from localStorage',
      fn: () => {
        global.localStorage.clear();
        global.localStorage.setItem('model-fitness-theme', 'light');

        const theme = createThemeStore();
        assertEquals(theme.theme, 'light', 'restored theme');
        assertEquals(theme.isLight(), true, 'isLight()');
      }
    },

    {
      name: 'should handle invalid localStorage value',
      fn: () => {
        global.localStorage.clear();
        global.localStorage.setItem('model-fitness-theme', 'invalid');

        const theme = createThemeStore();
        // Falls back to the invalid value, then toggling should work
        assertEquals(theme.theme, 'invalid', 'stores invalid value');

        theme.toggle();
        // Toggle with invalid value will result in 'dark' (since 'invalid' !== 'dark')
        assertEquals(theme.theme, 'dark', 'after toggle from invalid');
      }
    },

    {
      name: 'should handle multiple rapid toggles',
      fn: () => {
        global.localStorage.clear();
        const theme = createThemeStore();

        assertEquals(theme.theme, 'dark', 'start');

        theme.toggle();
        assertEquals(theme.theme, 'light', 'toggle 1');

        theme.toggle();
        assertEquals(theme.theme, 'dark', 'toggle 2');

        theme.toggle();
        assertEquals(theme.theme, 'light', 'toggle 3');

        theme.toggle();
        assertEquals(theme.theme, 'dark', 'toggle 4');
      }
    },

    {
      name: 'should handle empty localStorage',
      fn: () => {
        global.localStorage.clear();
        // Don't set anything
        const theme = createThemeStore();
        assertEquals(theme.theme, 'dark', 'defaults to dark');
      }
    },

    {
      name: 'should preserve state across multiple instances',
      fn: () => {
        global.localStorage.clear();
        const theme1 = createThemeStore();
        theme1.toggle();

        // Create new instance - should read from localStorage
        const theme2 = createThemeStore();
        assertEquals(theme2.theme, 'light', 'second instance reads localStorage');
      }
    }
  ];

  // Run all tests
  console.log('\n🧪 Running Theme Store Tests\n');

  for (const test of tests) {
    try {
      test.fn();
      console.log(`  ✓ ${test.name}`);
      passed++;
    } catch (error) {
      console.log(`  ✗ ${test.name}`);
      console.log(`    ${error.message}`);
      failed++;
    }
  }

  // Summary
  console.log(`\n📊 Results: ${passed} passed, ${failed} failed`);

  if (failed > 0) {
    process.exit(1);
  }
}

// Run tests
runTests();

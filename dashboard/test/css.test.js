/**
 * CSS Variables Test
 *
 * Validates that the theme CSS variables are correctly defined
 * in app.css for both dark and light themes.
 *
 * Run with: node test/css.test.js
 */

import { readFileSync } from 'fs';
import { join } from 'path';

// Read app.css
const cssPath = join(import.meta.dirname, '..', 'src', 'app.css');
let cssContent;

try {
  cssContent = readFileSync(cssPath, 'utf-8');
} catch (error) {
  console.error(`Failed to read app.css: ${error.message}`);
  process.exit(1);
}

// Test assertions
function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

function assertIncludes(haystack, needle, message) {
  if (!haystack.includes(needle)) {
    throw new Error(
      `Assertion failed: ${message}\n  Expected to find: "${needle}"\n  In: CSS file`
    );
  }
}

// Required CSS variables for both themes
const requiredVars = [
  '--bg-darkest',
  '--bg-card',
  '--bg-surface',
  '--border-accent',
  '--accent',
  '--accent-hover',
  '--text-primary',
  '--text-secondary',
  '--text-muted',
  '--success',
  '--warning',
  '--error',
  '--nav-bg',
  '--nav-border',
  '--table-hover',
  '--scrollbar-track',
  '--scrollbar-thumb',
  '--glass-bg',
  '--glass-border'
];

// Dark theme specific values
const darkThemeValues = {
  '--bg-darkest': '#0A0A0F',
  '--accent': '#00D4AA'
};

// Light theme specific values
const lightThemeValues = {
  '--bg-darkest': '#F8F9FC',
  '--accent': '#00B496'
};

function runTests() {
  let passed = 0;
  let failed = 0;

  const tests = [
    {
      name: 'should define dark theme :root block',
      fn: () => {
        assertIncludes(cssContent, ':root {', 'has :root block');
        assert(cssContent.includes('--bg-darkest: #0A0A0F'), 'has dark bg-darkest');
      }
    },

    {
      name: 'should define light theme data-theme attribute',
      fn: () => {
        assertIncludes(cssContent, ':root[data-theme="light"]', 'has light theme selector');
        assert(cssContent.includes('--bg-darkest: #F8F9FC'), 'has light bg-darkest');
      }
    },

    {
      name: 'should include all required CSS variables in dark theme',
      fn: () => {
        // Find the dark theme section (before :root[data-theme="light"])
        const darkThemeStart = cssContent.indexOf(':root {');
        const lightThemeStart = cssContent.indexOf(':root[data-theme="light"]');
        const darkThemeSection = cssContent.substring(darkThemeStart, lightThemeStart);

        for (const v of requiredVars) {
          assert(
            darkThemeSection.includes(v),
            `dark theme includes ${v}`
          );
        }
      }
    },

    {
      name: 'should include all required CSS variables in light theme',
      fn: () => {
        // Find the light theme section
        const lightThemeStart = cssContent.indexOf(':root[data-theme="light"]');
        const lightThemeSection = cssContent.substring(lightThemeStart);

        for (const v of requiredVars) {
          assert(
            lightThemeSection.includes(v),
            `light theme includes ${v}`
          );
        }
      }
    },

    {
      name: 'dark theme should have dark background',
      fn: () => {
        assert(
          cssContent.includes('--bg-darkest: #0A0A0F'),
          'dark theme has #0A0A0F background'
        );
      }
    },

    {
      name: 'dark theme should have teal accent',
      fn: () => {
        assert(
          cssContent.includes('--accent: #00D4AA'),
          'dark theme has #00D4AA accent'
        );
      }
    },

    {
      name: 'light theme should have light background',
      fn: () => {
        assert(
          cssContent.includes('--bg-darkest: #F8F9FC'),
          'light theme has #F8F9FC background'
        );
      }
    },

    {
      name: 'light theme should have darker teal accent',
      fn: () => {
        assert(
          cssContent.includes('--accent: #00B496'),
          'light theme has #00B496 accent'
        );
      }
    },

    {
      name: 'should define glass card styles',
      fn: () => {
        assert(cssContent.includes('.glass-card'), 'has .glass-card class');
        assert(cssContent.includes('backdrop-filter: blur'), 'has backdrop-filter');
      }
    },

    {
      name: 'should define scrollbar styles',
      fn: () => {
        assert(cssContent.includes('::-webkit-scrollbar'), 'has scrollbar styles');
        assert(cssContent.includes('--scrollbar-thumb'), 'uses scrollbar-thumb variable');
      }
    },

    {
      name: 'should define table styles',
      fn: () => {
        assert(cssContent.includes('table'), 'has table styles');
        assert(cssContent.includes('--table-hover'), 'uses table-hover variable');
      }
    },

    {
      name: 'should define skeleton loading animation',
      fn: () => {
        assert(cssContent.includes('.skeleton'), 'has skeleton class');
        assert(cssContent.includes('@keyframes shimmer'), 'has shimmer animation');
      }
    },

    {
      name: 'should define sidebar navigation styles',
      fn: () => {
        assert(cssContent.includes('.nav-link'), 'has nav-link class');
        assert(cssContent.includes('--nav-bg'), 'uses nav-bg variable');
        assert(cssContent.includes('--nav-border'), 'uses nav-border variable');
      }
    },

    {
      name: 'should define score color utilities',
      fn: () => {
        assert(cssContent.includes('.score-green'), 'has score-green class');
        assert(cssContent.includes('.score-yellow'), 'has score-yellow class');
        assert(cssContent.includes('.score-red'), 'has score-red class');
      }
    },

    {
      name: 'should define glass card hover styles',
      fn: () => {
        assert(cssContent.includes('.glass-card-hover'), 'has glass-card-hover class');
        assert(cssContent.includes(':hover'), 'has hover state');
      }
    },

    {
      name: 'should define theme toggle button styles',
      fn: () => {
        assert(cssContent.includes('.theme-toggle-bg'), 'has theme-toggle-bg class');
      }
    },

    {
      name: 'should use Tailwind CSS import',
      fn: () => {
        assert(cssContent.includes('@import "tailwindcss"'), 'imports Tailwind CSS');
      }
    }
  ];

  // Run all tests
  console.log('\n🎨 Running CSS Variables Tests\n');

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

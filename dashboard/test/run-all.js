/**
 * Dashboard Test Runner
 *
 * Runs all dashboard tests.
 *
 * Usage: node test/run-all.js
 */

import { execSync } from 'child_process';
import { join } from 'path';

const tests = [
  { name: 'Theme Store', file: 'test/theme.test.js' },
  { name: 'CSS Variables', file: 'test/css.test.js' }
];

let totalPassed = 0;
let totalFailed = 0;

console.log('\n🚀 Model Fitness Dashboard - Test Suite\n');
console.log('='.repeat(50));

for (const test of tests) {
  console.log(`\n📦 Running: ${test.name}`);
  console.log('-'.repeat(50));

  try {
    execSync(`node ${test.file}`, {
      cwd: join(import.meta.dirname, '..'),
      stdio: 'inherit'
    });
    totalPassed++;
  } catch (error) {
    totalFailed++;
    console.log(`  ❌ ${test.name} failed`);
  }
}

console.log('\n' + '='.repeat(50));
console.log(`\n📊 Final Results: ${totalPassed}/${tests.length} test suites passed`);

if (totalFailed > 0) {
  console.log(`\n❌ ${totalFailed} test suite(s) failed`);
  process.exit(1);
} else {
  console.log(`\n✅ All test suites passed!`);
}

/**
 * Test script for fetchAll.
 * Uses a simple local mock server to avoid external dependencies.
 * Runs the test 10 times to catch intermittent failures from race conditions.
 */

import http from 'http';
import { fetchAll, FetchResult } from './fetcher';

// Create a simple mock server that returns JSON
function createMockServer(): Promise<{ server: http.Server; port: number }> {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const id = req.url?.replace('/', '') || 'unknown';
      // Small random delay to simulate real network conditions
      const delay = Math.floor(Math.random() * 50) + 10;
      setTimeout(() => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ id, message: `Response from ${id}` }));
      }, delay);
    });

    server.listen(0, () => {
      const address = server.address();
      if (address && typeof address === 'object') {
        resolve({ server, port: address.port });
      }
    });
  });
}

async function runTest(port: number, testNum: number): Promise<boolean> {
  const urls = [
    `http://localhost:${port}/endpoint-a`,
    `http://localhost:${port}/endpoint-b`,
    `http://localhost:${port}/endpoint-c`,
  ];

  const results = await fetchAll(urls);

  if (results.length !== 3) {
    console.error(
      `  Test ${testNum} FAILED: Expected 3 results, got ${results.length}`
    );
    return false;
  }

  // Verify each result has data
  for (const result of results) {
    if (!result.data || result.status !== 200) {
      console.error(
        `  Test ${testNum} FAILED: Result missing data or wrong status`,
        result
      );
      return false;
    }
  }

  console.log(`  Test ${testNum} PASSED (${results.length} results)`);
  return true;
}

async function main() {
  const { server, port } = await createMockServer();
  console.log(`Mock server on port ${port}`);
  console.log('Running fetchAll test 10 times...\n');

  let passed = 0;
  let failed = 0;

  for (let i = 1; i <= 10; i++) {
    const success = await runTest(port, i);
    if (success) {
      passed++;
    } else {
      failed++;
    }
  }

  server.close();

  console.log(`\nResults: ${passed} passed, ${failed} failed out of 10`);

  if (failed > 0) {
    console.error('\nFAILED: fetchAll has an async bug causing empty results');
    process.exit(1);
  } else {
    console.log('\nALL TESTS PASSED');
    process.exit(0);
  }
}

main();

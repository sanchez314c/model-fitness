import { createHandler, processRequest, getListenerCount } from './src/handler';

async function runTest() {
  const results: string[] = [];
  const initialCount = getListenerCount();

  // Create 100 handlers and process requests
  for (let i = 0; i < 100; i++) {
    const handler = createHandler(`test-${i}`);
    processRequest(`test-${i}`, `data-${i}`);
    const result = await handler.handle(`data-${i}`);
    results.push(result);
  }

  const finalCount = getListenerCount();

  // After all handlers complete, listener count should be back to near initial
  // With the leak, it grows to 100+
  console.log(`Initial listeners: ${initialCount}`);
  console.log(`Final listeners: ${finalCount}`);
  console.log(`Requests processed: ${results.length}`);

  if (finalCount > initialCount + 10) {
    console.error(`FAIL: Listener leak detected! ${finalCount} listeners (started at ${initialCount})`);
    process.exit(1);
  }

  console.log('PASS: No listener leak detected');
  process.exit(0);
}

runTest().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});

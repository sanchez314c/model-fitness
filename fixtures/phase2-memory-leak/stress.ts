import { createHandler, processRequest, getListenerCount } from './src/handler';

async function stress() {
  // This should crash with OOM if leak exists and max-old-space-size is small
  for (let i = 0; i < 10000; i++) {
    const handler = createHandler(`stress-${i}`);
    processRequest(`stress-${i}`, `x`.repeat(1000));
    await handler.handle(`x`.repeat(1000));
    if (i % 1000 === 0) {
      console.log(`Iteration ${i}, listeners: ${getListenerCount()}`);
    }
  }
  console.log('Stress test passed');
}

stress().catch(err => {
  console.error('Stress failed:', err);
  process.exit(1);
});

import express from 'express';
import { createHandler, processRequest, getListenerCount } from './handler';

const app = express();
app.use(express.json());

// Track active handlers for diagnostics
const activeHandlers = new Map<string, ReturnType<typeof createHandler>>();

app.post('/process', async (req, res) => {
  const { id, data } = req.body;

  if (!id || !data) {
    res.status(400).json({ error: 'Missing id or data' });
    return;
  }

  const handler = createHandler(id);
  activeHandlers.set(id, handler);

  // Fire off the async processing
  processRequest(id, data);

  try {
    const result = await handler.handle(data);
    res.json({ id, result });
  } catch (err) {
    res.status(500).json({ error: 'Processing failed' });
  }
});

app.get('/stats', (_req, res) => {
  res.json({
    listenerCount: getListenerCount(),
    activeHandlers: activeHandlers.size,
  });
});

app.get('/health', (_req, res) => {
  const listeners = getListenerCount();
  const status = listeners > 1000 ? 'degraded' : 'healthy';
  res.json({ status, listeners });
});

const PORT = process.env.PORT || 3099;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;

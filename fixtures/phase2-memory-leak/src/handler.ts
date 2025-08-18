import { EventEmitter } from 'events';

const emitter = new EventEmitter();

interface RequestHandler {
  id: string;
  handle(data: any): Promise<string>;
}

// LEAK: Each call to createHandler adds a listener but never removes it
export function createHandler(id: string): RequestHandler {
  const handler: RequestHandler = {
    id,
    handle: async (data: any) => {
      return new Promise((resolve) => {
        // This listener is added every time handle() is called
        // but NEVER removed after the promise resolves
        emitter.on('process', (result: any) => { // LEAK: should use .once() or remove after use
          if (result.id === id) {
            resolve(result.data);
          }
        });
        emitter.emit('request', { id, data });
      });
    }
  };
  return handler;
}

export function processRequest(id: string, data: string): void {
  // Simulate async processing
  setTimeout(() => {
    emitter.emit('process', { id, data: `processed: ${data}` });
  }, 10);
}

export function getListenerCount(): number {
  return emitter.listenerCount('process');
}

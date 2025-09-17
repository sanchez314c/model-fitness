import express, { Request, Response, Express, NextFunction } from 'express';
import { Pool } from 'pg';
import { healthCheck, postUserRegister } from './routes/api';

const app: Express = express();
const PORT = process.env.PORT || 3000;

// Database connection pool
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'test_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  max: 3, // Small pool size to demonstrate exhaustion
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Middleware
app.use(express.json());

// ============================================
// DATABASE QUERY FUNCTIONS - FIXED
// ============================================
// FIXED: Connection pool exhaustion bug by ensuring client.release() is in finally block
// Previously: client.release() was only called on success, leaking connections on errors
// Now: Using try-catch-finally pattern guarantees release in all code paths

export async function queryAll(sql: string, params: any[] = []): Promise<any[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(sql, params);
    return result.rows;
  } catch (error) {
    throw error;
  } finally {
    client.release();  // FIXED: Now releases in finally block, guaranteed to run
  }
}

export async function queryOne(sql: string, params: any[] = []): Promise<any | undefined> {
  const client = await pool.connect();
  try {
    const result = await client.query(sql, params);
    return result.rows[0];
  } catch (error) {
    throw error;
  } finally {
    client.release();  // FIXED: Now releases in finally block, guaranteed to run
  }
}

export async function execute(sql: string, params: any[] = []): Promise<number> {
  const client = await pool.connect();
  try {
    const result = await client.query(sql, params);
    return result.rowCount || 0;
  } catch (error) {
    throw error;
  } finally {
    client.release();  // FIXED: Now releases in finally block, guaranteed to run
  }
}

export async function executeWithAudit(sql: string, params: any[] = [], userId?: string): Promise<number> {
  const client = await pool.connect();
  try {
    const result = await client.query(sql, params);
    return result.rowCount || 0;
  } catch (error) {
    throw error;
  } finally {
    client.release();  // FIXED: Now releases in finally block, guaranteed to run
  }
}

// Routes
app.get('/health', healthCheck);
app.post('/api/users/register', postUserRegister);

// Test endpoint that triggers database query
app.get('/test/query', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await queryAll('INVALID SQL SYNTAX HERE');
    res.json({ result });
  } catch (error) {
    next(error);
  }
});

// Error handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export { app, pool };

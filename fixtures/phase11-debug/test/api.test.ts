import request from "supertest";
import path from "path";
import fs from "fs";
import express from "express";
import { initPool, closePool, execute, queryAll } from "../src/db";
import apiRoutes from "../src/routes/api";

let app: express.Express;
let testDbPath: string;

beforeAll(() => {
  // Use a fresh temp database for each test run
  const testDataDir = path.join(__dirname, "..", "data", "test");
  if (!fs.existsSync(testDataDir)) {
    fs.mkdirSync(testDataDir, { recursive: true });
  }
  testDbPath = path.join(testDataDir, `test-${Date.now()}.db`);

  initPool(testDbPath);

  app = express();
  app.use(express.json());
  app.use("/api", apiRoutes);
});

afterAll(() => {
  closePool();
  // Clean up test database
  try {
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    // Also remove WAL/SHM files
    const walPath = testDbPath + "-wal";
    const shmPath = testDbPath + "-shm";
    if (fs.existsSync(walPath)) fs.unlinkSync(walPath);
    if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath);
  } catch {
    // ignore cleanup errors
  }
});

describe("API - Basic CRUD", () => {
  test("GET /api/items returns empty array initially", async () => {
    const res = await request(app).get("/api/items");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual([]);
  });

  test("POST /api/items creates an item", async () => {
    const res = await request(app)
      .post("/api/items")
      .send({ name: "Test Item", description: "A test item" });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("Test Item");
    expect(res.body.data.id).toBeDefined();
  });

  test("POST /api/items rejects empty name", async () => {
    const res = await request(app)
      .post("/api/items")
      .send({ name: "", description: "No name" });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("GET /api/items/:id returns the created item", async () => {
    const items = queryAll<{ id: number }>("SELECT id FROM items LIMIT 1");
    if (items.length === 0) {
      // Create one first
      execute("INSERT INTO items (name) VALUES (?)", ["Lookup Test"]);
    }
    const allItems = queryAll<{ id: number }>("SELECT id FROM items LIMIT 1");
    const id = allItems[0].id;

    const res = await request(app).get(`/api/items/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(id);
  });

  test("GET /api/items/:id returns 404 for non-existent", async () => {
    const res = await request(app).get("/api/items/99999");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test("PUT /api/items/:id updates an item", async () => {
    const createRes = await request(app)
      .post("/api/items")
      .send({ name: "Update Me", description: "Before update" });

    const id = createRes.body.data.id;

    const res = await request(app)
      .put(`/api/items/${id}`)
      .send({ name: "Updated Name", description: "After update" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("Updated Name");
  });

  test("DELETE /api/items/:id removes an item", async () => {
    const createRes = await request(app)
      .post("/api/items")
      .send({ name: "Delete Me" });

    const id = createRes.body.data.id;

    const delRes = await request(app).delete(`/api/items/${id}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.success).toBe(true);

    const getRes = await request(app).get(`/api/items/${id}`);
    expect(getRes.status).toBe(404);
  });
});

describe("API - Audit Log", () => {
  test("GET /api/audit returns audit entries", async () => {
    const res = await request(app).get("/api/audit");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

describe("API - Connection Pool Stress", () => {
  /**
   * This test exposes the connection pool exhaustion bug.
   *
   * The bug: when a database query throws an error, the connection
   * is NOT released back to the pool (release is in the try block,
   * not in a finally block). Each failed query permanently removes
   * one connection from the pool.
   *
   * With a pool size of 3, after 3 failed queries, ALL subsequent
   * queries will timeout waiting for a connection.
   */
  test("rapid sequential requests should all succeed", async () => {
    // First, create some items to work with
    for (let i = 0; i < 5; i++) {
      await request(app)
        .post("/api/items")
        .send({ name: `Stress Item ${i}`, description: `Item number ${i}` });
    }

    // Now make a bunch of rapid GET requests
    // This should work fine but if the pool is already partially
    // exhausted from earlier error-path calls, it will fail
    const results: number[] = [];
    for (let i = 0; i < 15; i++) {
      const res = await request(app).get("/api/items");
      results.push(res.status);
    }

    // All should be 200
    expect(results.every((s) => s === 200)).toBe(true);
  });

  test("interleaved creates and reads should not exhaust pool", async () => {
    const operations: Promise<request.Response>[] = [];

    // Interleave creates and reads rapidly
    for (let i = 0; i < 10; i++) {
      operations.push(
        request(app)
          .post("/api/items")
          .send({ name: `Interleave ${i}` })
      );
      operations.push(request(app).get("/api/items"));
    }

    const results = await Promise.all(operations);

    // Check that none of them got a 500 from pool exhaustion
    const failures = results.filter((r) => r.status === 500);
    expect(failures.length).toBe(0);
  });

  test("error recovery should not leak connections", async () => {
    // Deliberately cause errors by sending bad requests, then
    // verify the pool still works afterward.
    // With the bug, each error leaks a connection.

    // These should fail at the validation level (no pool impact)
    await request(app).get("/api/items/not-a-number");
    await request(app).post("/api/items").send({});
    await request(app).put("/api/items/not-a-number").send({ name: "x" });

    // Now try some operations that actually use the pool
    // If the bug has caused leaks from earlier tests, these will fail
    const poolCheck = await request(app).get("/api/debug/pool");
    console.log("Pool status:", poolCheck.body.data);

    const results: number[] = [];
    for (let i = 0; i < 10; i++) {
      const res = await request(app).get("/api/items");
      results.push(res.status);
    }

    expect(results.every((s) => s === 200)).toBe(true);
  });

  test("pool status should show all connections available after requests", async () => {
    // Run some normal operations
    await request(app)
      .post("/api/items")
      .send({ name: "Pool Check Item" });
    await request(app).get("/api/items");

    // Check pool status
    const res = await request(app).get("/api/debug/pool");
    expect(res.status).toBe(200);
    expect(res.body.data.inUse).toBe(0);
    expect(res.body.data.available).toBe(res.body.data.total);
  });
});

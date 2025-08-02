// API tests - verify correct behavior after bug fixes

import request from "supertest";
import { app } from "../src/server";
import { resetCache } from "../src/services/cache";
import { resetCallCount } from "../src/services/data";

beforeEach(() => {
  resetCache();
  resetCallCount();
});

describe("API Endpoints", () => {
  describe("GET /health", () => {
    it("should return ok", async () => {
      const res = await request(app).get("/health");
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
    });
  });

  describe("GET /api/items/:id", () => {
    it("should return a single item", async () => {
      const res = await request(app).get("/api/items/1");
      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe("Alpha Widget");
    });

    it("should return 404 for missing item", async () => {
      const res = await request(app).get("/api/items/999");
      expect(res.status).toBe(404);
    });
  });

  describe("GET /api/items - pagination", () => {
    it("should return first page of items", async () => {
      const res = await request(app).get("/api/items?page=1&pageSize=5");
      expect(res.status).toBe(200);
      expect(res.body.items.length).toBe(5);
      // First page should start with id=1 (Alpha Widget)
      expect(res.body.items[0].id).toBe(1);
    });

    it("should return correct total count", async () => {
      const res = await request(app).get("/api/items?page=1&pageSize=5");
      expect(res.status).toBe(200);
      expect(res.body.totalItems).toBe(12);
    });

    it("should handle rapid sequential requests", async () => {
      // Make 3 rapid requests - all should return valid data
      const res1 = await request(app).get("/api/items?page=1&pageSize=5");
      const res2 = await request(app).get("/api/items?page=1&pageSize=5");
      const res3 = await request(app).get("/api/items?page=1&pageSize=5");

      // All should return items
      expect(res1.body.items.length).toBeGreaterThan(0);
      expect(res2.body.items.length).toBeGreaterThan(0);
      expect(res3.body.items.length).toBeGreaterThan(0);
    });
  });

  describe("GET /api/items - category filter", () => {
    it("should filter by category", async () => {
      const res = await request(app).get("/api/items?category=widgets&pageSize=20");
      expect(res.status).toBe(200);
      // Should have 5 widgets
      expect(res.body.totalItems).toBe(5);
    });
  });

  describe("GET /api/stats", () => {
    it("should return aggregate stats", async () => {
      const res = await request(app).get("/api/stats");
      expect(res.status).toBe(200);
      expect(res.body.data.summary.count).toBe(12);
      expect(res.body.data.byCategory).toBeDefined();
    });
  });

  describe("POST /api/cache/invalidate", () => {
    it("should invalidate cache", async () => {
      const res = await request(app).post("/api/cache/invalidate");
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});

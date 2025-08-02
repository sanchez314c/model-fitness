// Todo endpoint tests - these pass

import request from "supertest";
import { app } from "../src/server";
import { generateToken } from "../src/middleware/auth";

const token = generateToken(1, "testuser");

describe("Todo Endpoints", () => {
  describe("GET /health", () => {
    it("should return ok", async () => {
      const res = await request(app).get("/health");
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
    });
  });

  describe("POST /auth/login", () => {
    it("should login with valid credentials", async () => {
      const res = await request(app)
        .post("/auth/login")
        .send({ username: "testuser", password: "anything" });
      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
    });

    it("should reject missing credentials", async () => {
      const res = await request(app).post("/auth/login").send({});
      expect(res.status).toBe(400);
    });
  });

  describe("GET /api/todos", () => {
    it("should return todos for authenticated user", async () => {
      const res = await request(app)
        .get("/api/todos")
        .set("Authorization", `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("should reject unauthenticated requests", async () => {
      const res = await request(app).get("/api/todos");
      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/todos", () => {
    it("should create a todo", async () => {
      const res = await request(app)
        .post("/api/todos")
        .set("Authorization", `Bearer ${token}`)
        .send({ title: "Test todo", priority: "high" });
      expect(res.status).toBe(201);
      expect(res.body.data.title).toBe("Test todo");
      expect(res.body.data.priority).toBe("high");
    });

    it("should reject todo without title", async () => {
      const res = await request(app)
        .post("/api/todos")
        .set("Authorization", `Bearer ${token}`)
        .send({ description: "no title" });
      expect(res.status).toBe(400);
    });
  });

  describe("PUT /api/todos/:id", () => {
    it("should toggle todo completion", async () => {
      const res = await request(app)
        .put("/api/todos/1")
        .set("Authorization", `Bearer ${token}`)
        .send({ completed: false });
      expect(res.status).toBe(200);
    });
  });
});

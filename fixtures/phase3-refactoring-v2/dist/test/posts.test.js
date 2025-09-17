"use strict";
// Basic post endpoint tests
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const app = require("../src/index");
describe("Post Endpoints", () => {
    describe("GET /api/posts", () => {
        it("should return a paginated list of posts", async () => {
            const res = await (0, supertest_1.default)(app).get("/api/posts");
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(Array.isArray(res.body.data)).toBe(true);
            expect(res.body.meta).toBeDefined();
        });
    });
    describe("GET /api/posts/:id", () => {
        it("should return a post by id", async () => {
            const res = await (0, supertest_1.default)(app).get("/api/posts/1");
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.title).toBeDefined();
        });
        it("should return 404 for non-existent post", async () => {
            const res = await (0, supertest_1.default)(app).get("/api/posts/9999");
            expect(res.status).toBe(404);
            expect(res.body.success).toBe(false);
        });
    });
    describe("GET /api/posts/published", () => {
        it("should return only published posts", async () => {
            const res = await (0, supertest_1.default)(app).get("/api/posts/published");
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(Array.isArray(res.body.data)).toBe(true);
        });
    });
    describe("GET /api/posts/search", () => {
        it("should search posts by keyword", async () => {
            const res = await (0, supertest_1.default)(app).get("/api/posts/search?q=TypeScript");
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });
        it("should return 400 without query", async () => {
            const res = await (0, supertest_1.default)(app).get("/api/posts/search");
            expect(res.status).toBe(400);
        });
    });
    describe("GET /dashboard", () => {
        it("should return dashboard stats", async () => {
            const res = await (0, supertest_1.default)(app).get("/dashboard");
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.stats).toBeDefined();
            expect(res.body.data.stats.totalUsers).toBeGreaterThan(0);
        });
    });
});
//# sourceMappingURL=posts.test.js.map
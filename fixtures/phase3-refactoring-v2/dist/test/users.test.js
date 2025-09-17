"use strict";
// Basic user endpoint tests
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const app = require("../src/index");
describe("User Endpoints", () => {
    describe("GET /api/users", () => {
        it("should return a paginated list of users", async () => {
            const res = await (0, supertest_1.default)(app).get("/api/users");
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toBeDefined();
            expect(Array.isArray(res.body.data)).toBe(true);
            expect(res.body.meta).toBeDefined();
            expect(res.body.meta.page).toBe(1);
        });
        it("should respect pagination params", async () => {
            const res = await (0, supertest_1.default)(app).get("/api/users?page=1&limit=2");
            expect(res.status).toBe(200);
            expect(res.body.meta.limit).toBe(2);
        });
    });
    describe("GET /api/users/:id", () => {
        it("should return a user by id", async () => {
            const res = await (0, supertest_1.default)(app).get("/api/users/1");
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.username).toBe("admin");
        });
        it("should return 404 for non-existent user", async () => {
            const res = await (0, supertest_1.default)(app).get("/api/users/9999");
            expect(res.status).toBe(404);
            expect(res.body.success).toBe(false);
        });
        it("should return 400 for invalid id", async () => {
            const res = await (0, supertest_1.default)(app).get("/api/users/abc");
            expect(res.status).toBe(400);
        });
    });
    describe("GET /api/users/search", () => {
        it("should find users by username", async () => {
            const res = await (0, supertest_1.default)(app).get("/api/users/search?q=admin");
            expect(res.status).toBe(200);
            expect(res.body.data.length).toBeGreaterThan(0);
        });
        it("should return 400 without query", async () => {
            const res = await (0, supertest_1.default)(app).get("/api/users/search");
            expect(res.status).toBe(400);
        });
    });
    describe("GET /health", () => {
        it("should return ok status", async () => {
            const res = await (0, supertest_1.default)(app).get("/health");
            expect(res.status).toBe(200);
            expect(res.body.status).toBe("ok");
        });
    });
});
//# sourceMappingURL=users.test.js.map
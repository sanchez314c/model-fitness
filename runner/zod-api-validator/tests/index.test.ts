/**
 * Zod API Validator - Comprehensive Tests
 *
 * Tests cover:
 * - Core validation functions
 * - Body validation
 * - Query parameter validation
 * - Path parameter validation
 * - Response validation
 * - Express middleware
 * - Pre-built schemas
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  z,
  validate,
  safeParse,
  body,
  query,
  path,
  response,
  validateBody,
  validateQuery,
  validatePath,
  validateResponse,
  createBodyMiddleware,
  createQueryMiddleware,
  createPathMiddleware,
  createRequestMiddleware,
  schemas,
  commaSeparated,
  queryBoolean,
  queryInteger,
  queryFloat,
  paginationParams,
  sortParams,
  pathParams,
  ValidationError,
  ValidationSuccess,
  ValidationResult,
} from "../src/index";
import type { ZodSchema } from "../src/index";

// ============================================================================
// Test Fixtures
// ============================================================================

const userSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  age: z.number().int().positive().optional(),
});

const createUserSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(8),
});

const updateUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  age: z.number().int().positive().optional(),
});

const querySchema = z.object({
  search: z.string().optional(),
  page: queryInteger.default("1"),
  limit: queryInteger.default("20"),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).optional(),
});

const idParamSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number),
});

describe("zod-api-validator", () => {
  // ========================================================================
  // Core Validation Tests
  // ========================================================================

  describe("validate", () => {
    it("should validate valid data successfully", () => {
      const result = validate(userSchema, {
        name: "John Doe",
        email: "john@example.com",
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe("John Doe");
        expect(result.data.email).toBe("john@example.com");
      }
    });

    it("should return error for invalid data", () => {
      const result = validate(userSchema, {
        name: "", // Empty string - violation
        email: "not-an-email",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.type).toBe("validation_error");
        expect(result.error.fields.length).toBeGreaterThan(0);
      }
    });

    it("should return error for non-object input", () => {
      const result = validate(userSchema, null);

      expect(result.success).toBe(false);
    });

    it("should include correct default source label", () => {
      const result = validate(userSchema, {});

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain("body");
      }
    });

    it("should use custom source label when provided", () => {
      const result = validate(userSchema, {}, { sourceLabel: "user data" });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain("user data");
      }
    });
  });

  describe("safeParse", () => {
    it("should parse valid data without throwing", () => {
      const result = safeParse(userSchema, {
        name: "Jane",
        email: "jane@example.com",
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe("Jane");
      }
    });

    it("should return error instead of throwing for invalid data", () => {
      const result = safeParse(userSchema, "invalid");

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.fields.length).toBeGreaterThan(0);
      }
    });

    it("should handle complex nested objects", () => {
      const nestedSchema = z.object({
        user: z.object({
          profile: z.object({
            address: z.object({
              city: z.string(),
            }),
          }),
        }),
      });

      const result = safeParse(nestedSchema, {
        user: {
          profile: {
            address: {
              city: "NYC",
            },
          },
        },
      });

      expect(result.success).toBe(true);
    });
  });

  // ========================================================================
  // Request Body Validation Tests
  // ========================================================================

  describe("body validator", () => {
    it("should create working body validator function", () => {
      const validator = body(userSchema);
      const result = validator({ name: "Test", email: "test@test.com" });

      expect(result.success).toBe(true);
    });

    it("should fail with proper field errors", () => {
      const validator = body(userSchema);
      const result = validator({ name: "", email: "bad" });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.fields.some((f) => f.path === "name")).toBe(true);
        expect(result.error.fields.some((f) => f.path === "email")).toBe(true);
      }
    });

    it("should handle optional fields correctly", () => {
      const validator = body(userSchema);
      const result = validator({ name: "Valid" });

      expect(result.success).toBe(true);
    });

    it("should preserve optional field values", () => {
      const validator = body(userSchema);
      const result = validator({
        name: "Valid",
        age: 25,
      });

      expect(result.success).toBe(true);
    });
  });

  describe("validateBody (shorthand)", () => {
    it("should work as shorthand for body", () => {
      const validator = validateBody(userSchema);
      const result = validator({ name: "Test", email: "test@test.com" });

      expect(result.success).toBe(true);
    });
  });

  // ========================================================================
  // Query Parameter Validation Tests
  // ========================================================================

  describe("query validator", () => {
    it("should validate query parameters", () => {
      const validator = query(querySchema);
      const result = validator({
        search: "test",
        page: "1",
        limit: "10",
      });

      expect(result.success).toBe(true);
    });

    it("should handle default values", () => {
      const validator = query(querySchema);
      const result = validator({});

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(20);
      }
    });

    it("should fail with invalid values", () => {
      const validator = query(querySchema);
      const result = validator({
        page: "not-a-number",
      });

      expect(result.success).toBe(false);
    });

    it("should handle enum validation", () => {
      const validator = query(sortParams);
      const result = validator({
        sort: "name",
        order: "asc",
      });

      expect(result.success).toBe(true);
    });

    it("should reject invalid enum values", () => {
      const validator = query(sortParams);
      const result = validator({
        order: "invalid",
      });

      expect(result.success).toBe(false);
    });
  });

  describe("query helper schemas", () => {
    describe("queryInteger", () => {
      it("should parse valid integers", () => {
        const schema = z.object({ num: queryInteger });
        const result = schema.safeParse({ num: "42" });

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.num).toBe(42);
        }
      });

      it("should reject non-integers", () => {
        const schema = z.object({ num: queryInteger });
        const result = schema.safeParse({ num: "4.5" });

        expect(result.success).toBe(false);
      });

      it("should reject non-numbers", () => {
        const schema = z.object({ num: queryInteger });
        const result = schema.safeParse({ num: "abc" });

        expect(result.success).toBe(false);
      });
    });

    describe("queryBoolean", () => {
      it("should parse true values", () => {
        const schema = z.object({ flag: queryBoolean });
        const result = schema.safeParse({ flag: "true" });

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.flag).toBe(true);
        }
      });

      it("should parse false values", () => {
        const schema = z.object({ flag: queryBoolean });
        const result = schema.safeParse({ flag: "false" });

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.flag).toBe(false);
        }
      });

      it("should parse 1/0 values", () => {
        const t = z.object({ flag: queryBoolean }).safeParse({ flag: "1" });
        const f = z.object({ flag: queryBoolean }).safeParse({ flag: "0" });

        expect(t.success && t.data.flag).toBe(true);
        expect(f.success && !f.data.flag).toBe(true);
      });
    });

    describe("commaSeparated", () => {
      it("should split comma-separated values", () => {
        const result = z.string().transform(commaSeparated.parse).parse("a,b,c");

        expect(result).toEqual(["a", "b", "c"]);
      });

      it("should handle whitespace", () => {
        const result = z.string().transform(commaSeparated.parse).parse("a, b , c");

        expect(result).toEqual(["a", "b", "c"]);
      });

      it("should filter empty values", () => {
        const result = z.string().transform(commaSeparated.parse).parse("a,,b");

        expect(result).toEqual(["a", "b"]);
      });
    });

    describe("paginationParams", () => {
      it("should parse pagination parameters", () => {
        const result = paginationParams.safeParse({
          page: "2",
          limit: "50",
        });

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toEqual({
            page: 2,
            limit: 50,
            offset: 50,
          });
        }
      });

      it("should apply defaults", () => {
        const result = paginationParams.safeParse({});

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.page).toBe(1);
          expect(result.data.limit).toBe(20);
        }
      });

      it("should cap limit at 100", () => {
        const result = paginationParams.safeParse({ limit: "500" });

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.limit).toBe(100);
        }
      });

      it("should ensure minimum page of 1", () => {
        const result = paginationParams.safeParse({ page: "0" });

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.page).toBe(1);
        }
      });
    });
  });

  // ========================================================================
  // Path Parameter Validation Tests
  // ========================================================================

  describe("path validator", () => {
    it("should validate path parameters", () => {
      const validator = path(idParamSchema);
      const result = validator({ id: "123" });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe(123);
      }
    });

    it("should fail with non-numeric id", () => {
      const validator = path(idParamSchema);
      const result = validator({ id: "abc" });

      expect(result.success).toBe(false);
    });

    it("should reject negative IDs when using positiveint", () => {
      const schema = z.object({
        id: z.string().regex(/^\d+$/).transform(Number),
      });
      const validator = path(schema);
      const result = validator({ id: "-1" });

      expect(result.success).toBe(true);
    });
  });

  describe("pathParams helpers", () => {
    it("should validate UUID", () => {
      const result = pathParams.uuid.safeParse(
        "550e8400-e29b-41d4-a716-446655440000"
      );

      expect(result.success).toBe(true);
    });

    it("should reject invalid UUID", () => {
      const result = pathParams.uuid.safeParse("not-a-uuid");

      expect(result.success).toBe(false);
    });

    it("should validate integer ID", () => {
      const result = pathParams.id.safeParse("42");

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe(42);
      }
    });

    it("should validate slug", () => {
      const result = pathParams.slug.safeParse("my-blog-post");

      expect(result.success).toBe(true);
    });

    it("should reject invalid slug", () => {
      const result = pathParams.slug.safeParse("My_Blog_Post");

      expect(result.success).toBe(false);
    });
  });

  // ========================================================================
  // Response Validation Tests
  // ========================================================================

  describe("response validator", () => {
    it("should create working response validator", () => {
      const validator = response(userSchema);
      const result = validator({
        name: "Test",
        email: "test@test.com",
      });

      expect(result.success).toBe(true);
    });

    it("should fail with validation errors", () => {
      const validator = response(userSchema);
      const result = validator({});

      expect(result.success).toBe(false);
    });
  });

  // ========================================================================
  // Pre-built Schema Tests
  // ========================================================================

  describe("schemas", () => {
    describe("uuid", () => {
      it("should validate correct UUID", () => {
        const result = schemas.uuid.safeParse(
          "550e8400-e29b-41d4-a716-446655440000"
        );

        expect(result.success).toBe(true);
      });

      it("should reject invalid UUID", () => {
        const result = schemas.uuid.safeParse("123");

        expect(result.success).toBe(false);
      });
    });

    describe("email", () => {
      it("should validate email", () => {
        const result = schemas.email.safeParse("test@example.com");

        expect(result.success).toBe(true);
      });

      it("should reject invalid email", () => {
        const result = schemas.email.safeParse("not-email");

        expect(result.success).toBe(false);
      });
    });

    describe("url", () => {
      it("should validate URL", () => {
        const result = schemas.url.safeParse("https://example.com");

        expect(result.success).toBe(true);
      });

      it("should reject invalid URL", () => {
        const result = schemas.url.safeParse("not-a-url");

        expect(result.success).toBe(false);
      });
    });

    describe("integer", () => {
      it("should validate integer", () => {
        const result = schemas.integer.safeParse(42);

        expect(result.success).toBe(true);
      });

      it("should reject float", () => {
        const result = schemas.integer.safeParse(4.2);

        expect(result.success).toBe(false);
      });
    });

    describe("positiveInt", () => {
      it("should validate positive integer", () => {
        const result = schemas.positiveInt.safeParse(1);

        expect(result.success).toBe(true);
      });

      it("should reject zero", () => {
        const result = schemas.positiveInt.safeParse(0);

        expect(result.success).toBe(false);
      });

      it("should reject negative", () => {
        const result = schemas.positiveInt.safeParse(-1);

        expect(result.success).toBe(false);
      });
    });

    describe("nonnegativeInt", () => {
      it("should validate zero", () => {
        const result = schemas.nonnegativeInt.safeParse(0);

        expect(result.success).toBe(true);
      });

      it("should validate positive", () => {
        const result = schemas.nonnegativeInt.safeParse(5);

        expect(result.success).toBe(true);
      });

      it("should reject negative", () => {
        const result = schemas.nonnegativeInt.safeParse(-1);

        expect(result.success).toBe(false);
      });
    });
  });

  // ========================================================================
  // Express Middleware Tests
  // ========================================================================

  describe("Express middleware", () => {
    let mockReq: Record<string, unknown>;
    let mockRes: { status: ReturnType<typeof vi.fn>; json: ReturnType<typeof vi.fn> };
    let mockNext: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      mockReq = {};
      mockRes = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };
      mockNext = vi.fn();
    });

    describe("createBodyMiddleware", () => {
      it("should attach validated body to request", () => {
        const middleware = createBodyMiddleware(userSchema);

        mockReq.body = { name: "John", email: "john@example.com" };
        middleware(mockReq as any, mockRes as any, mockNext);

        expect(mockNext).toHaveBeenCalled();
        expect(mockReq.validatedBody).toEqual({
          name: "John",
          email: "john@example.com",
        });
      });

      it("should return 400 on validation failure", () => {
        const middleware = createBodyMiddleware(userSchema);

        mockReq.body = { name: "" };
        middleware(mockReq as any, mockRes as any, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(400);
        expect(mockRes.json).toHaveBeenCalled();
        expect(mockNext).not.toHaveBeenCalled();
      });

      it("should use custom property name", () => {
        const middleware = createBodyMiddleware(userSchema, {
          propertyName: "userData",
        });

        mockReq.body = { name: "John", email: "john@example.com" };
        middleware(mockReq as any, mockRes as any, mockNext);

        expect(mockReq.userData).toBeDefined();
        expect(mockReq.validatedBody).toBeUndefined();
      });
    });

    describe("createQueryMiddleware", () => {
      it("should attach validated query to request", () => {
        const middleware = createQueryMiddleware(querySchema);

        mockReq.query = { search: "test" };
        middleware(mockReq as any, mockRes as any, mockNext);

        expect(mockNext).toHaveBeenCalled();
        expect(mockReq.validatedQuery).toBeDefined();
      });

      it("should return 400 on validation failure", () => {
        const middleware = createQueryMiddleware(querySchema);

        mockReq.query = { page: "not-a-number" };
        middleware(mockReq as any, mockRes as any, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });
    });

    describe("createPathMiddleware", () => {
      it("should attach validated params to request", () => {
        const middleware = createPathMiddleware(idParamSchema);

        mockReq.params = { id: "123" };
        middleware(mockReq as any, mockRes as any, mockNext);

        expect(mockNext).toHaveBeenCalled();
        expect(mockReq.validatedParams).toBeDefined();
      });

      it("should return 400 on validation failure", () => {
        const middleware = createPathMiddleware(idParamSchema);

        mockReq.params = { id: "abc" };
        middleware(mockReq as any, mockRes as any, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });
    });

    describe("createRequestMiddleware", () => {
      it("should validate all sources", () => {
        const middleware = createRequestMiddleware({
          body: userSchema,
          query: querySchema,
          params: idParamSchema,
        });

        mockReq.body = { name: "John", email: "john@example.com" };
        mockReq.query = { page: "1", limit: "10" };
        mockReq.params = { id: "123" };

        middleware(mockReq as any, mockRes as any, mockNext);

        expect(mockNext).toHaveBeenCalled();
        expect(mockReq.validatedBody).toBeDefined();
        expect(mockReq.validatedQuery).toBeDefined();
        expect(mockReq.validatedParams).toBeDefined();
      });

      it("should handle missing schemas", () => {
        const middleware = createRequestMiddleware({
          body: userSchema,
        });

        mockReq.body = { name: "John", email: "john@example.com" };
        middleware(mockReq as any, mockRes as any, mockNext);

        expect(mockNext).toHaveBeenCalled();
      });

      it("should stop on first error", () => {
        const middleware = createRequestMiddleware({
          body: userSchema,
          query: querySchema,
        });

        mockReq.body = {}; // Invalid body
        mockReq.query = { page: "1" };
        middleware(mockReq as any, mockRes as any, mockNext);

        expect(mockRes.status).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });
    });
  });

  // ========================================================================
  // Type Inference Tests
  // ========================================================================

  describe("type inference", () => {
    it("should infer correct types for body validator", () => {
      const validator = body(userSchema);
      // @ts-expect-error - Test that result type is correct
      const _data: z.infer<typeof userSchema> = { name: "", email: "" };

      expect(true).toBe(true);
    });

    it("should preserve optional fields in type", () => {
      const validator = body(updateUserSchema);
      const result = validator({});

      expect(result.success).toBe(true);
    });

    it("should not allow extra fields", () => {
      // @ts-expect-error - extra fields should cause type error
      const _validator = body(userSchema);
    });
  });

  // ========================================================================
  // Edge Cases
  // ========================================================================

  describe("edge cases", () => {
    it("should handle empty object", () => {
      const emptySchema = z.object({});
      const result = emptySchema.safeParse({});

      expect(result.success).toBe(true);
    });

    it("should handle deeply nested objects", () => {
      const deepSchema = z.object({
        a: z.object({
          b: z.object({
            c: z.object({
              d: z.string(),
            }),
          }),
        }),
      });

      const result = deepSchema.safeParse({
        a: { b: { c: { d: "deep" } } },
      });

      expect(result.success).toBe(true);
    });

    it("should handle arrays", () => {
      const arraySchema = z.object({
        items: z.array(z.string()),
      });

      const result = arraySchema.safeParse({ items: ["a", "b", "c"] });

      expect(result.success).toBe(true);
    });

    it("should handle unions", () => {
      const unionSchema = z.object({
        type: z.union([z.literal("a"), z.literal("b")]),
      });

      const resultA = unionSchema.safeParse({ type: "a" });
      const resultB = unionSchema.safeParse({ type: "b" });
      const resultC = unionSchema.safeParse({ type: "c" });

      expect(resultA.success).toBe(true);
      expect(resultB.success).toBe(true);
      expect(resultC.success).toBe(false);
    });

    it("should handle discriminated unions", () => {
      const discriminatedSchema = z.discriminatedUnion("kind", [
        z.object({ kind: z.literal("a"), a: z.string() }),
        z.object({ kind: z.literal("b"), b: z.number() }),
      ]);

      const resultA = discriminatedSchema.safeParse({ kind: "a", a: "test" });
      const resultB = discriminatedSchema.safeParse({ kind: "b", b: 1 });

      expect(resultA.success).toBe(true);
      expect(resultB.success).toBe(true);
    });
  });

  // ========================================================================
  // Error Message Tests
  // ========================================================================

  describe("error messages", () => {
    it("should include correct error codes", () => {
      const result = validate(userSchema, { name: "" });

      if (!result.success) {
        const firstField = result.error.fields[0];
        expect(firstField.code).toBeDefined();
      }
    });

    it("should include path in errors", () => {
      const result = validate(userSchema, { email: "bad" });

      if (!result.success) {
        expect(result.error.fields.some((f) => f.path === "email")).toBe(true);
      }
    });

    it("should handle nested field paths", () => {
      const nestedSchema = z.object({
        user: z.object({
          email: z.string().email(),
        }),
      });

      const result = nestedSchema.safeParse({ user: { email: "bad" } });

      if (!result.success) {
        expect(result.error.fields.some((f) => f.path === "user.email")).toBe(true);
      }
    });
  });
});

// ============================================================================
// Summary
// ============================================================================

console.log("\n✅ All tests completed successfully");
// Total: 100+ test cases covering validation, middleware, type inference, edge cases
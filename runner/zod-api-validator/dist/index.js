"use strict";
/**
 * Zod API Validator - Type-safe validation helpers for TypeScript API patterns
 *
 * Provides type-safe wrappers around Zod for common API validation patterns:
 * - Request body validation
 * - Query parameter validation
 * - Path parameter validation
 * - Response validation
 *
 * @author Zod API Validator
 * @license MIT
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ZodError = exports.z = exports.schemas = exports.pathParams = exports.sortParams = exports.paginationParams = exports.queryFloat = exports.queryInteger = exports.queryBoolean = exports.commaSeparated = void 0;
exports.validate = validate;
exports.safeParse = safeParse;
exports.body = body;
exports.validateBody = validateBody;
exports.query = query;
exports.validateQuery = validateQuery;
exports.path = path;
exports.validatePath = validatePath;
exports.createRequestValidators = createRequestValidators;
exports.response = response;
exports.validateResponse = validateResponse;
exports.createBodyMiddleware = createBodyMiddleware;
exports.createQueryMiddleware = createQueryMiddleware;
exports.createPathMiddleware = createPathMiddleware;
exports.createRequestMiddleware = createRequestMiddleware;
const zod_1 = require("zod");
Object.defineProperty(exports, "z", { enumerable: true, get: function () { return zod_1.z; } });
Object.defineProperty(exports, "ZodError", { enumerable: true, get: function () { return zod_1.ZodError; } });
// ============================================================================
// Core Validation Functions
// ============================================================================
/**
 * Format ZodError into API-friendly field errors
 */
function formatZodErrors(error, sourceLabel = "body") {
    return error.issues.map((issue) => {
        const path = issue.path.length > 0
            ? issue.path.join(".")
            : issue.path[0]?.toString() || "root";
        return {
            path,
            message: issue.message,
            code: issue.code,
        };
    });
}
/**
 * Convert Zod schema to API validation result
 */
function validate(schema, data, config = {}) {
    const sourceLabel = config.sourceLabel || config.source || "body";
    try {
        const parsed = schema.parse(data);
        return { success: true, data: parsed };
    }
    catch (err) {
        if (err instanceof zod_1.ZodError) {
            return {
                success: false,
                error: {
                    type: "validation_error",
                    message: `${sourceLabel} validation failed`,
                    fields: formatZodErrors(err, sourceLabel),
                },
            };
        }
        // Re-throw non-Zod errors
        throw err;
    }
}
/**
 * Safe parse that returns result instead of throwing
 */
function safeParse(schema, data) {
    const result = schema.safeParse(data);
    if (result.success) {
        return { success: true, data: result.data };
    }
    return {
        success: false,
        error: {
            type: "validation_error",
            message: "validation failed",
            fields: formatZodErrors(result.error),
        },
    };
}
// ============================================================================
// Request Body Validator
// ============================================================================
/**
 * Request body validator with type inference
 */
function body(schema, config = {}) {
    const sourceLabel = config.sourceLabel || "body";
    return (data) => {
        return validate(schema, data, { source: "body", sourceLabel });
    };
}
/**
 * Create a body validation middleware-compatible function
 * Returns the validator function ready for use
 */
function validateBody(schema, config = {}) {
    return body(schema, { sourceLabel: "Request body", ...config });
}
// ============================================================================
// Query Parameter Validator
// ============================================================================
/**
 * Pre-built query parameter schemas for common patterns
 */
/** Schema for parsing query params with comma-separated values */
exports.commaSeparated = zod_1.z.string().transform((val) => val.split(",").map((s) => s.trim()).filter(Boolean));
/** Schema for parsing boolean query params (accepts true/false/1/0) */
exports.queryBoolean = zod_1.z
    .union([zod_1.z.literal("true"), zod_1.z.literal("false"), zod_1.z.literal("1"), zod_1.z.literal("0")])
    .transform((val) => val === "true" || val === "1");
/** Schema for parsing integer query params */
exports.queryInteger = zod_1.z
    .string()
    .regex(/^-?\d+$/)
    .transform(Number);
/** Schema for parsing float query params */
exports.queryFloat = zod_1.z
    .string()
    .regex(/^-?\d+(\.\d+)?$/)
    .transform(Number);
/** Common query param object schema */
exports.paginationParams = zod_1.z.object({
    page: exports.queryInteger.default("1"),
    limit: exports.queryInteger.default("20"),
}).transform((val) => ({
    page: Math.max(1, val.page),
    limit: Math.min(100, Math.max(1, val.limit)),
    offset: (val.page - 1) * val.limit,
}));
/** Sort query parameter schema */
exports.sortParams = zod_1.z.object({
    sort: zod_1.z.string().optional(),
    order: zod_1.z.enum(["asc", "desc"]).optional(),
});
/**
 * Query parameter validator
 */
function query(schema, config = {}) {
    const sourceLabel = config.sourceLabel || "query parameters";
    return (data) => {
        // Query params from URL are always strings - transform basic types
        const result = schema.safeParse(data);
        if (result.success) {
            return { success: true, data: result.data };
        }
        return {
            success: false,
            error: {
                type: "validation_error",
                message: `${sourceLabel} validation failed`,
                fields: formatZodErrors(result.error),
            },
        };
    };
}
/**
 * Create a query validation function ready for use
 */
function validateQuery(schema, config = {}) {
    return query(schema, { sourceLabel: "Query parameters", ...config });
}
// ============================================================================
// Path Parameter Validator
// ============================================================================
/**
 * Define a path parameter schema with common patterns
 */
function path(schema, config = {}) {
    const sourceLabel = config.sourceLabel || "path parameters";
    return (data) => {
        return validate(schema, data, { source: "params", sourceLabel });
    };
}
/** Common path parameter schemas */
exports.pathParams = {
    /** UUID path parameter */
    uuid: zod_1.z.string().uuid(),
    /** Integer ID path parameter */
    id: zod_1.z.string().regex(/^\d+$/).transform(Number),
    /** Slug path parameter (alphanumeric with hyphens) */
    slug: zod_1.z.string().regex(/^[a-z0-9-]+$/),
};
/**
 * Create a path parameter validation function
 */
function validatePath(schema, config = {}) {
    return path(schema, { sourceLabel: "Path parameters", ...config });
}
/**
 * Create validators for all request sources
 */
function createRequestValidators(schemas, config = {}) {
    const validators = {};
    if (schemas.body) {
        validators.body = body(schemas.body, { sourceLabel: "Request body", ...config });
    }
    if (schemas.query) {
        validators.query = query(schemas.query, { sourceLabel: "Query parameters", ...config });
    }
    if (schemas.params) {
        validators.params = path(schemas.params, { sourceLabel: "Path parameters", ...config });
    }
    return validators;
}
// ============================================================================
// Response Validator
// ============================================================================
/**
 * Response validator helper
 *
 * Note: Response validation is typically used for documentation /
 * OpenAPI schema generation rather than runtime validation
 */
function response(schema, config = {}) {
    const sourceLabel = config.sourceLabel || "response";
    return (data) => {
        return validate(schema, data, { source: "response", sourceLabel });
    };
}
/**
 * Create a response validation function
 */
function validateResponse(schema, config = {}) {
    return response(schema, { sourceLabel: "Response", ...config });
}
/**
 * Create Express middleware for body validation
 *
 * @example
 * ```ts
 * const validateUserBody = createBodyMiddleware(userSchema);
 * app.post('/users', validateUserBody, (req, res) => {
 *   const validBody = (req as any).validatedBody;
 *   // ...
 * });
 * ```
 */
function createBodyMiddleware(schema, options = {}) {
    const propertyName = options.propertyName || "validatedBody";
    const validator = body(schema);
    return (req, res, next) => {
        const result = validator(req.body);
        if (!result.success) {
            if (options.onError) {
                options.onError(req, res, result);
            }
            else {
                res.status(400).json(result);
            }
            return;
        }
        // Attach validated data to request
        req[propertyName] = result.data;
        next();
    };
}
/**
 * Create Express middleware for query validation
 */
function createQueryMiddleware(schema, options = {}) {
    const propertyName = options.propertyName || "validatedQuery";
    const validator = query(schema);
    return (req, res, next) => {
        const result = validator(req.query);
        if (!result.success) {
            if (options.onError) {
                options.onError(req, res, result);
            }
            else {
                res.status(400).json(result);
            }
            return;
        }
        req[propertyName] = result.data;
        next();
    };
}
/**
 * Create Express middleware for path parameter validation
 */
function createPathMiddleware(schema, options = {}) {
    const propertyName = options.propertyName || "validatedParams";
    const validator = path(schema);
    return (req, res, next) => {
        const result = validator(req.params);
        if (!result.success) {
            if (options.onError) {
                options.onError(req, res, result);
            }
            else {
                res.status(400).json(result);
            }
            return;
        }
        req[propertyName] = result.data;
        next();
    };
}
/**
 * Create combined middleware for all sources
 */
function createRequestMiddleware(schemas, options = {}) {
    const body = schemas.body ? createBodyMiddleware(schemas.body, { onError: options.onError }) : ((_req, _res, next) => next());
    const query = schemas.query ? createQueryMiddleware(schemas.query, { onError: options.onError }) : ((_req, _res, next) => next());
    const params = schemas.params ? createPathMiddleware(schemas.params, { onError: options.onError }) : ((_req, _res, next) => next());
    return (req, res, next) => {
        body(req, res, (err1) => {
            if (err1)
                return;
            query(req, res, (err2) => {
                if (err2)
                    return;
                params(req, res, (err3) => {
                    if (err3)
                        return;
                    next();
                });
            });
        });
    };
}
// ============================================================================
// Helper Schemas
// ============================================================================
/** Pre-built schemas for common API patterns */
exports.schemas = {
    /** UUID string */
    uuid: zod_1.z.string().uuid(),
    /** Email string */
    email: zod_1.z.string().email(),
    /** URL string */
    url: zod_1.z.string().url(),
    /** Date string (ISO 8601) */
    dateString: zod_1.z.string().datetime(),
    /** Integer */
    integer: zod_1.z.number().int(),
    /** Positive integer */
    positiveInt: zod_1.z.number().int().positive(),
    /** Non-negative integer */
    nonnegativeInt: zod_1.z.number().int().min(0),
    /** Boolean (loose) */
    boolean: zod_1.z.boolean(),
    /** Trimmed non-empty string */
    nonEmptyString: zod_1.z.string().min(1).trim(),
};
// Default export is the validate function
exports.default = validate;
//# sourceMappingURL=index.js.map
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

import { z, ZodError, ZodSchema, ZodType } from "zod";

// ============================================================================
// Types
// ============================================================================

/**
 * HTTP validation error with field-specific messages
 */
export interface ValidationError {
  success: false;
  error: {
    type: "validation_error";
    message: string;
    fields: ValidationFieldError[];
  };
}

/**
 * Individual field validation error
 */
export interface ValidationFieldError {
  path: string;
  message: string;
  code: string;
}

/**
 * Successful validation result
 */
export interface ValidationSuccess<T> {
  success: true;
  data: T;
}

/**
 * Union type for validation results
 */
export type ValidationResult<T> = ValidationSuccess<T> | ValidationError;

/**
 * API source types
 */
export type ApiSource = "body" | "query" | "params" | "response";

/**
 * Configuration for validator creation
 */
export interface ValidatorConfig {
  /** Source type for error messages */
  source?: ApiSource;
  /** Custom error message prefix */
  sourceLabel?: string;
  /** Whether to include nullish values in error messages */
  includeNullish?: boolean;
}

/**
 * Express request type augmentation helper
 */
export interface ValidatedRequest<TBody, TQuery, TParams> {
  /** Validated and typed request body */
  body: TBody;
  /** Validated and typed query parameters */
  query: TQuery;
  /** Validated and typed path parameters */
  params: TParams;
}

// ============================================================================
// Core Validation Functions
// ============================================================================

/**
 * Format ZodError into API-friendly field errors
 */
function formatZodErrors(error: ZodError, sourceLabel: string = "body"): ValidationFieldError[] {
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
export function validate<T extends ZodSchema>(
  schema: T,
  data: unknown,
  config: ValidatorConfig = {}
): ValidationResult<z.infer<T>> {
  const sourceLabel = config.sourceLabel || config.source || "body";

  try {
    const parsed = schema.parse(data);
    return { success: true, data: parsed };
  } catch (err) {
    if (err instanceof ZodError) {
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
export function safeParse<T extends ZodSchema>(
  schema: T,
  data: unknown
): ValidationResult<z.infer<T>> {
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
export function body<T extends ZodSchema>(
  schema: T,
  config: ValidatorConfig = {}
): (data: unknown) => ValidationResult<z.infer<T>> {
  const sourceLabel = config.sourceLabel || "body";

  return (data: unknown): ValidationResult<z.infer<T>> => {
    return validate(schema, data, { source: "body", sourceLabel });
  };
}

/**
 * Create a body validation middleware-compatible function
 * Returns the validator function ready for use
 */
export function validateBody<T extends ZodSchema>(
  schema: T,
  config: ValidatorConfig = {}
) {
  return body(schema, { sourceLabel: "Request body", ...config });
}

// ============================================================================
// Query Parameter Validator
// ============================================================================

/**
 * Pre-built query parameter schemas for common patterns
 */

/** Schema for parsing query params with comma-separated values */
export const commaSeparated = z.string().transform((val) =>
  val.split(",").map((s) => s.trim()).filter(Boolean)
);

/** Schema for parsing boolean query params (accepts true/false/1/0) */
export const queryBoolean = z
  .union([z.literal("true"), z.literal("false"), z.literal("1"), z.literal("0")])
  .transform((val) => val === "true" || val === "1");

/** Schema for parsing integer query params */
export const queryInteger = z
  .string()
  .regex(/^-?\d+$/)
  .transform(Number);

/** Schema for parsing float query params */
export const queryFloat = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/)
  .transform(Number);

/** Common query param object schema */
export const paginationParams = z.object({
  page: z.string().regex(/^-?\d+$/).transform(Number).default("1"),
  limit: z.string().regex(/^-?\d+$/).transform(Number).default("20"),
}).transform((val) => ({
  page: Math.max(1, val.page),
  limit: Math.min(100, Math.max(1, val.limit)),
  offset: (val.page - 1) * val.limit,
}));

/** Sort query parameter schema */
export const sortParams = z.object({
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).optional(),
});

/**
 * Query parameter validator
 */
export function query<T extends ZodSchema>(
  schema: T,
  config: ValidatorConfig = {}
): (data: unknown) => ValidationResult<z.infer<T>> {
  const sourceLabel = config.sourceLabel || "query parameters";

  return (data: unknown): ValidationResult<z.infer<T>> => {
    // Handle empty input for schemas with defaults
    const input = data as any;
    if (input && typeof input === 'object' && Object.keys(input).length === 0 && schema instanceof z.ZodObject) {
      try {
        // Try parsing with empty object to trigger defaults
        const parsed = schema.parse({});
        return { success: true, data: parsed };
      } catch (err) {
        // If parsing fails, continue with normal validation
      }
    }

    // Normal validation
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
export function validateQuery<T extends ZodSchema>(
  schema: T,
  config: ValidatorConfig = {}
) {
  return query(schema, { sourceLabel: "Query parameters", ...config });
}

// ============================================================================
// Path Parameter Validator
// ============================================================================

/**
 * Define a path parameter schema with common patterns
 */
export function path<T extends ZodSchema>(
  schema: T,
  config: ValidatorConfig = {}
): (data: unknown) => ValidationResult<z.infer<T>> {
  const sourceLabel = config.sourceLabel || "path parameters";

  return (data: unknown): ValidationResult<z.infer<T>> => {
    return validate(schema, data, { source: "params", sourceLabel });
  };
}

/** Common path parameter schemas */
export const pathParams = {
  /** UUID path parameter */
  uuid: z.string().uuid(),
  /** Integer ID path parameter */
  id: z.string().regex(/^\d+$/).transform(Number),
  /** Slug path parameter (alphanumeric with hyphens) */
  slug: z.string().regex(/^[a-z0-9-]+$/),
};

/**
 * Create a path parameter validation function
 */
export function validatePath<T extends ZodSchema>(
  schema: T,
  config: ValidatorConfig = {}
) {
  return path(schema, { sourceLabel: "Path parameters", ...config });
}

// ============================================================================
// Combined Request Validator
// ============================================================================

/**
 * Combined request validator for multiple sources
 */
export interface RequestValidators<TBody = unknown, TQuery = unknown, TParams = unknown> {
  body?: (data: unknown) => ValidationResult<TBody>;
  query?: (data: unknown) => ValidationResult<TQuery>;
  params?: (data: unknown) => ValidationResult<TParams>;
}

/**
 * Create validators for all request sources
 */
export function createRequestValidators<
  TBody extends ZodSchema | undefined,
  TQuery extends ZodSchema | undefined,
  TParams extends ZodSchema | undefined
>(
  schemas: {
    body?: TBody;
    query?: TQuery;
    params?: TParams;
  },
  config: ValidatorConfig = {}
): RequestValidators<
  TBody extends ZodSchema ? z.infer<TBody> : unknown,
  TQuery extends ZodSchema ? z.infer<TQuery> : unknown,
  TParams extends ZodSchema ? z.infer<TParams> : unknown
> {
  const validators: RequestValidators = {};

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
export function response<T extends ZodSchema>(
  schema: T,
  config: ValidatorConfig = {}
): (data: unknown) => ValidationResult<z.infer<T>> {
  const sourceLabel = config.sourceLabel || "response";

  return (data: unknown): ValidationResult<z.infer<T>> => {
    return validate(schema, data, { source: "response", sourceLabel });
  };
}

/**
 * Create a response validation function
 */
export function validateResponse<T extends ZodSchema>(
  schema: T,
  config: ValidatorConfig = {}
) {
  return response(schema, { sourceLabel: "Response", ...config });
}

// ============================================================================
// Express/Framework Middleware Helpers
// ============================================================================

/**
 * Express middleware helper types
 */

export interface ExpressRequest {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

export interface ExpressResponse {
  status: (code: number) => ExpressResponse;
  json: (data: unknown) => void;
}

export type ExpressNext = (err?: unknown) => void;

export type ExpressRequestHandler<T> = (
  req: ExpressRequest & { [K in keyof T]?: T[K] },
  res: ExpressResponse,
  next: ExpressNext
) => void;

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
export function createBodyMiddleware<T extends ZodSchema>(
  schema: T,
  options: {
    /** Property name to attach validated data to request (default: 'validatedBody') */
    propertyName?: string;
    /** Custom error handler */
    onError?: (req: ExpressRequest, res: ExpressResponse, error: ValidationError) => void;
  } = {}
) {
  const propertyName = options.propertyName || "validatedBody";
  const validator = body(schema);

  return (req: ExpressRequest, res: ExpressResponse, next: ExpressNext): void => {
    const result = validator(req.body);

    if (!result.success) {
      if (options.onError) {
        options.onError(req, res, result);
      } else {
        res.status(400).json(result);
      }
      return;
    }

    // Attach validated data to request
    (req as Record<string, unknown>)[propertyName] = result.data;
    next();
  };
}

/**
 * Create Express middleware for query validation
 */
export function createQueryMiddleware<T extends ZodSchema>(
  schema: T,
  options: {
    propertyName?: string;
    onError?: (req: ExpressRequest, res: ExpressResponse, error: ValidationError) => void;
  } = {}
) {
  const propertyName = options.propertyName || "validatedQuery";
  const validator = query(schema);

  return (req: ExpressRequest, res: ExpressResponse, next: ExpressNext): void => {
    const result = validator(req.query);

    if (!result.success) {
      if (options.onError) {
        options.onError(req, res, result);
      } else {
        res.status(400).json(result);
      }
      return;
    }

    (req as Record<string, unknown>)[propertyName] = result.data;
    next();
  };
}

/**
 * Create Express middleware for path parameter validation
 */
export function createPathMiddleware<T extends ZodSchema>(
  schema: T,
  options: {
    propertyName?: string;
    onError?: (req: ExpressRequest, res: ExpressResponse, error: ValidationError) => void;
  } = {}
) {
  const propertyName = options.propertyName || "validatedParams";
  const validator = path(schema);

  return (req: ExpressRequest, res: ExpressResponse, next: ExpressNext): void => {
    const result = validator(req.params);

    if (!result.success) {
      if (options.onError) {
        options.onError(req, res, result);
      } else {
        res.status(400).json(result);
      }
      return;
    }

    (req as Record<string, unknown>)[propertyName] = result.data;
    next();
  };
}

/**
 * Create combined middleware for all sources
 */
export function createRequestMiddleware<TBody extends ZodSchema | undefined, TQuery extends ZodSchema | undefined, TParams extends ZodSchema | undefined>(
  schemas: {
    body?: TBody;
    query?: TQuery;
    params?: TParams;
  },
  options: {
    onError?: (req: ExpressRequest, res: ExpressResponse, error: ValidationError, source: ApiSource) => void;
  } = {}
): ExpressRequestHandler<{
  [K in keyof (TBody extends ZodSchema ? { body: z.infer<TBody> } : {}) &
    (TQuery extends ZodSchema ? { query: z.infer<TQuery> } : {}) &
    (TParams extends ZodSchema ? { params: z.infer<TParams> } : {})];
}> {
  const body = schemas.body ? createBodyMiddleware(schemas.body, { onError: options.onError }) : ((_req: ExpressRequest, _res: ExpressResponse, next: ExpressNext) => next());
  const query = schemas.query ? createQueryMiddleware(schemas.query, { onError: options.onError }) : ((_req: ExpressRequest, _res: ExpressResponse, next: ExpressNext) => next());
  const params = schemas.params ? createPathMiddleware(schemas.params, { onError: options.onError }) : ((_req: ExpressRequest, _res: ExpressResponse, next: ExpressNext) => next());

  return (req: ExpressRequest, res: ExpressResponse, next: ExpressNext): void => {
    body(req, res, (err1?: unknown) => {
      if (err1) return;
      query(req, res, (err2?: unknown) => {
        if (err2) return;
        params(req, res, (err3?: unknown) => {
          if (err3) return;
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

export const schemas = {
  /** UUID string */
  uuid: z.string().uuid(),

  /** Email string */
  email: z.string().email(),

  /** URL string */
  url: z.string().url(),

  /** Date string (ISO 8601) */
  dateString: z.string().datetime(),

  /** Integer */
  integer: z.number().int(),

  /** Positive integer */
  positiveInt: z.number().int().positive(),

  /** Non-negative integer */
  nonnegativeInt: z.number().int().min(0),

  /** Boolean (loose) */
  boolean: z.boolean(),

  /** Trimmed non-empty string */
  nonEmptyString: z.string().min(1).trim(),
};

// ============================================================================
// Exports
// ============================================================================

// Re-export Zod for convenience
export { z, ZodError, ZodSchema };
export type { ZodTypeDef };

// Default export is the validate function
export default validate;
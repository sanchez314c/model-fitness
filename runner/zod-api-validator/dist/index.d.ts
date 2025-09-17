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
import { z, ZodError, ZodSchema, ZodTypeDef } from "zod";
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
/**
 * Convert Zod schema to API validation result
 */
export declare function validate<T extends ZodSchema>(schema: T, data: unknown, config?: ValidatorConfig): ValidationResult<z.infer<T>>;
/**
 * Safe parse that returns result instead of throwing
 */
export declare function safeParse<T extends ZodSchema>(schema: T, data: unknown): ValidationResult<z.infer<T>>;
/**
 * Request body validator with type inference
 */
export declare function body<T extends ZodSchema>(schema: T, config?: ValidatorConfig): (data: unknown) => ValidationResult<z.infer<T>>;
/**
 * Create a body validation middleware-compatible function
 * Returns the validator function ready for use
 */
export declare function validateBody<T extends ZodSchema>(schema: T, config?: ValidatorConfig): (data: unknown) => ValidationResult<z.core.output<T>>;
/**
 * Pre-built query parameter schemas for common patterns
 */
/** Schema for parsing query params with comma-separated values */
export declare const commaSeparated: z.ZodPipe<z.ZodString, z.ZodTransform<string[], string>>;
/** Schema for parsing boolean query params (accepts true/false/1/0) */
export declare const queryBoolean: z.ZodPipe<z.ZodUnion<readonly [z.ZodLiteral<"true">, z.ZodLiteral<"false">, z.ZodLiteral<"1">, z.ZodLiteral<"0">]>, z.ZodTransform<boolean, "0" | "true" | "1" | "false">>;
/** Schema for parsing integer query params */
export declare const queryInteger: z.ZodPipe<z.ZodString, z.ZodTransform<number, string>>;
/** Schema for parsing float query params */
export declare const queryFloat: z.ZodPipe<z.ZodString, z.ZodTransform<number, string>>;
/** Common query param object schema */
export declare const paginationParams: z.ZodPipe<z.ZodObject<{
    page: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<number, string>>>;
    limit: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<number, string>>>;
}, z.core.$strip>, z.ZodTransform<{
    page: number;
    limit: number;
    offset: number;
}, {
    page: number;
    limit: number;
}>>;
/** Sort query parameter schema */
export declare const sortParams: z.ZodObject<{
    sort: z.ZodOptional<z.ZodString>;
    order: z.ZodOptional<z.ZodEnum<{
        asc: "asc";
        desc: "desc";
    }>>;
}, z.core.$strip>;
/**
 * Query parameter validator
 */
export declare function query<T extends ZodSchema>(schema: T, config?: ValidatorConfig): (data: unknown) => ValidationResult<z.infer<T>>;
/**
 * Create a query validation function ready for use
 */
export declare function validateQuery<T extends ZodSchema>(schema: T, config?: ValidatorConfig): (data: unknown) => ValidationResult<z.core.output<T>>;
/**
 * Define a path parameter schema with common patterns
 */
export declare function path<T extends ZodSchema>(schema: T, config?: ValidatorConfig): (data: unknown) => ValidationResult<z.infer<T>>;
/** Common path parameter schemas */
export declare const pathParams: {
    /** UUID path parameter */
    uuid: z.ZodString;
    /** Integer ID path parameter */
    id: z.ZodPipe<z.ZodString, z.ZodTransform<number, string>>;
    /** Slug path parameter (alphanumeric with hyphens) */
    slug: z.ZodString;
};
/**
 * Create a path parameter validation function
 */
export declare function validatePath<T extends ZodSchema>(schema: T, config?: ValidatorConfig): (data: unknown) => ValidationResult<z.core.output<T>>;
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
export declare function createRequestValidators<TBody extends ZodSchema | undefined, TQuery extends ZodSchema | undefined, TParams extends ZodSchema | undefined>(schemas: {
    body?: TBody;
    query?: TQuery;
    params?: TParams;
}, config?: ValidatorConfig): RequestValidators<TBody extends ZodSchema ? z.infer<TBody> : unknown, TQuery extends ZodSchema ? z.infer<TQuery> : unknown, TParams extends ZodSchema ? z.infer<TParams> : unknown>;
/**
 * Response validator helper
 *
 * Note: Response validation is typically used for documentation /
 * OpenAPI schema generation rather than runtime validation
 */
export declare function response<T extends ZodSchema>(schema: T, config?: ValidatorConfig): (data: unknown) => ValidationResult<z.infer<T>>;
/**
 * Create a response validation function
 */
export declare function validateResponse<T extends ZodSchema>(schema: T, config?: ValidatorConfig): (data: unknown) => ValidationResult<z.core.output<T>>;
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
export type ExpressRequestHandler<T> = (req: ExpressRequest & {
    [K in keyof T]?: T[K];
}, res: ExpressResponse, next: ExpressNext) => void;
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
export declare function createBodyMiddleware<T extends ZodSchema>(schema: T, options?: {
    /** Property name to attach validated data to request (default: 'validatedBody') */
    propertyName?: string;
    /** Custom error handler */
    onError?: (req: ExpressRequest, res: ExpressResponse, error: ValidationError) => void;
}): (req: ExpressRequest, res: ExpressResponse, next: ExpressNext) => void;
/**
 * Create Express middleware for query validation
 */
export declare function createQueryMiddleware<T extends ZodSchema>(schema: T, options?: {
    propertyName?: string;
    onError?: (req: ExpressRequest, res: ExpressResponse, error: ValidationError) => void;
}): (req: ExpressRequest, res: ExpressResponse, next: ExpressNext) => void;
/**
 * Create Express middleware for path parameter validation
 */
export declare function createPathMiddleware<T extends ZodSchema>(schema: T, options?: {
    propertyName?: string;
    onError?: (req: ExpressRequest, res: ExpressResponse, error: ValidationError) => void;
}): (req: ExpressRequest, res: ExpressResponse, next: ExpressNext) => void;
/**
 * Create combined middleware for all sources
 */
export declare function createRequestMiddleware<TBody extends ZodSchema | undefined, TQuery extends ZodSchema | undefined, TParams extends ZodSchema | undefined>(schemas: {
    body?: TBody;
    query?: TQuery;
    params?: TParams;
}, options?: {
    onError?: (req: ExpressRequest, res: ExpressResponse, error: ValidationError, source: ApiSource) => void;
}): ExpressRequestHandler<{
    [K in keyof (TBody extends ZodSchema ? {
        body: z.infer<TBody>;
    } : {}) & (TQuery extends ZodSchema ? {
        query: z.infer<TQuery>;
    } : {}) & (TParams extends ZodSchema ? {
        params: z.infer<TParams>;
    } : {})]: ;
}>;
/** Pre-built schemas for common API patterns */
export declare const schemas: {
    /** UUID string */
    uuid: z.ZodString;
    /** Email string */
    email: z.ZodString;
    /** URL string */
    url: z.ZodString;
    /** Date string (ISO 8601) */
    dateString: z.ZodString;
    /** Integer */
    integer: z.ZodNumber;
    /** Positive integer */
    positiveInt: z.ZodNumber;
    /** Non-negative integer */
    nonnegativeInt: z.ZodNumber;
    /** Boolean (loose) */
    boolean: z.ZodBoolean;
    /** Trimmed non-empty string */
    nonEmptyString: z.ZodString;
};
export { z, ZodError, ZodSchema };
export type { ZodTypeDef };
export default validate;
//# sourceMappingURL=index.d.ts.map
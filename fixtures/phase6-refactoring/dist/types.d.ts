export interface User {
    id: number;
    username: string;
    email: string;
    created_at: string;
}
export interface Post {
    id: number;
    title: string;
    body: string;
    author_id: number;
    created_at: string;
    updated_at: string;
}
export interface ApiResponse<T> {
    success: boolean;
    data: T | null;
    error: string | null;
}
export interface PaginationOptions {
    page: number;
    limit: number;
}
export interface PaginatedResult<T> {
    items: T[];
    total: number;
    page: number;
    limit: number;
    has_more: boolean;
}
export interface DbConfig {
    path: string;
    verbose: boolean;
    wal_mode: boolean;
}
//# sourceMappingURL=types.d.ts.map
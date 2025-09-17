export interface User {
    id: number;
    username: string;
    email: string;
    password_hash: string;
    role: "admin" | "author" | "reader";
    created_at: string;
    updated_at: string;
}
export interface Post {
    id: number;
    title: string;
    slug: string;
    body: string;
    author_id: number;
    status: "draft" | "published" | "archived";
    published_at: string | null;
    created_at: string;
    updated_at: string;
}
export interface Comment {
    id: number;
    post_id: number;
    user_id: number;
    body: string;
    parent_id: number | null;
    created_at: string;
    updated_at: string;
}
export interface ApiResponse<T> {
    success: boolean;
    data: T | null;
    error: string | null;
    meta?: PaginationMeta;
}
export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    has_more: boolean;
}
export interface PaginationOptions {
    page: number;
    limit: number;
}
export interface AppConfig {
    port: number;
    dbPath: string;
    jwtSecret: string;
    jwtExpiresIn: string;
    logLevel: string;
}

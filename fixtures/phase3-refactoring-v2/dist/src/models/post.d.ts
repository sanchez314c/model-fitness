import { Post, ApiResponse, PaginationOptions, PaginationMeta } from "../types";
declare class PostModel {
    static getAll(pagination?: PaginationOptions): {
        items: Post[];
        meta: PaginationMeta;
    };
    static getById(id: number): ApiResponse<Post>;
    static getBySlug(slug: string): ApiResponse<Post>;
    static getPublished(pagination?: PaginationOptions): Post[];
    static create(title: string, body: string, authorId: number, status?: string): ApiResponse<Post>;
    static update(id: number, updates: Partial<Pick<Post, "title" | "body" | "status">>): ApiResponse<Post>;
    static remove(id: number): ApiResponse<boolean>;
    static search(keyword: string, status?: string): ApiResponse<Post[]>;
    static getCommentCount(postId: number): number;
}
export = PostModel;

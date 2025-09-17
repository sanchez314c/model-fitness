import { Post, PaginationOptions, PaginatedResult, ApiResponse } from "../types";
declare class PostModel {
    static getAll(pagination?: PaginationOptions): PaginatedResult<Post>;
    static getById(id: number): ApiResponse<Post>;
    static getByAuthor(authorId: number, pagination?: PaginationOptions): PaginatedResult<Post>;
    static create(title: string, body: string, authorId: number): ApiResponse<Post>;
    static update(id: number, updates: Partial<Pick<Post, "title" | "body">>): ApiResponse<Post>;
    static delete(id: number): ApiResponse<boolean>;
    static search(keyword: string): ApiResponse<Post[]>;
}
export default PostModel;
//# sourceMappingURL=post.d.ts.map
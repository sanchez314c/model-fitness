import { Comment, ApiResponse, PaginationOptions } from "../types";
declare class CommentModel {
    static getByPost(postId: number, pagination?: PaginationOptions): Comment[];
    static getById(id: number): ApiResponse<Comment>;
    static getReplies(commentId: number): Comment[];
    static getRecent(limit?: number): {
        items: Comment[];
        meta: {
            page: number;
            limit: number;
            total: number;
            has_more: boolean;
        };
    };
    static create(postId: number, userId: number, body: string, parentId?: number): ApiResponse<Comment>;
    static update(id: number, body: string): ApiResponse<Comment>;
    static remove(id: number): ApiResponse<boolean>;
}
export = CommentModel;

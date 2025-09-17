import { User, ApiResponse, PaginationOptions, PaginationMeta } from "../types";
declare class UserModel {
    static getAll(pagination?: PaginationOptions): {
        items: User[];
        meta: PaginationMeta;
    };
    static getById(id: number): ApiResponse<User>;
    static getByUsername(username: string): ApiResponse<User>;
    static getByEmail(email: string): ApiResponse<User>;
    static create(username: string, email: string, passwordHash: string, role?: string): ApiResponse<User>;
    static update(id: number, updates: Partial<Pick<User, "username" | "email" | "role">>): ApiResponse<User>;
    static remove(id: number): ApiResponse<boolean>;
    static getPostCount(userId: number): number;
}
export = UserModel;

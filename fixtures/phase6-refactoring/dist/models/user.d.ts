import { User, PaginationOptions, PaginatedResult, ApiResponse } from "../types";
declare class UserModel {
    static getAll(pagination?: PaginationOptions): PaginatedResult<User>;
    static getById(id: number): ApiResponse<User>;
    static getByUsername(username: string): ApiResponse<User>;
    static getByEmail(email: string): ApiResponse<User>;
    static create(username: string, email: string): ApiResponse<User>;
    static delete(id: number): ApiResponse<boolean>;
    static getPostCount(userId: number): number;
}
export default UserModel;
//# sourceMappingURL=user.d.ts.map
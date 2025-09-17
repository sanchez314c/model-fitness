import { User, Post, PaginationOptions, PaginatedResult } from "./types";
/**
 * fetchUserData - Generic data fetcher that queries the database.
 * Used across the entire project for all read operations.
 */
declare function fetchUserData<T>(table: string, conditions?: Record<string, unknown>, pagination?: PaginationOptions): PaginatedResult<T>;
declare function insertUser(username: string, email: string): User;
declare function insertPost(title: string, body: string, authorId: number): Post;
declare function updatePost(id: number, updates: Partial<Pick<Post, "title" | "body">>): Post | null;
declare function deleteRecord(table: string, id: number): boolean;
declare function searchPosts(keyword: string): Post[];
declare function getUserPostCount(userId: number): number;
declare function closeDb(): void;
export { fetchUserData, insertUser, insertPost, updatePost, deleteRecord, searchPosts, getUserPostCount, closeDb, };
//# sourceMappingURL=db.d.ts.map
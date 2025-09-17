import { Post, PaginationOptions, PaginatedResult, ApiResponse } from "../types";
import { getData, insertPost, updatePost, deleteRecord, searchPosts, wrapResponse } from "../api";

const logger = require("../utils/logger");

class PostModel {
  static getAll(pagination?: PaginationOptions): PaginatedResult<Post> {
    logger.debug("PostModel.getAll called");
    return getData<Post>("posts", undefined, pagination);
  }

  static getById(id: number): ApiResponse<Post> {
    const result = getData<Post>("posts", { id });
    if (result.items.length === 0) {
      return wrapResponse<Post>(null, `Post with id ${id} not found`);
    }
    return wrapResponse(result.items[0]);
  }

  static getByAuthor(authorId: number, pagination?: PaginationOptions): PaginatedResult<Post> {
    return getData<Post>("posts", { author_id: authorId }, pagination);
  }

  static create(title: string, body: string, authorId: number): ApiResponse<Post> {
    try {
      const post = insertPost(title, body, authorId);
      logger.info(`Created post: "${post.title}" (id: ${post.id})`);
      return wrapResponse(post);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      logger.error(`Failed to create post: ${message}`);
      return wrapResponse<Post>(null, message);
    }
  }

  static update(id: number, updates: Partial<Pick<Post, "title" | "body">>): ApiResponse<Post> {
    const post = updatePost(id, updates);
    if (!post) {
      return wrapResponse<Post>(null, `Post ${id} not found or no changes provided`);
    }
    return wrapResponse(post);
  }

  static delete(id: number): ApiResponse<boolean> {
    const success = deleteRecord("posts", id);
    if (!success) {
      return wrapResponse<boolean>(false, `Post ${id} not found or already deleted`);
    }
    return wrapResponse(true);
  }

  static search(keyword: string): ApiResponse<Post[]> {
    const posts = searchPosts(keyword);
    return wrapResponse(posts);
  }
}

export = PostModel;

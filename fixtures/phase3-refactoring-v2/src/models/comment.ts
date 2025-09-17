// Comment model - wraps database queries with business logic

import { Comment, ApiResponse, PaginationOptions } from "../types";
import {
  fetchUserData,
  findCommentById,
  getCommentsByPost,
  getCommentReplies,
  createComment,
  updateComment,
  deleteComment,
  findPostById,
  wrapResponse,
} from "../utils/db";

const logger = require("../utils/logger");

class CommentModel {
  static getByPost(postId: number, pagination?: PaginationOptions): Comment[] {
    // Verify post exists first
    const post = findPostById(postId);
    if (!post) {
      logger.warn(`Comment query for non-existent post: ${postId}`);
      return [];
    }
    return getCommentsByPost(postId, pagination);
  }

  static getById(id: number): ApiResponse<Comment> {
    const comment = findCommentById(id);
    if (!comment) {
      return wrapResponse<Comment>(null, `Comment with id ${id} not found`);
    }
    return wrapResponse(comment);
  }

  static getReplies(commentId: number): Comment[] {
    return getCommentReplies(commentId);
  }

  static getRecent(limit: number = 10): { items: Comment[]; meta: { page: number; limit: number; total: number; has_more: boolean } } {
    // Uses fetchUserData() - one of 7 call sites for rename task
    return fetchUserData<Comment>("comments", undefined, { page: 1, limit });
  }

  static create(
    postId: number,
    userId: number,
    body: string,
    parentId?: number
  ): ApiResponse<Comment> {
    try {
      // Verify post exists
      const post = findPostById(postId);
      if (!post) {
        return wrapResponse<Comment>(null, `Post ${postId} not found`);
      }

      // Verify parent comment exists if replying
      if (parentId) {
        const parent = findCommentById(parentId);
        if (!parent) {
          return wrapResponse<Comment>(null, `Parent comment ${parentId} not found`);
        }
        if (parent.post_id !== postId) {
          return wrapResponse<Comment>(null, "Parent comment belongs to a different post");
        }
      }

      const comment = createComment(postId, userId, body, parentId);
      logger.info(`Created comment id: ${comment.id} on post ${postId}`);
      return wrapResponse(comment);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      logger.error(`Failed to create comment: ${message}`);
      return wrapResponse<Comment>(null, message);
    }
  }

  static update(id: number, body: string): ApiResponse<Comment> {
    const existing = findCommentById(id);
    if (!existing) {
      return wrapResponse<Comment>(null, `Comment ${id} not found`);
    }

    const comment = updateComment(id, body);
    if (!comment) {
      return wrapResponse<Comment>(null, "Failed to update comment");
    }
    return wrapResponse(comment);
  }

  static remove(id: number): ApiResponse<boolean> {
    const success = deleteComment(id);
    if (!success) {
      return wrapResponse<boolean>(false, `Comment ${id} not found or already deleted`);
    }
    return wrapResponse(true);
  }
}

export = CommentModel;

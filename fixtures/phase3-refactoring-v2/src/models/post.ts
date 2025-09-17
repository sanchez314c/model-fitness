// Post model - wraps database queries with business logic

import { Post, ApiResponse, PaginationOptions, PaginationMeta } from "../types";
import {
  fetchUserData,
  findPostById,
  findPostBySlug,
  createPost,
  updatePost,
  deletePost,
  searchPosts,
  getPublishedPosts,
  countCommentsByPost,
  wrapResponse,
} from "../utils/db";

const logger = require("../utils/logger");

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

class PostModel {
  static getAll(pagination?: PaginationOptions): { items: Post[]; meta: PaginationMeta } {
    logger.debug("PostModel.getAll called");
    // Uses fetchUserData() - one of 7 call sites for rename task
    return fetchUserData<Post>("posts", undefined, pagination);
  }

  static getById(id: number): ApiResponse<Post> {
    const post = findPostById(id);
    if (!post) {
      return wrapResponse<Post>(null, `Post with id ${id} not found`);
    }
    return wrapResponse(post);
  }

  static getBySlug(slug: string): ApiResponse<Post> {
    const post = findPostBySlug(slug);
    if (!post) {
      return wrapResponse<Post>(null, `Post '${slug}' not found`);
    }
    return wrapResponse(post);
  }

  static getPublished(pagination?: PaginationOptions): Post[] {
    return getPublishedPosts(pagination);
  }

  static create(
    title: string,
    body: string,
    authorId: number,
    status: string = "draft"
  ): ApiResponse<Post> {
    try {
      const slug = slugify(title);

      // Check for duplicate slug
      if (findPostBySlug(slug)) {
        return wrapResponse<Post>(null, `A post with slug '${slug}' already exists`);
      }

      const post = createPost(title, slug, body, authorId, status);
      logger.info(`Created post: "${post.title}" (id: ${post.id})`);
      return wrapResponse(post);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      logger.error(`Failed to create post: ${message}`);
      return wrapResponse<Post>(null, message);
    }
  }

  static update(
    id: number,
    updates: Partial<Pick<Post, "title" | "body" | "status">>
  ): ApiResponse<Post> {
    const existing = findPostById(id);
    if (!existing) {
      return wrapResponse<Post>(null, `Post ${id} not found`);
    }

    // Regenerate slug if title changes
    const dbUpdates: Partial<Pick<Post, "title" | "slug" | "body" | "status">> = { ...updates };
    if (updates.title) {
      dbUpdates.slug = slugify(updates.title);
    }

    const post = updatePost(id, dbUpdates);
    if (!post) {
      return wrapResponse<Post>(null, "No changes provided");
    }
    return wrapResponse(post);
  }

  static remove(id: number): ApiResponse<boolean> {
    const success = deletePost(id);
    if (!success) {
      return wrapResponse<boolean>(false, `Post ${id} not found or already deleted`);
    }
    return wrapResponse(true);
  }

  static search(keyword: string, status?: string): ApiResponse<Post[]> {
    const posts = searchPosts(keyword, status);
    return wrapResponse(posts);
  }

  static getCommentCount(postId: number): number {
    return countCommentsByPost(postId);
  }
}

export = PostModel;

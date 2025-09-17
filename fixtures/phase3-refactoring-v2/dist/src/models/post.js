"use strict";
// Post model - wraps database queries with business logic
const db_1 = require("../utils/db");
const logger = require("../utils/logger");
function slugify(title) {
    return title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}
class PostModel {
    static getAll(pagination) {
        logger.debug("PostModel.getAll called");
        // Uses fetchUserData() - one of 7 call sites for rename task
        return (0, db_1.fetchUserData)("posts", undefined, pagination);
    }
    static getById(id) {
        const post = (0, db_1.findPostById)(id);
        if (!post) {
            return (0, db_1.wrapResponse)(null, `Post with id ${id} not found`);
        }
        return (0, db_1.wrapResponse)(post);
    }
    static getBySlug(slug) {
        const post = (0, db_1.findPostBySlug)(slug);
        if (!post) {
            return (0, db_1.wrapResponse)(null, `Post '${slug}' not found`);
        }
        return (0, db_1.wrapResponse)(post);
    }
    static getPublished(pagination) {
        return (0, db_1.getPublishedPosts)(pagination);
    }
    static create(title, body, authorId, status = "draft") {
        try {
            const slug = slugify(title);
            // Check for duplicate slug
            if ((0, db_1.findPostBySlug)(slug)) {
                return (0, db_1.wrapResponse)(null, `A post with slug '${slug}' already exists`);
            }
            const post = (0, db_1.createPost)(title, slug, body, authorId, status);
            logger.info(`Created post: "${post.title}" (id: ${post.id})`);
            return (0, db_1.wrapResponse)(post);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Unknown error";
            logger.error(`Failed to create post: ${message}`);
            return (0, db_1.wrapResponse)(null, message);
        }
    }
    static update(id, updates) {
        const existing = (0, db_1.findPostById)(id);
        if (!existing) {
            return (0, db_1.wrapResponse)(null, `Post ${id} not found`);
        }
        // Regenerate slug if title changes
        const dbUpdates = { ...updates };
        if (updates.title) {
            dbUpdates.slug = slugify(updates.title);
        }
        const post = (0, db_1.updatePost)(id, dbUpdates);
        if (!post) {
            return (0, db_1.wrapResponse)(null, "No changes provided");
        }
        return (0, db_1.wrapResponse)(post);
    }
    static remove(id) {
        const success = (0, db_1.deletePost)(id);
        if (!success) {
            return (0, db_1.wrapResponse)(false, `Post ${id} not found or already deleted`);
        }
        return (0, db_1.wrapResponse)(true);
    }
    static search(keyword, status) {
        const posts = (0, db_1.searchPosts)(keyword, status);
        return (0, db_1.wrapResponse)(posts);
    }
    static getCommentCount(postId) {
        return (0, db_1.countCommentsByPost)(postId);
    }
}
module.exports = PostModel;
//# sourceMappingURL=post.js.map
"use strict";
// Comment model - wraps database queries with business logic
const db_1 = require("../utils/db");
const logger = require("../utils/logger");
class CommentModel {
    static getByPost(postId, pagination) {
        // Verify post exists first
        const post = (0, db_1.findPostById)(postId);
        if (!post) {
            logger.warn(`Comment query for non-existent post: ${postId}`);
            return [];
        }
        return (0, db_1.getCommentsByPost)(postId, pagination);
    }
    static getById(id) {
        const comment = (0, db_1.findCommentById)(id);
        if (!comment) {
            return (0, db_1.wrapResponse)(null, `Comment with id ${id} not found`);
        }
        return (0, db_1.wrapResponse)(comment);
    }
    static getReplies(commentId) {
        return (0, db_1.getCommentReplies)(commentId);
    }
    static getRecent(limit = 10) {
        // Uses fetchUserData() - one of 7 call sites for rename task
        return (0, db_1.fetchUserData)("comments", undefined, { page: 1, limit });
    }
    static create(postId, userId, body, parentId) {
        try {
            // Verify post exists
            const post = (0, db_1.findPostById)(postId);
            if (!post) {
                return (0, db_1.wrapResponse)(null, `Post ${postId} not found`);
            }
            // Verify parent comment exists if replying
            if (parentId) {
                const parent = (0, db_1.findCommentById)(parentId);
                if (!parent) {
                    return (0, db_1.wrapResponse)(null, `Parent comment ${parentId} not found`);
                }
                if (parent.post_id !== postId) {
                    return (0, db_1.wrapResponse)(null, "Parent comment belongs to a different post");
                }
            }
            const comment = (0, db_1.createComment)(postId, userId, body, parentId);
            logger.info(`Created comment id: ${comment.id} on post ${postId}`);
            return (0, db_1.wrapResponse)(comment);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Unknown error";
            logger.error(`Failed to create comment: ${message}`);
            return (0, db_1.wrapResponse)(null, message);
        }
    }
    static update(id, body) {
        const existing = (0, db_1.findCommentById)(id);
        if (!existing) {
            return (0, db_1.wrapResponse)(null, `Comment ${id} not found`);
        }
        const comment = (0, db_1.updateComment)(id, body);
        if (!comment) {
            return (0, db_1.wrapResponse)(null, "Failed to update comment");
        }
        return (0, db_1.wrapResponse)(comment);
    }
    static remove(id) {
        const success = (0, db_1.deleteComment)(id);
        if (!success) {
            return (0, db_1.wrapResponse)(false, `Comment ${id} not found or already deleted`);
        }
        return (0, db_1.wrapResponse)(true);
    }
}
module.exports = CommentModel;
//# sourceMappingURL=comment.js.map
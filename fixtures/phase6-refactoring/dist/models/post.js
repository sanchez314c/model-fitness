import { fetchUserData, insertPost, updatePost, deleteRecord, searchPosts } from "../db";
import { wrapResponse } from "../api";
import logger from "../utils/logger";
class PostModel {
    static getAll(pagination) {
        logger.debug("PostModel.getAll called");
        return fetchUserData("posts", undefined, pagination);
    }
    static getById(id) {
        const result = fetchUserData("posts", { id });
        if (result.items.length === 0) {
            return wrapResponse(null, `Post with id ${id} not found`);
        }
        return wrapResponse(result.items[0]);
    }
    static getByAuthor(authorId, pagination) {
        return fetchUserData("posts", { author_id: authorId }, pagination);
    }
    static create(title, body, authorId) {
        try {
            const post = insertPost(title, body, authorId);
            logger.info(`Created post: "${post.title}" (id: ${post.id})`);
            return wrapResponse(post);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Unknown error";
            logger.error(`Failed to create post: ${message}`);
            return wrapResponse(null, message);
        }
    }
    static update(id, updates) {
        const post = updatePost(id, updates);
        if (!post) {
            return wrapResponse(null, `Post ${id} not found or no changes provided`);
        }
        return wrapResponse(post);
    }
    static delete(id) {
        const success = deleteRecord("posts", id);
        if (!success) {
            return wrapResponse(false, `Post ${id} not found or already deleted`);
        }
        return wrapResponse(true);
    }
    static search(keyword) {
        const posts = searchPosts(keyword);
        return wrapResponse(posts);
    }
}
export default PostModel;
//# sourceMappingURL=post.js.map
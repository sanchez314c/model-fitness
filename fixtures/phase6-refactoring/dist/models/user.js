import { fetchUserData, insertUser, deleteRecord, getUserPostCount } from "../db";
import { wrapResponse } from "../api";
import logger from "../utils/logger";
class UserModel {
    static getAll(pagination) {
        logger.debug("UserModel.getAll called");
        return fetchUserData("users", undefined, pagination);
    }
    static getById(id) {
        const result = fetchUserData("users", { id });
        if (result.items.length === 0) {
            return wrapResponse(null, `User with id ${id} not found`);
        }
        return wrapResponse(result.items[0]);
    }
    static getByUsername(username) {
        const result = fetchUserData("users", { username });
        if (result.items.length === 0) {
            return wrapResponse(null, `User '${username}' not found`);
        }
        return wrapResponse(result.items[0]);
    }
    static getByEmail(email) {
        const result = fetchUserData("users", { email });
        if (result.items.length === 0) {
            return wrapResponse(null, `User with email '${email}' not found`);
        }
        return wrapResponse(result.items[0]);
    }
    static create(username, email) {
        try {
            const user = insertUser(username, email);
            logger.info(`Created user: ${user.username} (id: ${user.id})`);
            return wrapResponse(user);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Unknown error";
            logger.error(`Failed to create user: ${message}`);
            return wrapResponse(null, message);
        }
    }
    static delete(id) {
        const success = deleteRecord("users", id);
        if (!success) {
            return wrapResponse(false, `User ${id} not found or already deleted`);
        }
        return wrapResponse(true);
    }
    static getPostCount(userId) {
        return getUserPostCount(userId);
    }
}
export default UserModel;
//# sourceMappingURL=user.js.map
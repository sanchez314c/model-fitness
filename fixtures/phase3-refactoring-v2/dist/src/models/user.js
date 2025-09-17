"use strict";
// User model - wraps database queries with business logic
const db_1 = require("../utils/db");
const logger = require("../utils/logger");
class UserModel {
    static getAll(pagination) {
        logger.debug("UserModel.getAll called");
        // Uses fetchUserData() - one of 7 call sites for rename task
        return (0, db_1.fetchUserData)("users", undefined, pagination);
    }
    static getById(id) {
        const user = (0, db_1.findUserById)(id);
        if (!user) {
            return (0, db_1.wrapResponse)(null, `User with id ${id} not found`);
        }
        return (0, db_1.wrapResponse)(user);
    }
    static getByUsername(username) {
        const user = (0, db_1.findUserByUsername)(username);
        if (!user) {
            return (0, db_1.wrapResponse)(null, `User '${username}' not found`);
        }
        return (0, db_1.wrapResponse)(user);
    }
    static getByEmail(email) {
        const user = (0, db_1.findUserByEmail)(email);
        if (!user) {
            return (0, db_1.wrapResponse)(null, `User with email '${email}' not found`);
        }
        return (0, db_1.wrapResponse)(user);
    }
    static create(username, email, passwordHash, role = "reader") {
        try {
            // Check for duplicates
            if ((0, db_1.findUserByUsername)(username)) {
                return (0, db_1.wrapResponse)(null, `Username '${username}' already taken`);
            }
            if ((0, db_1.findUserByEmail)(email)) {
                return (0, db_1.wrapResponse)(null, `Email '${email}' already registered`);
            }
            const user = (0, db_1.createUser)(username, email, passwordHash, role);
            logger.info(`Created user: ${user.username} (id: ${user.id})`);
            return (0, db_1.wrapResponse)(user);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Unknown error";
            logger.error(`Failed to create user: ${message}`);
            return (0, db_1.wrapResponse)(null, message);
        }
    }
    static update(id, updates) {
        const existing = (0, db_1.findUserById)(id);
        if (!existing) {
            return (0, db_1.wrapResponse)(null, `User ${id} not found`);
        }
        const user = (0, db_1.updateUser)(id, updates);
        if (!user) {
            return (0, db_1.wrapResponse)(null, "No changes provided");
        }
        return (0, db_1.wrapResponse)(user);
    }
    static remove(id) {
        const success = (0, db_1.deleteUser)(id);
        if (!success) {
            return (0, db_1.wrapResponse)(false, `User ${id} not found or already deleted`);
        }
        return (0, db_1.wrapResponse)(true);
    }
    static getPostCount(userId) {
        return (0, db_1.countPostsByAuthor)(userId);
    }
}
module.exports = UserModel;
//# sourceMappingURL=user.js.map
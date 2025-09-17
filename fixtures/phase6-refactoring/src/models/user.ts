import { User, PaginationOptions, PaginatedResult, ApiResponse } from "../types";
import { getData, insertUser, deleteRecord, wrapResponse, getUserPostCount } from "../api";

const logger = require("../utils/logger");

class UserModel {
  static getAll(pagination?: PaginationOptions): PaginatedResult<User> {
    logger.debug("UserModel.getAll called");
    return getData<User>("users", undefined, pagination);
  }

  static getById(id: number): ApiResponse<User> {
    const result = getData<User>("users", { id });
    if (result.items.length === 0) {
      return wrapResponse<User>(null, `User with id ${id} not found`);
    }
    return wrapResponse(result.items[0]);
  }

  static getByUsername(username: string): ApiResponse<User> {
    const result = getData<User>("users", { username });
    if (result.items.length === 0) {
      return wrapResponse<User>(null, `User '${username}' not found`);
    }
    return wrapResponse(result.items[0]);
  }

  static getByEmail(email: string): ApiResponse<User> {
    const result = getData<User>("users", { email });
    if (result.items.length === 0) {
      return wrapResponse<User>(null, `User with email '${email}' not found`);
    }
    return wrapResponse(result.items[0]);
  }

  static create(username: string, email: string): ApiResponse<User> {
    try {
      const user = insertUser(username, email);
      logger.info(`Created user: ${user.username} (id: ${user.id})`);
      return wrapResponse(user);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      logger.error(`Failed to create user: ${message}`);
      return wrapResponse<User>(null, message);
    }
  }

  static delete(id: number): ApiResponse<boolean> {
    const success = deleteRecord("users", id);
    if (!success) {
      return wrapResponse<boolean>(false, `User ${id} not found or already deleted`);
    }
    return wrapResponse(true);
  }

  static getPostCount(userId: number): number {
    return getUserPostCount(userId);
  }
}

export = UserModel;

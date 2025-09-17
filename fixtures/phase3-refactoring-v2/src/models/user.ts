// User model - wraps database queries with business logic

import { User, ApiResponse, PaginationOptions, PaginationMeta } from "../types";
import {
  fetchUserData,
  findUserById,
  findUserByUsername,
  findUserByEmail,
  createUser,
  updateUser,
  deleteUser,
  countPostsByAuthor,
  wrapResponse,
} from "../utils/db";

const logger = require("../utils/logger");

class UserModel {
  static getAll(pagination?: PaginationOptions): { items: User[]; meta: PaginationMeta } {
    logger.debug("UserModel.getAll called");
    // Uses fetchUserData() - one of 7 call sites for rename task
    return fetchUserData<User>("users", undefined, pagination);
  }

  static getById(id: number): ApiResponse<User> {
    const user = findUserById(id);
    if (!user) {
      return wrapResponse<User>(null, `User with id ${id} not found`);
    }
    return wrapResponse(user);
  }

  static getByUsername(username: string): ApiResponse<User> {
    const user = findUserByUsername(username);
    if (!user) {
      return wrapResponse<User>(null, `User '${username}' not found`);
    }
    return wrapResponse(user);
  }

  static getByEmail(email: string): ApiResponse<User> {
    const user = findUserByEmail(email);
    if (!user) {
      return wrapResponse<User>(null, `User with email '${email}' not found`);
    }
    return wrapResponse(user);
  }

  static create(
    username: string,
    email: string,
    passwordHash: string,
    role: string = "reader"
  ): ApiResponse<User> {
    try {
      // Check for duplicates
      if (findUserByUsername(username)) {
        return wrapResponse<User>(null, `Username '${username}' already taken`);
      }
      if (findUserByEmail(email)) {
        return wrapResponse<User>(null, `Email '${email}' already registered`);
      }

      const user = createUser(username, email, passwordHash, role);
      logger.info(`Created user: ${user.username} (id: ${user.id})`);
      return wrapResponse(user);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      logger.error(`Failed to create user: ${message}`);
      return wrapResponse<User>(null, message);
    }
  }

  static update(
    id: number,
    updates: Partial<Pick<User, "username" | "email" | "role">>
  ): ApiResponse<User> {
    const existing = findUserById(id);
    if (!existing) {
      return wrapResponse<User>(null, `User ${id} not found`);
    }

    const user = updateUser(id, updates);
    if (!user) {
      return wrapResponse<User>(null, "No changes provided");
    }
    return wrapResponse(user);
  }

  static remove(id: number): ApiResponse<boolean> {
    const success = deleteUser(id);
    if (!success) {
      return wrapResponse<boolean>(false, `User ${id} not found or already deleted`);
    }
    return wrapResponse(true);
  }

  static getPostCount(userId: number): number {
    return countPostsByAuthor(userId);
  }
}

export = UserModel;

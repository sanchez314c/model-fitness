import { DbConfig } from "./types";

const path = require("path");

const DEFAULT_DB_PATH = path.join(__dirname, "..", "data", "app.db");

function createDbConfig(overrides?: Partial<DbConfig>): DbConfig {
  return {
    path: overrides?.path || process.env.DB_PATH || DEFAULT_DB_PATH,
    verbose: overrides?.verbose ?? (process.env.DB_VERBOSE === "true"),
    wal_mode: overrides?.wal_mode ?? true,
  };
}

function getConnectionString(config: DbConfig): string {
  return config.path;
}

function validateConfig(config: DbConfig): boolean {
  if (!config.path || config.path.trim() === "") {
    throw new Error("Database path cannot be empty");
  }
  return true;
}

export { createDbConfig, getConnectionString, validateConfig, DEFAULT_DB_PATH };

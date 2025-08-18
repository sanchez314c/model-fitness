// Simple logging utility

const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
} as const;

type LogLevel = keyof typeof LOG_LEVELS;

const config = require("../config");

let currentLevel: LogLevel = (config.logLevel || "INFO").toUpperCase() as LogLevel;

function timestamp(): string {
  return new Date().toISOString();
}

function setLevel(level: LogLevel): void {
  currentLevel = level;
}

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[currentLevel];
}

function debug(message: string, ...args: unknown[]): void {
  if (shouldLog("DEBUG")) {
    console.log(`[${timestamp()}] DEBUG: ${message}`, ...args);
  }
}

function info(message: string, ...args: unknown[]): void {
  if (shouldLog("INFO")) {
    console.log(`[${timestamp()}] INFO: ${message}`, ...args);
  }
}

function warn(message: string, ...args: unknown[]): void {
  if (shouldLog("WARN")) {
    console.warn(`[${timestamp()}] WARN: ${message}`, ...args);
  }
}

function error(message: string, ...args: unknown[]): void {
  if (shouldLog("ERROR")) {
    console.error(`[${timestamp()}] ERROR: ${message}`, ...args);
  }
}

const logger = { debug, info, warn, error, setLevel };

export = logger;

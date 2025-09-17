"use strict";
// Simple logging utility
const LOG_LEVELS = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3,
};
const config = require("../config");
let currentLevel = (config.logLevel || "INFO").toUpperCase();
function timestamp() {
    return new Date().toISOString();
}
function setLevel(level) {
    currentLevel = level;
}
function shouldLog(level) {
    return LOG_LEVELS[level] >= LOG_LEVELS[currentLevel];
}
function debug(message, ...args) {
    if (shouldLog("DEBUG")) {
        console.log(`[${timestamp()}] DEBUG: ${message}`, ...args);
    }
}
function info(message, ...args) {
    if (shouldLog("INFO")) {
        console.log(`[${timestamp()}] INFO: ${message}`, ...args);
    }
}
function warn(message, ...args) {
    if (shouldLog("WARN")) {
        console.warn(`[${timestamp()}] WARN: ${message}`, ...args);
    }
}
function error(message, ...args) {
    if (shouldLog("ERROR")) {
        console.error(`[${timestamp()}] ERROR: ${message}`, ...args);
    }
}
const logger = { debug, info, warn, error, setLevel };
module.exports = logger;
//# sourceMappingURL=logger.js.map
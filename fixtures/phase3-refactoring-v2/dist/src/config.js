"use strict";
// Configuration from environment variables
const path = require("path");
const DEFAULT_DB_PATH = path.join(__dirname, "..", "data", "blog.db");
function loadConfig() {
    return {
        port: parseInt(process.env.PORT || "3000", 10),
        dbPath: process.env.DB_PATH || DEFAULT_DB_PATH,
        jwtSecret: process.env.JWT_SECRET || "dev-secret-change-in-production",
        jwtExpiresIn: process.env.JWT_EXPIRES_IN || "24h",
        logLevel: process.env.LOG_LEVEL || "info",
    };
}
const config = loadConfig();
module.exports = config;
//# sourceMappingURL=config.js.map
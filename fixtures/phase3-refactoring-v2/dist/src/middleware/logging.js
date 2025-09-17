"use strict";
// Request logging middleware
const logger = require("../utils/logger");
function requestLogger(req, res, next) {
    const start = Date.now();
    // Log request
    logger.info(`--> ${req.method} ${req.url}`);
    // Log response when finished
    res.on("finish", () => {
        const duration = Date.now() - start;
        const level = res.statusCode >= 400 ? "warn" : "info";
        logger[level](`<-- ${req.method} ${req.url} ${res.statusCode} (${duration}ms)`);
    });
    next();
}
function errorLogger(err, req, _res, next) {
    logger.error(`[${req.method} ${req.url}] ${err.message}`);
    logger.debug(`Stack: ${err.stack}`);
    next(err);
}
module.exports = { requestLogger, errorLogger };
//# sourceMappingURL=logging.js.map
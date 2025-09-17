"use strict";
// JWT verification middleware
const jwt = require("jsonwebtoken");
const config = require("../config");
const logger = require("../utils/logger");
function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({ success: false, data: null, error: "No token provided" });
        return;
    }
    const token = authHeader.split(" ")[1];
    try {
        const decoded = jwt.verify(token, config.jwtSecret);
        req.user = decoded;
        logger.debug(`Auth: verified user ${decoded.username} (id: ${decoded.id})`);
        next();
    }
    catch (err) {
        logger.warn(`Auth: invalid token - ${err instanceof Error ? err.message : "unknown"}`);
        res.status(401).json({ success: false, data: null, error: "Invalid or expired token" });
    }
}
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({ success: false, data: null, error: "Not authenticated" });
            return;
        }
        if (!roles.includes(req.user.role)) {
            logger.warn(`Auth: user ${req.user.username} denied - requires ${roles.join("/")}`);
            res.status(403).json({ success: false, data: null, error: "Insufficient permissions" });
            return;
        }
        next();
    };
}
function generateToken(payload) {
    return jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}
module.exports = { verifyToken, requireRole, generateToken };
//# sourceMappingURL=auth.js.map
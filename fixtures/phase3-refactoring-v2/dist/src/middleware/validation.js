"use strict";
// Input validation middleware using express-validator v6
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateUserId = exports.validatePagination = exports.validateCommentInput = exports.validatePostInput = exports.validateUserInput = void 0;
const express_validator_1 = require("express-validator");
const logger = require("../utils/logger");
// v6 API: validationResult(req).array() returns errors
// v6 API: validationResult(req).isEmpty() checks for errors
exports.validateUserInput = [
    (0, express_validator_1.body)("username")
        .isLength({ min: 3, max: 30 })
        .withMessage("username must be between 3 and 30 characters")
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage("username can only contain letters, numbers, and underscores"),
    (0, express_validator_1.body)("email").isEmail().withMessage("email must be valid"),
    (0, express_validator_1.body)("password").isLength({ min: 8 }).withMessage("password must be at least 8 characters"),
    (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            const messages = errors.array().map((e) => e.msg).join("; ");
            logger.warn(`Validation failed: ${messages}`);
            res.status(400).json({ success: false, data: null, error: messages });
            return;
        }
        next();
    },
];
exports.validatePostInput = [
    (0, express_validator_1.body)("title")
        .isLength({ min: 1, max: 200 })
        .withMessage("title must be between 1 and 200 characters"),
    (0, express_validator_1.body)("body")
        .isLength({ min: 10 })
        .withMessage("body must be at least 10 characters"),
    (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            const messages = errors.array().map((e) => e.msg).join("; ");
            logger.warn(`Post validation failed: ${messages}`);
            res.status(400).json({ success: false, data: null, error: messages });
            return;
        }
        next();
    },
];
exports.validateCommentInput = [
    (0, express_validator_1.body)("body")
        .trim()
        .notEmpty()
        .withMessage("comment body is required")
        .isLength({ max: 5000 })
        .withMessage("comment must be under 5000 characters"),
    (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ success: false, data: null, error: "comment body is required" });
            return;
        }
        next();
    },
];
exports.validatePagination = [
    (0, express_validator_1.query)("page").optional().isInt({ min: 1 }),
    (0, express_validator_1.query)("limit").optional().isInt({ min: 1, max: 100 }),
    (req, _res, next) => {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        req.query.page = String(Math.max(1, page));
        req.query.limit = String(Math.min(100, Math.max(1, limit)));
        next();
    },
];
exports.validateUserId = [
    (0, express_validator_1.param)("id").isInt().withMessage("id must be an integer"),
    (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ success: false, data: null, error: "Invalid user id" });
            return;
        }
        next();
    },
];
//# sourceMappingURL=validation.js.map
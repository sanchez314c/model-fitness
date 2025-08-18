// Request logging middleware

import { Request, Response, NextFunction } from "express";

const logger = require("../utils/logger");

function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();

  // Log request
  logger.info(`--> ${req.method} ${req.url}`);

  // Log response when finished
  res.on("finish", () => {
    const duration = Date.now() - start;
    const level = res.statusCode >= 400 ? "warn" : "info";
    logger[level](
      `<-- ${req.method} ${req.url} ${res.statusCode} (${duration}ms)`
    );
  });

  next();
}

function errorLogger(err: Error, req: Request, _res: Response, next: NextFunction): void {
  logger.error(`[${req.method} ${req.url}] ${err.message}`);
  logger.debug(`Stack: ${err.stack}`);
  next(err);
}

export = { requestLogger, errorLogger };

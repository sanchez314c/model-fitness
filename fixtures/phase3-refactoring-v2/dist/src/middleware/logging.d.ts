import { Request, Response, NextFunction } from "express";
declare function requestLogger(req: Request, res: Response, next: NextFunction): void;
declare function errorLogger(err: Error, req: Request, _res: Response, next: NextFunction): void;
declare const _default: {
    requestLogger: typeof requestLogger;
    errorLogger: typeof errorLogger;
};
export = _default;

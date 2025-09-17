import { Request, Response, NextFunction } from "express";
interface AuthRequest extends Request {
    user?: {
        id: number;
        username: string;
        role: string;
    };
}
declare function verifyToken(req: AuthRequest, res: Response, next: NextFunction): void;
declare function requireRole(...roles: string[]): (req: AuthRequest, res: Response, next: NextFunction) => void;
declare function generateToken(payload: {
    id: number;
    username: string;
    role: string;
}): string;
declare const _default: {
    verifyToken: typeof verifyToken;
    requireRole: typeof requireRole;
    generateToken: typeof generateToken;
};
export = _default;

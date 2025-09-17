import { Request, Response } from 'express';
import { registerUser } from './users';

// User registration endpoint
export const postUserRegister = registerUser;

// Health check endpoint
export const healthCheck = (req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    message: 'API is running'
  });
};
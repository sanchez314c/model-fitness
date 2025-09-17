import { isEmail } from '../utils/validation';
import { Request, Response } from 'express';

export { isEmail };

export interface UserRegistration {
  username: string;
  email: string;
  password: string;
}

export function validateUserRegistration(data: any): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!data || typeof data !== 'object') {
    errors.push('Registration data is required');
    return { isValid: false, errors };
  }

  // Validate username
  if (!data.username || typeof data.username !== 'string' || data.username.trim().length === 0) {
    errors.push('Username is required');
  } else if (data.username.length < 3) {
    errors.push('Username must be at least 3 characters long');
  } else if (data.username.length > 20) {
    errors.push('Username must be no more than 20 characters long');
  }

  // Validate email
  if (!data.email || typeof data.email !== 'string' || data.email.trim().length === 0) {
    errors.push('Email is required');
  } else if (!isEmail(data.email)) {
    errors.push('Invalid email format');
  }

  // Validate password
  if (!data.password || typeof data.password !== 'string' || data.password.trim().length === 0) {
    errors.push('Password is required');
  } else if (data.password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

// POST /api/users/register
export async function registerUser(req: Request, res: Response): Promise<void> {
  try {
    const validationResult = validateUserRegistration(req.body);

    if (!validationResult.isValid) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationResult.errors
      });
      return;
    }

    const { username, email, password } = req.body;

    // TODO: Implement actual user registration logic here
    // - Check if user already exists
    // - Hash password
    // - Save to database

    // For now, return success with mock data
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: {
        id: 'mock-user-id',
        username,
        email
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
}
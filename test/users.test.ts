import { describe, test, expect } from 'vitest';
import { validateUserRegistration, isEmail } from '../src/routes/users';

describe('Email Validation', () => {
  test('should validate correct email formats', () => {
    expect(isEmail('test@example.com')).toBe(true);
    expect(isEmail('user.name+tag@domain.co.uk')).toBe(true);
    expect(isEmail('user123@sub.domain.org')).toBe(true);
  });

  test('should reject invalid email formats', () => {
    expect(isEmail('invalid.email')).toBe(false);
    expect(isEmail('@example.com')).toBe(false);
    expect(isEmail('test@')).toBe(false);
    expect(isEmail('test@domain')).toBe(false);
    expect(isEmail('test.domain.com')).toBe(false);
    expect(isEmail('')).toBe(false);
    expect(isEmail('not.an.email')).toBe(false);
  });
});

describe('User Registration Validation', () => {
  test('should validate complete registration data', () => {
    const validData = {
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123'
    };

    const result = validateUserRegistration(validData);
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  test('should reject missing required fields', () => {
    const invalidData = {
      username: '',
      email: '',
      password: ''
    };

    const result = validateUserRegistration(invalidData);
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Username is required');
    expect(result.errors).toContain('Email is required');
    expect(result.errors).toContain('Password is required');
  });

  test('should reject invalid email format', () => {
    const invalidData = {
      username: 'testuser',
      email: 'invalid.email',
      password: 'password123'
    };

    const result = validateUserRegistration(invalidData);
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Invalid email format');
  });

  test('should reject short username', () => {
    const invalidData = {
      username: 'ab',
      email: 'test@example.com',
      password: 'password123'
    };

    const result = validateUserRegistration(invalidData);
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Username must be at least 3 characters long');
  });

  test('should reject long username', () => {
    const invalidData = {
      username: 'a'.repeat(21),
      email: 'test@example.com',
      password: 'password123'
    };

    const result = validateUserRegistration(invalidData);
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Username must be no more than 20 characters long');
  });

  test('should reject short password', () => {
    const invalidData = {
      username: 'testuser',
      email: 'test@example.com',
      password: '123'
    };

    const result = validateUserRegistration(invalidData);
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Password must be at least 8 characters long');
  });
});
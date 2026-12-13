import { z } from 'zod';

const requiredString = (fieldLabel: string) =>
  z.string({
    error: (issue) =>
      issue.input === undefined ? `${fieldLabel} is required` : `${fieldLabel} must be a string`,
  });

/**
 * Validation schema for user registration payloads.
 */
export const registerSchema = z.object({
  name: requiredString('Name').trim().min(1, 'Name is required'),
  email: requiredString('Email')
    .trim()
    .min(1, 'Email is required')
    .pipe(z.email('Invalid email address'))
    .transform((value) => value.toLowerCase()),
  password: requiredString('Password').min(8, 'Password must be at least 8 characters long'),
});

/**
 * Validation schema for user login payloads.
 */
export const loginSchema = z.object({
  email: requiredString('Email')
    .trim()
    .min(1, 'Email is required')
    .pipe(z.email('Invalid email address'))
    .transform((value) => value.toLowerCase()),
  password: requiredString('Password').min(1, 'Password is required'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

import { z } from "zod";

export const registerSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, "First name must be at least 2 characters")
      .max(50, "First name cannot exceed 50 characters"),

    lastName: z
      .string()
      .trim()
      .min(2, "Last name must be at least 2 characters")
      .max(50, "Last name cannot exceed 50 characters"),

    email: z
      .string()
      .trim()
      .email("Please provide a valid email address")
      .max(254, "Email cannot exceed 254 characters")
      .transform((value) => value.toLowerCase()),

    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password cannot exceed 128 characters"),
  })
  .strict();

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please provide a valid email address")
    .max(254, "Email cannot exceed 254 characters")
    .transform((value) => value.toLowerCase()),

  password: z
    .string()
    .min(1, "Password is required")
    .max(128, "Password cannot exceed 128 characters"),
})
.strict();

export const forgotPasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Please provide a valid email address")
      .max(254, "Email cannot exceed 254 characters")
      .transform((value) => value.toLowerCase()),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z
      .string()
      .trim()
      .min(1, "Password reset token is required"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password cannot exceed 128 characters"),
  })
  .strict();

export const verifyEmailSchema = z
  .object({
    password: z.string().min(8).max(128),
    token: z
      .string()
      .trim()
      .min(1, "Verification token is required"),
  })
  .strict();

export const resendVerificationSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Please provide a valid email address")
      .max(254, "Email cannot exceed 254 characters")
      .transform((value) => value.toLowerCase()),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().max(128).optional(),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password cannot exceed 128 characters"),
    confirmPassword: z
      .string()
      .min(1, "Password confirmation is required")
      .max(128),
  })
  .strict()
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  });

export const twoFactorVerifySchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(6, "Code must be at least 6 characters")
      .max(16, "Code cannot exceed 16 characters"),
  })
  .strict();

export const twoFactorDisableSchema = z
  .object({
    password: z.string().max(128).optional(),
    code: z
      .string()
      .trim()
      .min(6, "Code must be at least 6 characters")
      .max(16, "Code cannot exceed 16 characters"),
  })
  .strict();

export const twoFactorLoginSchema = z
  .object({
    twoFactorToken: z.string().min(10, "Two-factor challenge token is required"),
    code: z
      .string()
      .trim()
      .min(6, "Code must be at least 6 characters")
      .max(16, "Code cannot exceed 16 characters"),
  })
  .strict();




import { z } from 'zod';

export const searchUsersQuerySchema = z.object({
  q: z.string().trim().max(100).default(''),
});

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(50).optional(),
  bio: z.string().trim().max(200).nullable().optional(),
  avatarUrl: z.string().trim().max(500).nullable().optional(),
  showActiveStatus: z.boolean().optional(),
});

export const userIdParamSchema = z.object({
  id: z.string().min(1),
});

export const usernameParamSchema = z.object({
  username: z.string().trim().min(1).max(40),
});

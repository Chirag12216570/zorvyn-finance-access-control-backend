import { Role, UserStatus } from "@prisma/client";
import { z } from "zod";

export const createUserSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(120),
  role: z.nativeEnum(Role).default(Role.VIEWER),
  status: z.nativeEnum(UserStatus).default(UserStatus.ACTIVE)
});

export const updateUserSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  role: z.nativeEnum(Role).optional(),
  status: z.nativeEnum(UserStatus).optional(),
  password: z.string().min(8).max(120).optional()
}).refine((payload) => Object.keys(payload).length > 0, {
  message: "At least one field must be provided"
});

export const userListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().trim().optional(),
  role: z.nativeEnum(Role).optional(),
  status: z.nativeEnum(UserStatus).optional()
});

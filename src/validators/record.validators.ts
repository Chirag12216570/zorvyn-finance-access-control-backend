import { RecordType } from "@prisma/client";
import { z } from "zod";

export const createRecordSchema = z.object({
  amount: z.coerce.number().positive(),
  type: z.nativeEnum(RecordType),
  category: z.string().trim().min(2).max(80),
  date: z.coerce.date(),
  notes: z.string().max(500).optional()
});

export const updateRecordSchema = z.object({
  amount: z.coerce.number().positive().optional(),
  type: z.nativeEnum(RecordType).optional(),
  category: z.string().trim().min(2).max(80).optional(),
  date: z.coerce.date().optional(),
  notes: z.string().max(500).nullable().optional()
}).refine((payload) => Object.keys(payload).length > 0, {
  message: "At least one field must be provided"
});

export const listRecordsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
  type: z.nativeEnum(RecordType).optional(),
  category: z.string().trim().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  search: z.string().trim().optional(),
  includeDeleted: z.coerce.boolean().default(false)
});

export const dashboardQuerySchema = z.object({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  groupBy: z.enum(["monthly", "weekly"]).default("monthly"),
  recentLimit: z.coerce.number().int().positive().max(50).default(10)
});

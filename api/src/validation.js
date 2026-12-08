import { z } from "zod";

const requestFields = {
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(10).max(4000),
  category: z.enum(["IT", "HR", "Facilities"]),
  priority: z.enum(["low", "medium", "high", "urgent"])
};

export const createRequestSchema = z.object(requestFields);

export const updateRequestSchema = z.object({
  status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
  priority: requestFields.priority.optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  comment: z.string().trim().min(1).max(2000).optional()
}).refine((value) => Object.keys(value).length > 0, "Provide at least one field to update");

export const commentSchema = z.object({
  body: z.string().trim().min(1).max(2000)
});

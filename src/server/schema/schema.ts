import z from "zod";
import { ValidationError } from "../http/error.js";


export const listQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  enabled: z.enum(["true", "false"]).optional(),
});


export const flagKeySchema = z
  .string()
  .trim()
  .min(2, "Key must be at least 2 characters")
  .max(64, "Key must be at most 64 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, digits and single hyphens, e.g. new-checkout");

export const createFlagSchema = z.object({
  key: flagKeySchema,
  description: z.string().trim().max(500).default(""),
  enabled: z.boolean().default(false),
});

export const updateFlagSchema = z
  .object({
    version: z.number().int().positive(),
    enabled: z.boolean().optional(),
    description: z.string().trim().max(500).optional(),
  })
  .refine((v) => v.enabled !== undefined || v.description !== undefined, {
    message: "Provide at least one of enabled or description",
    path: ["enabled"],
  });

export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
    const result = schema.safeParse(data);
    if (result.success) {
       return result.data; 
    }

    const errors:Record<string, string[]> = {};

    for (const issue of result.error.issues) {
             const field = issue.path.join('.');
             errors[field] = errors[field] || [];
             errors[field].push(issue.message);
    }
    throw new ValidationError(errors);
}
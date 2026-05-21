import { z } from "zod";

export const providerSchema = z.enum(["lmstudio", "mock"]);
export const reviewLimitSchema = z.coerce.number().int().min(1).max(10000).default(200);

export const analysisRequestSchema = z.object({
  appId: z.string().trim().min(1, "Steam App ID is required."),
  question: z.string().trim().min(3, "Question must be at least 3 characters."),
  provider: providerSchema.default("mock"),
  reviewLimit: reviewLimitSchema,
  reviews: z.array(z.string().trim().min(1)).optional()
});

export function formatZodError(error) {
  return error.issues.map((issue) => issue.message).join(" ");
}

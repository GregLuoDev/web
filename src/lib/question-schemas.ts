import { z } from "zod";

const fieldText = z.string().max(8_000_000);

export const questionInputSchema = z.object({
  subject: z.string().trim().min(1).max(120),
  content: fieldText,
  answerA: fieldText,
  answerB: fieldText,
  answerC: fieldText,
  answerD: fieldText,
  answerE: fieldText,
  correctAnswer: z.enum(["A", "B", "C", "D", "E"]),
  note: fieldText.default(""),
}).strict();

export const questionIdSchema = z.coerce.number().int().positive().max(2_147_483_647);

export type QuestionInput = z.infer<typeof questionInputSchema>;

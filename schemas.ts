import { z } from "zod";

export const taskTextSchema = z.object({
  text: z.string(),
});

export const taskDataSchema = z.object({
  text: z.string(),
  completed: z.boolean(),
});

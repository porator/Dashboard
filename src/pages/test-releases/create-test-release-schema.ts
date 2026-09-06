import { z } from "zod";

export const createTestReleaseSchema = z.object({
  name: z.string().trim().min(1, "Release Name is required (min 1 character)"),
  buildId: z.string().min(1, "No ready_for_testing builds available. Upload a build and get it approved first."),
  testers: z.array(z.string()).min(1, "Select at least one tester"),
});

export type CreateTestReleaseValues = z.output<typeof createTestReleaseSchema>;

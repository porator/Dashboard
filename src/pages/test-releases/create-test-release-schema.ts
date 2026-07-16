import { z } from "zod";

export const createTestReleaseSchema = z.object({
  name: z.string().trim().min(1, "Release name is required."),
  buildId: z.string().min(1, "Please select a build."),
  testers: z.array(z.string()).min(1, "Select at least one tester."),
});

export type CreateTestReleaseValues = z.output<typeof createTestReleaseSchema>;

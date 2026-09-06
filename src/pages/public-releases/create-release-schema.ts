import { z } from "zod";
import { COUNTRY_OPTIONS } from "../../lib/api/countries";

export const createReleaseSchema = z
  .object({
    releaseName: z.string().trim().min(1, "Release name is required"),
    build: z.string().min(1, "Build is required"),
    updateType: z.enum(["Suggested", "Forced"]),
    distribution: z.enum(["Selective", "Global"]),
    countries: z.array(z.string()),
  })
  .superRefine((v, ctx) => {
    if (v.distribution === "Selective" && v.countries.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["countries"],
        message: "Select at least one country",
      });
    }
  });

export type CreateReleaseValues = z.output<typeof createReleaseSchema>;

export { COUNTRY_OPTIONS };

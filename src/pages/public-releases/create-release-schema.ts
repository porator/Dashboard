import { z } from "zod";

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

export const COUNTRY_OPTIONS = [
  "Australia",
  "Austria",
  "Belgium",
  "Brazil",
  "Canada",
  "Denmark",
  "Finland",
  "France",
  "Germany",
  "India",
  "Israel",
  "Italy",
  "Japan",
  "Mexico",
  "Netherlands",
  "New Zealand",
  "Norway",
  "Poland",
  "Portugal",
  "South Korea",
  "Spain",
  "Sweden",
  "Switzerland",
  "United Kingdom",
  "United States",
].map((name) => ({ value: name, label: name }));

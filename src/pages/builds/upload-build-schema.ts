import { z } from "zod";

export const MAX_APK_BYTES = 2 * 1024 ** 3; // 2 GB

/** Package name comes from application metadata, not user input. */
export const PACKAGE_NAME = "com.appcharge.galacticquest";

export const uploadBuildSchema = z.object({
  versionCode: z.coerce
    .number({ message: "Version code must be a number" })
    .int("Version code must be a whole number")
    .min(1, "Version code is required"),
  versionName: z.string().min(1, "Version name is required"),
  apk: z
    .instanceof(File, { message: "An APK file is required" })
    .refine((f) => f.name.toLowerCase().endsWith(".apk"), "Only .apk files are accepted")
    .refine((f) => f.size <= MAX_APK_BYTES, "File exceeds the maximum size of 2 GB"),
  changelog: z.string().optional(),
});

/** Raw form field values (before coercion). */
export type UploadBuildInput = z.input<typeof uploadBuildSchema>;
/** Parsed values after validation. */
export type UploadBuildValues = z.output<typeof uploadBuildSchema>;

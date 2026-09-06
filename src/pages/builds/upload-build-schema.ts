import { z } from "zod";
import type { Build } from "./builds-data";

export const MAX_APK_BYTES = 2 * 1024 ** 3; // 2 GB

/** Raw API statuses whose versionCode counts when validating a new upload. */
const VERSION_CODE_CHECK_API_STATUSES = new Set([
  "replaced",
  "release_active",
  "testing_active",
  "ready_for_testing",
  "pending_review",
  "pending_extraction",
]);

const PACKAGE_NAME_REGEX = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;

export const uploadBuildSchema = z.object({
  applicationId: z
    .string()
    .trim()
    .min(1, "Package name is required")
    .regex(PACKAGE_NAME_REGEX, "Enter a valid package name (e.g. com.appcharge.example)"),
  versionCode: z
    .string()
    .trim()
    .min(1, "Version code is required")
    .refine((value) => /^\d+$/.test(value), "Version code must be a positive integer")
    .transform((value) => Number(value))
    .refine((value) => value > 0, "Version code must be greater than 0"),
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

function versionCodeForUploadCheck(build: Build): number {
  const apiStatus = build.apiStatus?.toLowerCase();
  if (!apiStatus || !VERSION_CODE_CHECK_API_STATUSES.has(apiStatus)) return 0;
  return build.versionCodeRaw ?? 0;
}

export function validateAgainstExistingBuilds(
  values: Pick<UploadBuildValues, "applicationId" | "versionCode">,
  existing: Build[],
): { applicationId?: string; versionCode?: string } {
  if (existing.length === 0) return {};

  const errors: { applicationId?: string; versionCode?: string } = {};

  const withAppId = existing.filter((build) => build.applicationId);
  if (withAppId.length > 0) {
    const registered = withAppId[0].applicationId!;
    if (values.applicationId !== registered) {
      errors.applicationId =
        `Package name must match the registered application "${registered}".`;
    }
  }

  const eligibleVersions = existing
    .map(versionCodeForUploadCheck)
    .filter((code) => code > 0);
  if (eligibleVersions.length > 0) {
    const maxCode = Math.max(...eligibleVersions);
    if (values.versionCode <= maxCode) {
      errors.versionCode =
        `Version code must be higher than the current highest (${maxCode}).`;
    }
  }

  return errors;
}

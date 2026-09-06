/** Runtime API configuration from Vite environment variables. */
export const apiConfig = {
  /** Production API origin. Empty = same-origin. Dev always uses the Vite /app-direct proxy. */
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? "",
  publisherId: import.meta.env.VITE_PUBLISHER_ID ?? "",
  platform: import.meta.env.VITE_PLATFORM ?? "android",
  s3Bucket: import.meta.env.VITE_S3_BUCKET ?? "",
  lambdaUrl: import.meta.env.VITE_LAMBDA_URL ?? "",
} as const;

export function requirePublisherId(): string {
  const { publisherId } = apiConfig;
  if (!publisherId) {
    throw new Error("VITE_PUBLISHER_ID is not configured");
  }
  return publisherId;
}

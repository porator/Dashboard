function parseXhrError(xhr: XMLHttpRequest, fallback: string): string {
  try {
    const body = JSON.parse(xhr.responseText) as {
      error?: { message?: string };
      data?: { _raw?: string };
    };
    if (body?.error?.message) return body.error.message;
    if (body?.data?._raw) return body.data._raw;
  } catch {
    // ignore
  }
  return fallback;
}

function proxyS3UploadUrl(): string {
  const base = import.meta.env.BASE_URL ?? "/";
  const prefix = base.endsWith("/") ? base.slice(0, -1) : base;
  return prefix ? `${prefix}/proxy-s3-upload` : "/proxy-s3-upload";
}

/** Upload APK via the dev-server S3 proxy (same contract as app-direct-mock). */
export function uploadApkToS3(
  uploadUrl: string,
  file: File,
  onProgress?: (loaded: number, total: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", proxyS3UploadUrl());
    xhr.setRequestHeader("Content-Type", "application/vnd.android.package-archive");
    xhr.setRequestHeader("X-S3-Upload-Url", uploadUrl);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(event.loaded, event.total);
      }
    };
    xhr.onload = () => {
      let data: { ok?: boolean } | null = null;
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.ok !== false) {
        resolve();
        return;
      }
      reject(new Error(parseXhrError(xhr, `S3 upload failed (${xhr.status})`)));
    };
    xhr.onerror = () => reject(new Error("S3 upload failed — network error"));
    xhr.send(file);
  });
}

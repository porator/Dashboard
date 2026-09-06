import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { UploadIcon } from "../../components/icons";
import { completeUpload, createNewBuild } from "../../lib/api";
import { uploadApkToS3 } from "../../lib/api/upload";
import { ApkDropzone } from "../../components/ui/apk-dropzone";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog";
import { FormField, FormMessage } from "../../components/ui/form";
import { Input, Textarea } from "../../components/ui/input";
import type { Build } from "./builds-data";
import {
  uploadBuildSchema,
  validateAgainstExistingBuilds,
  type UploadBuildInput,
  type UploadBuildValues,
} from "./upload-build-schema";

interface UploadBuildDialogProps {
  trigger: ReactNode;
  /** Builds already loaded on the page — used for client-side upload validation. */
  existingBuilds: Build[];
  /** Called after a successful upload so the Builds table can refresh. */
  onUploaded: () => void;
}

export function UploadBuildDialog({
  trigger,
  existingBuilds,
  onUploaded,
}: UploadBuildDialogProps) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors },
  } = useForm<UploadBuildInput, unknown, UploadBuildValues>({
    resolver: zodResolver(uploadBuildSchema),
    defaultValues: { applicationId: "", versionCode: "", changelog: "" },
  });

  function handleOpenChange(next: boolean) {
    if (!next && uploading) return;
    setOpen(next);
    if (!next) {
      reset();
      setSubmitError(null);
      setProgress(0);
    }
  }

  async function onSubmit(values: UploadBuildValues) {
    setSubmitError(null);

    const clientErrors = validateAgainstExistingBuilds(values, existingBuilds);
    if (clientErrors.applicationId) {
      setError("applicationId", { type: "manual", message: clientErrors.applicationId });
    }
    if (clientErrors.versionCode) {
      setError("versionCode", { type: "manual", message: clientErrors.versionCode });
    }
    if (clientErrors.applicationId || clientErrors.versionCode) return;

    setUploading(true);
    setProgress(0);
    try {
      setProgress(1);
      const { buildId, uploadUrl } = await createNewBuild({
        applicationId: values.applicationId,
        versionCode: values.versionCode,
        changelog: values.changelog,
      });
      await uploadApkToS3(uploadUrl, values.apk, (loaded, total) => {
        setProgress(total ? Math.min(99, Math.round((loaded / total) * 100)) : 50);
      });
      setProgress(99);
      await completeUpload(buildId);
      setProgress(100);
      onUploaded();
      toast.success("Build uploaded — metadata extraction runs separately");
      setOpen(false);
      reset();
      setProgress(0);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed. Please try again.";
      setSubmitError(message);
      toast.error(message);
      setProgress(0);
    } finally {
      setUploading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent dismissable={!uploading} closeLabel="Close upload dialog">
        <DialogHeader>
          <DialogTitle>New build</DialogTitle>
          <DialogDescription>
            Enter the package name and version code, then upload the APK. Version name is still
            extracted server-side from the APK.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-5"
        >
          <FormField
            label="Package name"
            htmlFor="package-name"
            error={errors.applicationId?.message}
          >
            <Input
              id="package-name"
              placeholder="com.appcharge.exmaple"
              disabled={uploading}
              aria-invalid={!!errors.applicationId}
              {...register("applicationId")}
            />
          </FormField>

          <FormField label="Version code" htmlFor="version-code" error={errors.versionCode?.message}>
            <Input
              id="version-code"
              placeholder="1.0.0"
              inputMode="numeric"
              disabled={uploading}
              aria-invalid={!!errors.versionCode}
              {...register("versionCode")}
            />
          </FormField>

          <FormField label="APK file" htmlFor="apk-file" error={errors.apk?.message}>
            <Controller
              control={control}
              name="apk"
              render={({ field }) => (
                <ApkDropzone
                  id="apk-file"
                  file={field.value ?? null}
                  onFileChange={(file) => field.onChange(file ?? undefined)}
                  uploading={uploading}
                  progress={progress}
                  disabled={uploading}
                  aria-invalid={!!errors.apk}
                  aria-describedby={errors.apk ? "apk-file-error" : undefined}
                />
              )}
            />
          </FormField>

          <FormField label="Changelog" htmlFor="changelog">
            <Textarea
              id="changelog"
              placeholder="Optional — surfaced to Appcharge reviewer"
              disabled={uploading}
              className="h-[120px] resize-y"
              {...register("changelog")}
            />
          </FormField>

          <FormMessage>{submitError}</FormMessage>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary" disabled={uploading}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={uploading}>
              <UploadIcon aria-hidden className="h-4 w-4" />
              {uploading ? "Uploading…" : "Upload Build"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

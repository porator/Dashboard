import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { UploadIcon } from "../../components/icons";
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
import {
  PACKAGE_NAME,
  uploadBuildSchema,
  type UploadBuildInput,
  type UploadBuildValues,
} from "./upload-build-schema";

interface UploadBuildDialogProps {
  trigger: ReactNode;
  /** Called after a successful upload so the Builds table can refresh. */
  onUploaded: (values: UploadBuildValues) => void;
}

export function UploadBuildDialog({ trigger, onUploaded }: UploadBuildDialogProps) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<UploadBuildInput, unknown, UploadBuildValues>({
    resolver: zodResolver(uploadBuildSchema),
    defaultValues: { versionName: "", changelog: "" },
  });

  function handleOpenChange(next: boolean) {
    if (!next && uploading) return; // no dismissal mid-upload
    setOpen(next);
    if (!next) {
      reset();
      setSubmitError(null);
      setProgress(0);
    }
  }

  /** Mock transfer; swap for the real upload API (XHR/fetch with progress). */
  function uploadApk(): Promise<void> {
    return new Promise((resolve, reject) => {
      let pct = 0;
      const timer = setInterval(() => {
        pct = Math.min(100, pct + 4 + Math.floor(pct / 20));
        setProgress(pct);
        if (pct >= 100) {
          clearInterval(timer);
          cancelRef.current = null;
          resolve();
        }
      }, 80);
      cancelRef.current = () => {
        clearInterval(timer);
        cancelRef.current = null;
        reject(new DOMException("Upload cancelled", "AbortError"));
      };
    });
  }

  async function onSubmit(values: UploadBuildValues) {
    setSubmitError(null);
    setUploading(true);
    setProgress(0);
    try {
      await uploadApk();
      onUploaded(values);
      toast.success("Build uploaded successfully");
      setOpen(false);
      reset();
      setProgress(0);
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        setSubmitError("Upload failed. Please try again.");
      }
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
            Upload a new APK to {PACKAGE_NAME}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-5"
        >
          {/* Row 1: version code + version name */}
          <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
            <FormField
              label="Version code"
              htmlFor="version-code"
              error={errors.versionCode?.message}
            >
              <Input
                id="version-code"
                type="number"
                min={1}
                step={1}
                placeholder="143"
                required
                disabled={uploading}
                aria-invalid={!!errors.versionCode}
                aria-describedby={errors.versionCode ? "version-code-error" : undefined}
                {...register("versionCode")}
              />
            </FormField>
            <FormField
              label="Version name"
              htmlFor="version-name"
              error={errors.versionName?.message}
            >
              <Input
                id="version-name"
                placeholder="3.4.3"
                required
                disabled={uploading}
                aria-invalid={!!errors.versionName}
                aria-describedby={errors.versionName ? "version-name-error" : undefined}
                {...register("versionName")}
              />
            </FormField>
          </div>

          <FormField label="Package name" htmlFor="package-name">
            <Input id="package-name" value={PACKAGE_NAME} disabled readOnly />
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
                  onCancelUpload={() => cancelRef.current?.()}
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
              placeholder="What's new in this build?"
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

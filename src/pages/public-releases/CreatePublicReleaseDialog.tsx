import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { ApiError, createPublicRelease, parseVersionCodeFromBuildLabel } from "../../lib/api";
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
import { Input } from "../../components/ui/input";
import { MultiSelect } from "../../components/ui/multi-select";
import { RadioCardGroup } from "../../components/ui/radio-group";
import { Select, type SelectOption } from "../../components/ui/select";
import {
  COUNTRY_OPTIONS,
  createReleaseSchema,
  type CreateReleaseValues,
} from "./create-release-schema";

interface CreatePublicReleaseDialogProps {
  trigger?: ReactNode;
  buildOptions: SelectOption[];
  onCreated: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultValues?: Partial<Pick<CreateReleaseValues, "releaseName" | "build">>;
}

export function CreatePublicReleaseDialog({
  trigger,
  buildOptions,
  onCreated,
  open: openProp,
  onOpenChange: onOpenChangeProp,
  defaultValues,
}: CreatePublicReleaseDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors },
  } = useForm<CreateReleaseValues>({
    resolver: zodResolver(createReleaseSchema),
    defaultValues: {
      releaseName: "",
      build: "",
      updateType: "Suggested",
      distribution: "Selective",
      countries: [],
    },
  });

  const distribution = watch("distribution");
  const nameField = register("releaseName");

  function handleOpenChange(next: boolean) {
    if (!next && submitting) return;
    if (next) {
      reset({
        releaseName: defaultValues?.releaseName ?? "",
        build: defaultValues?.build ?? "",
        updateType: "Suggested",
        distribution: "Selective",
        countries: [],
      });
    }
    setInternalOpen(next);
    onOpenChangeProp?.(next);
    if (!next) setSubmitError(null);
  }

  async function onSubmit(values: CreateReleaseValues) {
    if (submitting) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const versionCode = parseVersionCodeFromBuildLabel(values.build);
      const updateType = values.updateType === "Forced" ? "FORCED" : "SUGGESTED";
      const dist = values.distribution === "Global" ? "GLOBAL" : "SELECTIVE";
      await createPublicRelease({
        name: values.releaseName,
        versionCode,
        updateType,
        distribution: dist,
        ...(dist === "SELECTIVE" ? { countries: values.countries } : {}),
      });
      onCreated();
      toast.success("Public release created successfully");
      setInternalOpen(false);
      onOpenChangeProp?.(false);
      reset();
    } catch (err) {
      if (err instanceof ApiError && err.code === "COUNTRIES_REQUIRED") {
        setSubmitError("Select at least one country");
      } else if (err instanceof ApiError && err.code === "BUILD_NOT_TESTING") {
        setSubmitError("Build must be in Testing Active status before it can be released.");
      } else {
        setSubmitError(err instanceof Error ? err.message : "Could not create the release.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent
        dismissable={!submitting}
        closeLabel="Close create release dialog"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          nameRef.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Create public release</DialogTitle>
          <DialogDescription>
            Ship a build to production with controlled rollout.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
          <FormField
            label="Release name"
            htmlFor="release-name"
            error={errors.releaseName?.message}
          >
            <Input
              id="release-name"
              placeholder="Summer rollout"
              required
              disabled={submitting}
              aria-invalid={!!errors.releaseName}
              {...nameField}
              ref={(el) => {
                nameField.ref(el);
                nameRef.current = el;
              }}
            />
          </FormField>

          <FormField label="Build" htmlFor="release-build" error={errors.build?.message}>
            <Controller
              control={control}
              name="build"
              render={({ field }) => (
                <Select
                  id="release-build"
                  options={buildOptions}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Select a build..."
                  disabled={submitting}
                  aria-invalid={!!errors.build}
                />
              )}
            />
          </FormField>

          <FormField label="Update type" htmlFor="update-type" error={errors.updateType?.message}>
            <Controller
              control={control}
              name="updateType"
              render={({ field }) => (
                <RadioCardGroup
                  aria-label="Update type"
                  options={[
                    { value: "Suggested", title: "Suggested", description: "Users can dismiss" },
                    { value: "Forced", title: "Forced", description: "Required on launch" },
                  ]}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={submitting}
                />
              )}
            />
          </FormField>

          <FormField label="Distribution" htmlFor="distribution" error={errors.distribution?.message}>
            <Controller
              control={control}
              name="distribution"
              render={({ field }) => (
                <RadioCardGroup
                  aria-label="Distribution"
                  options={[
                    { value: "Selective", title: "Selective", description: "Choose countries" },
                    { value: "Global", title: "Global", description: "Worldwide" },
                  ]}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={submitting}
                />
              )}
            />
          </FormField>

          {distribution === "Selective" && (
            <FormField label="Countries" htmlFor="release-countries" error={errors.countries?.message}>
              <Controller
                control={control}
                name="countries"
                render={({ field }) => (
                  <MultiSelect
                    id="release-countries"
                    options={COUNTRY_OPTIONS}
                    values={field.value}
                    onChange={field.onChange}
                    placeholder="Select countries..."
                    disabled={submitting}
                    aria-invalid={!!errors.countries}
                  />
                )}
              />
            </FormField>
          )}

          <FormMessage>{submitError}</FormMessage>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary" disabled={submitting}>
                Cancel
              </Button>
            </DialogClose>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[6px] bg-success px-4 text-sm leading-5 font-medium text-white transition-colors duration-150 hover:bg-green-700 disabled:pointer-events-none disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Release"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

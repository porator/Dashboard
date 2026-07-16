import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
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
  trigger: ReactNode;
  /** Builds available to release, e.g. { value: "#142", label: "3.4.2 (#142)" } */
  buildOptions: SelectOption[];
  /** Called after a successful create so the releases table can refresh. */
  onCreated: (values: CreateReleaseValues) => void;
}

export function CreatePublicReleaseDialog({
  trigger,
  buildOptions,
  onCreated,
}: CreatePublicReleaseDialogProps) {
  const [open, setOpen] = useState(false);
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
    setOpen(next);
    if (!next) {
      reset();
      setSubmitError(null);
    }
  }

  async function onSubmit(values: CreateReleaseValues) {
    setSubmitError(null);
    setSubmitting(true);
    try {
      // Mock API; swap for the real create-release endpoint.
      await new Promise((resolve) => setTimeout(resolve, 900));
      onCreated(values);
      toast.success("Public release created successfully");
      setOpen(false);
      reset();
    } catch {
      setSubmitError("Could not create the release. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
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
              aria-describedby={errors.releaseName ? "release-name-error" : undefined}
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
                  aria-describedby={errors.build ? "release-build-error" : undefined}
                />
              )}
            />
          </FormField>

          <FormField
            label="Update type"
            htmlFor="update-type"
            error={errors.updateType?.message}
          >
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

          <FormField
            label="Distribution"
            htmlFor="distribution"
            error={errors.distribution?.message}
          >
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
            <FormField
              label="Countries"
              htmlFor="release-countries"
              error={errors.countries?.message}
            >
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
                    aria-describedby={
                      errors.countries ? "release-countries-error" : undefined
                    }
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
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Release"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

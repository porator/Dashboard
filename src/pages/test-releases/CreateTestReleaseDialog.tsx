import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { createTestRelease, fetchActiveTesters, fetchBuilds } from "../../lib/api";
import { CirclePlusIcon } from "../../components/icons";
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
import { FormField } from "../../components/ui/form";
import { Input } from "../../components/ui/input";
import { MultiSelect } from "../../components/ui/multi-select";
import { Select } from "../../components/ui/select";
import {
  createTestReleaseSchema,
  type CreateTestReleaseValues,
} from "./create-test-release-schema";

interface CreateTestReleaseDialogProps {
  trigger: ReactNode;
  /** Called after a successful creation so the releases table can refresh. */
  onCreated: () => void;
}

export function CreateTestReleaseDialog({ trigger, onCreated }: CreateTestReleaseDialogProps) {
  const [open, setOpen] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [readyBuilds, setReadyBuilds] = useState<
    Array<{ buildId: string; versionCode: number; versionName: string; versionCodeLabel: string }>
  >([]);
  const [buildOptions, setBuildOptions] = useState<
    Array<{ value: string; label: string; detail?: string }>
  >([]);
  const [testerOptions, setTesterOptions] = useState<
    Array<{ value: string; label: string; detail?: string }>
  >([]);

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    formState: { errors },
  } = useForm<CreateTestReleaseValues>({
    resolver: zodResolver(createTestReleaseSchema),
    defaultValues: { name: "", buildId: "", testers: [] },
  });

  const [name, buildId, testers] = watch(["name", "buildId", "testers"]);
  const canSubmit = name.trim().length > 0 && buildId.length > 0 && testers.length > 0;

  useEffect(() => {
    if (!open) return;
    setLoadingOptions(true);
    void (async () => {
      try {
        const [buildsResult, activeTesters] = await Promise.all([
          fetchBuilds({ page: 1, limit: 100 }),
          fetchActiveTesters(),
        ]);
        const ready = buildsResult.items.filter(
          (b) => b.status === "Ready for Testing" && b.versionCode !== "—" && b.buildId,
        );
        setReadyBuilds(
          ready.map((b) => ({
            buildId: b.buildId,
            versionCode: Number(b.versionCode.replace("#", "")),
            versionName: b.versionName,
            versionCodeLabel: b.versionCode,
          })),
        );
        setBuildOptions(
          ready.map((b) => ({
            value: b.buildId,
            label: b.versionName,
            detail: b.versionCode,
          })),
        );
        setTesterOptions(
          activeTesters.map((t) => ({
            value: t.customerId,
            label: t.customerId,
            detail: t.currentVersion,
          })),
        );
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load form data");
      } finally {
        setLoadingOptions(false);
      }
    })();
  }, [open]);

  function handleOpenChange(next: boolean) {
    if (next && submitting) return;
    setOpen(next);
    if (!next) reset();
  }

  async function onSubmit(values: CreateTestReleaseValues) {
    if (submitting) return;
    const selectedBuild = readyBuilds.find((b) => b.buildId === values.buildId);
    if (!selectedBuild) {
      toast.error("Selected build is no longer available");
      return;
    }
    setSubmitting(true);
    try {
      await createTestRelease({
        buildId: values.buildId,
        name: values.name,
        versionCode: selectedBuild.versionCode,
        testerIds: values.testers,
      });
      onCreated();
      toast.success("Test release created");
      setOpen(false);
      reset();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create test release");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        size="sm"
        closeLabel="Close create test release dialog"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          document.getElementById("release-name")?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Create Test Release</DialogTitle>
          <DialogDescription>
            Distribute a ready build to selected testers.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <FormField label="Release Name *" htmlFor="release-name" error={errors.name?.message}>
            <Input
              id="release-name"
              placeholder="Internal label"
              required
              disabled={submitting}
              aria-invalid={!!errors.name}
              {...register("name")}
            />
          </FormField>

          <FormField label="Build * (ready_for_testing)" htmlFor="release-build" error={errors.buildId?.message}>
            {loadingOptions ? (
              <p className="text-sm text-zinc-500">Loading builds…</p>
            ) : buildOptions.length === 0 ? (
              <p className="text-sm text-zinc-500">
                No ready_for_testing builds available. Upload a build and get it approved first.
              </p>
            ) : (
              <Controller
                control={control}
                name="buildId"
                render={({ field }) => (
                  <Select
                    id="release-build"
                    options={buildOptions}
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    placeholder="Select a build"
                    disabled={submitting}
                    aria-invalid={!!errors.buildId}
                  />
                )}
              />
            )}
          </FormField>

          <FormField label="Testers * (min 1)" htmlFor="release-testers" error={errors.testers?.message}>
            {loadingOptions ? (
              <p className="text-sm text-zinc-500">Loading testers…</p>
            ) : testerOptions.length === 0 ? (
              <p className="text-sm text-zinc-500">No active testers. Add testers first.</p>
            ) : (
              <Controller
                control={control}
                name="testers"
                render={({ field }) => (
                  <MultiSelect
                    id="release-testers"
                    options={testerOptions}
                    values={field.value}
                    onChange={field.onChange}
                    placeholder="Select testers"
                    displayCount
                    checkboxes
                    disabled={submitting}
                    aria-invalid={!!errors.testers}
                  />
                )}
              />
            )}
          </FormField>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary" disabled={submitting}>
                Cancel
              </Button>
            </DialogClose>
            <button
              type="submit"
              disabled={!canSubmit || submitting || loadingOptions}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[6px] bg-indigo-700 px-4 text-sm leading-5 font-medium text-zinc-50 transition-colors duration-150 hover:bg-indigo-800 disabled:pointer-events-none disabled:opacity-50"
            >
              <CirclePlusIcon aria-hidden className="h-4 w-4" />
              {submitting ? "Creating…" : "Create Test Release"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

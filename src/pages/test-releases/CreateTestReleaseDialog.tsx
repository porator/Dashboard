import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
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
import { FormField } from "../../components/ui/form";
import { Input } from "../../components/ui/input";
import { MultiSelect } from "../../components/ui/multi-select";
import { Select } from "../../components/ui/select";
import { MOCK_BUILDS } from "../builds/builds-data";
import { MOCK_TESTERS } from "../testers/testers-data";
import {
  createTestReleaseSchema,
  type CreateTestReleaseValues,
} from "./create-test-release-schema";

/** Builds that can be distributed to testers. */
const RELEASABLE_STATUSES = new Set([
  "Ready for Testing",
  "Testing Active",
  "Selective Release",
  "Full Release",
]);

const BUILD_OPTIONS = MOCK_BUILDS.filter((b) => RELEASABLE_STATUSES.has(b.status)).map(
  (b) => ({ value: b.buildId, label: b.versionName, detail: b.versionCode }),
);

const TESTER_OPTIONS = MOCK_TESTERS.map((t) => ({
  value: t.customerId,
  label: t.customerId,
  detail: t.currentVersion,
}));

interface CreateTestReleaseDialogProps {
  trigger: ReactNode;
  /** Called after a successful creation so the releases table can refresh. */
  onCreated: (values: CreateTestReleaseValues) => void;
}

export function CreateTestReleaseDialog({ trigger, onCreated }: CreateTestReleaseDialogProps) {
  const [open, setOpen] = useState(false);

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
  const canSubmit = name.trim().length > 0 && buildId !== "" && testers.length > 0;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) reset();
  }

  function onSubmit(values: CreateTestReleaseValues) {
    onCreated(values);
    toast.success("Test release created");
    setOpen(false);
    reset();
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
          <FormField label="Release Name" htmlFor="release-name" error={errors.name?.message}>
            <Input
              id="release-name"
              placeholder="e.g. Internal QA Build"
              required
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "release-name-error" : undefined}
              {...register("name")}
            />
          </FormField>

          <FormField label="Build" htmlFor="release-build" error={errors.buildId?.message}>
            <Controller
              control={control}
              name="buildId"
              render={({ field }) => (
                <Select
                  id="release-build"
                  options={BUILD_OPTIONS}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Select a build"
                  aria-invalid={!!errors.buildId}
                  aria-describedby={errors.buildId ? "release-build-error" : undefined}
                />
              )}
            />
          </FormField>

          <FormField label="Testers" htmlFor="release-testers" error={errors.testers?.message}>
            <Controller
              control={control}
              name="testers"
              render={({ field }) => (
                <MultiSelect
                  id="release-testers"
                  options={TESTER_OPTIONS}
                  values={field.value}
                  onChange={field.onChange}
                  placeholder="Select testers"
                  displayCount
                  checkboxes
                  aria-invalid={!!errors.testers}
                  aria-describedby={errors.testers ? "release-testers-error" : undefined}
                />
              )}
            />
          </FormField>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <Button type="submit" disabled={!canSubmit}>
              Create Release
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

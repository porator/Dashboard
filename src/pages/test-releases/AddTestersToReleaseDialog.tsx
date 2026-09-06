import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, addTestersToRelease, fetchActiveTesters } from "../../lib/api";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { FormField, FormMessage } from "../../components/ui/form";
import { MultiSelect } from "../../components/ui/multi-select";

interface AddTestersToReleaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  versionCode: number;
  /** Customer IDs already assigned to this release; excluded from the picker. */
  assignedIds: string[];
  onAdded: () => void;
}

export function AddTestersToReleaseDialog({
  open,
  onOpenChange,
  versionCode,
  assignedIds,
  onAdded,
}: AddTestersToReleaseDialogProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [options, setOptions] = useState<
    Array<{ value: string; label: string; detail?: string }>
  >([]);

  useEffect(() => {
    if (!open) return;
    setSelected([]);
    setSubmitError(null);
    setLoading(true);
    void (async () => {
      try {
        const active = await fetchActiveTesters();
        setOptions(
          active
            .filter((t) => !assignedIds.includes(t.customerId))
            .map((t) => ({
              value: t.customerId,
              label: t.customerId,
              detail: t.currentVersion,
            })),
        );
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load testers");
        setOptions([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [open, assignedIds]);

  async function handleSubmit() {
    if (!selected.length || submitting) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      await addTestersToRelease(versionCode, selected);
      onAdded();
      toast.success("Testers added — Update Pending");
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
      } else {
        setSubmitError(err instanceof Error ? err.message : "Failed to add testers");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !submitting && onOpenChange(next)}>
      <DialogContent size="sm" dismissable={!submitting} closeLabel="Close add testers dialog">
        <DialogHeader>
          <DialogTitle>Add testers</DialogTitle>
          <DialogDescription>
            Assign active pool testers to this test release.
          </DialogDescription>
        </DialogHeader>

        <FormField label="Testers" htmlFor="add-tr-testers">
          {loading ? (
            <p className="text-sm text-zinc-500">Loading testers…</p>
          ) : options.length === 0 ? (
            <p className="text-sm text-zinc-500">
              No additional testers available. Add testers to the pool first.
            </p>
          ) : (
            <MultiSelect
              id="add-tr-testers"
              options={options}
              values={selected}
              onChange={setSelected}
              placeholder="Select testers"
              displayCount
              checkboxes
              disabled={submitting}
            />
          )}
        </FormField>

        <FormMessage>{submitError}</FormMessage>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" disabled={submitting}>
              Cancel
            </Button>
          </DialogClose>
          <Button onClick={() => void handleSubmit()} disabled={submitting || !selected.length}>
            {submitting ? "Adding..." : "Add Selected"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

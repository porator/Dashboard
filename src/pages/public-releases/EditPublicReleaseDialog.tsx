import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, applyPublicReleaseEdits, buildPublicReleaseEditRequests } from "../../lib/api";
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
import { FormField } from "../../components/ui/form";
import { MultiSelect } from "../../components/ui/multi-select";
import { RadioCardGroup } from "../../components/ui/radio-group";
import { COUNTRY_OPTIONS } from "./create-release-schema";
import type { PublicRelease, UpdateType } from "./public-releases-data";

interface EditPublicReleaseDialogProps {
  release: PublicRelease | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/** Edit an in-flight public release: escalate to Forced, or widen distribution. */
export function EditPublicReleaseDialog({
  release,
  onOpenChange,
  onSaved,
}: EditPublicReleaseDialogProps) {
  const [updateType, setUpdateType] = useState<UpdateType>("Suggested");
  const [addedCountries, setAddedCountries] = useState<string[]>([]);
  const [expandToGlobal, setExpandToGlobal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (release) {
      setUpdateType(release.updateType);
      setAddedCountries([]);
      setExpandToGlobal(false);
    }
  }, [release]);

  if (!release) return null;

  const isSelective = release.distributionType === "Selective";
  const availableCountries = COUNTRY_OPTIONS.filter(
    (c) => !release.countries.includes(c.label) && !release.countries.includes(c.value),
  );

  const escalatesToForced = updateType === "Forced" && release.updateType === "Suggested";
  const hasChanges = escalatesToForced || expandToGlobal || addedCountries.length > 0;

  async function handleSave() {
    if (!release || !hasChanges) return;
    setSubmitting(true);
    try {
      const requests = buildPublicReleaseEditRequests({
        escalatesToForced,
        expandToGlobal,
        addedCountryCodes: addedCountries,
        existingCountryCodes: release.countryCodes,
      });
      await applyPublicReleaseEdits(release.id, requests);
      onSaved();
      toast.success("Public release updated");
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "FORCED_CANNOT_REVERT") {
          toast.error("Forced releases cannot be reverted to Suggested");
        } else if (err.code === "INVALID_UPDATE_REQUEST") {
          toast.error(err.message || "Invalid update request");
        } else if (err.code === "RELEASE_NOT_EDITABLE") {
          toast.error(err.message || "This release cannot be edited in its current state");
          onSaved();
          onOpenChange(false);
        } else if (err.status === 404) {
          toast.error("Release not found");
        } else {
          toast.error(err.message || "Could not update the release.");
        }
      } else {
        toast.error(err instanceof Error ? err.message : "Could not update the release.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(next) => !submitting && onOpenChange(next)}>
      <DialogContent
        dismissable={!submitting}
        closeLabel="Close edit release dialog"
      >
        <DialogHeader>
          <DialogTitle>Edit public release</DialogTitle>
          <DialogDescription>
            {release.name} · {release.build} · {release.distribution}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          <FormField label="Update type" htmlFor="edit-update-type">
            {release.updateType === "Forced" ? (
              <p className="text-sm leading-5 text-zinc-500">
                Forced Update — cannot be reverted to Suggested.
              </p>
            ) : (
              <>
                <RadioCardGroup
                  aria-label="Update type"
                  options={[
                    { value: "Suggested", title: "Suggested", description: "Users can dismiss" },
                    { value: "Forced", title: "Forced", description: "Required on launch" },
                  ]}
                  value={updateType}
                  onChange={(v) => setUpdateType(v as UpdateType)}
                  disabled={submitting}
                />
                <p className="text-sm leading-5 text-zinc-500">
                  Changing Forced → Suggested is not permitted once saved.
                </p>
              </>
            )}
          </FormField>

          {isSelective && (
            <>
              <FormField label="Add countries" htmlFor="edit-countries">
                <MultiSelect
                  id="edit-countries"
                  options={availableCountries}
                  values={addedCountries}
                  onChange={setAddedCountries}
                  placeholder="Select countries to add..."
                  disabled={submitting || expandToGlobal}
                />
              </FormField>

              <label className="flex items-center gap-2 text-sm leading-5 text-zinc-900">
                <input
                  type="checkbox"
                  checked={expandToGlobal}
                  disabled={submitting}
                  onChange={(e) => setExpandToGlobal(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-indigo-700 focus:ring-indigo-700/30"
                />
                Expand to Global
              </label>
            </>
          )}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" disabled={submitting}>
              Cancel
            </Button>
          </DialogClose>
          <Button onClick={handleSave} disabled={submitting || !hasChanges}>
            {submitting ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

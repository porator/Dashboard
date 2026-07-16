import { useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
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

interface AddTesterDialogProps {
  trigger: ReactNode;
  /** Existing customer IDs, used for duplicate detection. */
  existingIds: string[];
  /** Called after a successful add so the Testers table can refresh. */
  onAdded: (customerId: string) => void;
}

/** Mock API; swap for the real endpoint. Rejects with user-facing messages. */
function addTesterRequest(customerId: string, existingIds: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (existingIds.some((id) => id.toLowerCase() === customerId.toLowerCase())) {
        reject(new Error("Tester already exists."));
      } else if (!/^cus_[a-z0-9]{4,}$/i.test(customerId)) {
        reject(new Error("Customer ID not found."));
      } else {
        resolve();
      }
    }, 800);
  });
}

export function AddTesterDialog({ trigger, existingIds, onAdded }: AddTesterDialogProps) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleOpenChange(next: boolean) {
    if (!next && loading) return; // no dismissal mid-request
    setOpen(next);
    if (!next) {
      setValue("");
      setError(null);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    const customerId = value.trim();
    if (!customerId) {
      setError("Customer ID is required.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await addTesterRequest(customerId, existingIds);
      onAdded(customerId);
      toast.success("Tester added successfully");
      setOpen(false);
      setValue("");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        size="sm"
        dismissable={!loading}
        closeLabel="Close add tester dialog"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          inputRef.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Add tester</DialogTitle>
          <DialogDescription>
            Enter the Customer ID to add to your testing pool.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <FormField label="Customer ID" htmlFor="customer-id" error={error ?? undefined}>
            <Input
              ref={inputRef}
              id="customer-id"
              placeholder="cus_xxx"
              required
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError(null);
              }}
              disabled={loading}
              aria-invalid={!!error}
              aria-describedby={error ? "customer-id-error" : undefined}
            />
          </FormField>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary" disabled={loading}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={loading || !value.trim()}>
              {loading ? "Loading..." : "Add Tester"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

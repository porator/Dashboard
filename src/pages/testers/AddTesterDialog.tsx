import { useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { toast } from "sonner";
import { addTester } from "../../lib/api";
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
  /** Called after a successful add so the Testers table can refresh. */
  onAdded: () => void;
}

export function AddTesterDialog({ trigger, onAdded }: AddTesterDialogProps) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleOpenChange(next: boolean) {
    if (!next && loading) return;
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
      setError("Customer ID is required");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await addTester(customerId);
      onAdded();
      toast.success("Tester added");
      setOpen(false);
      setValue("");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to add tester";
      setError(message);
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
          <DialogTitle>Add Tester</DialogTitle>
          <DialogDescription className="sr-only">
            Add a tester to your pool by Customer ID.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <FormField label="Customer ID *" htmlFor="customer-id" error={error ?? undefined}>
            <Input
              ref={inputRef}
              id="customer-id"
              placeholder="Enter Customer ID"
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

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { toast } from "sonner";
import { CopyIcon, EyeIcon, EyeOffIcon } from "../../components/icons";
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
import { FormMessage } from "../../components/ui/form";
import { Input, Label } from "../../components/ui/input";
import { cn } from "../../lib/utils";
import {
  metaFor,
  revealCredential,
  revokeCredential,
  type Credential,
} from "./credentials-api";

interface RevokeCredentialDialogProps {
  /** The credential being revoked, or null when closed. */
  credential: Credential | null;
  /** Whether another active credential of this type remains after revoking. */
  hasSibling: boolean;
  onOpenChange: (open: boolean) => void;
  onRevoked: (id: string) => void;
}

/**
 * Destructive confirmation for revoking a credential. The user must paste the
 * full credential to prove ownership before the (red) Revoke button unlocks.
 */
export function RevokeCredentialDialog({
  credential,
  hasSibling,
  onOpenChange,
  onRevoked,
}: RevokeCredentialDialogProps) {
  const [plaintext, setPlaintext] = useState<string | null>(null);
  const [summaryRevealed, setSummaryRevealed] = useState(false);
  const [value, setValue] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!credential) return;
    let active = true;
    setPlaintext(null);
    setSummaryRevealed(false);
    setValue("");
    setTouched(false);
    revealCredential(credential.id)
      .then((secret) => {
        if (active) setPlaintext(secret);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [credential]);

  if (!credential) {
    return <Dialog open={false} onOpenChange={onOpenChange} />;
  }

  const meta = metaFor(credential.type);
  const matched = plaintext !== null && value === plaintext;
  const showError =
    value.trim() !== "" &&
    !matched &&
    (touched || (plaintext !== null && value.length >= plaintext.length));

  async function copySummary() {
    const secret = plaintext ?? (credential ? await revealCredential(credential.id) : null);
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
      toast.success("Credential copied");
    } catch {
      toast.error("Couldn't copy to clipboard");
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!credential || !matched || submitting) return;
    setSubmitting(true);
    try {
      await revokeCredential(credential.id, value);
      onRevoked(credential.id);
      toast.success("Credential revoked.");
      onOpenChange(false);
    } catch {
      toast.error("Couldn't revoke credential. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const summaryDisplay = summaryRevealed && plaintext ? plaintext : credential.maskedValue;
  const errorId = "revoke-confirm-error";

  return (
    <Dialog open onOpenChange={(next) => !submitting && onOpenChange(next)}>
      <DialogContent
        dismissable={!submitting}
        closeLabel="Close revoke credential dialog"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          inputRef.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Revoke {meta.name}</DialogTitle>
          <DialogDescription>
            {hasSibling
              ? "Revoking immediately breaks any integration still using this credential. Your other active credential of this type keeps working. This action cannot be undone."
              : "Revoking immediately breaks any integration still using this credential. This action cannot be undone."}
          </DialogDescription>
        </DialogHeader>

        <dl className="flex flex-col gap-3 rounded-md border border-zinc-200 bg-zinc-50/60 p-4">
          <div className="flex flex-col gap-1.5">
            <dt className="text-xs font-medium text-zinc-500">Credential</dt>
            <dd className="flex h-10 items-center gap-1 rounded-md border border-input-token bg-white px-3">
              <span className="min-w-0 flex-1 truncate font-mono text-sm text-zinc-600">
                {summaryDisplay}
              </span>
              <SummaryIconButton
                label={summaryRevealed ? "Hide credential" : "Reveal credential"}
                onClick={() => setSummaryRevealed((v) => !v)}
                disabled={plaintext === null}
              >
                {summaryRevealed ? (
                  <EyeOffIcon className="h-4 w-4" />
                ) : (
                  <EyeIcon className="h-4 w-4" />
                )}
              </SummaryIconButton>
              <SummaryIconButton label="Copy credential" onClick={copySummary}>
                <CopyIcon className="h-4 w-4" />
              </SummaryIconButton>
            </dd>
          </div>
          <div className="flex gap-8">
            <div className="flex flex-col gap-1">
              <dt className="text-xs font-medium text-zinc-500">Created</dt>
              <dd className="text-sm text-zinc-900">{credential.createdAt}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs font-medium text-zinc-500">Created by</dt>
              <dd className="text-sm text-zinc-900">{credential.createdBy}</dd>
            </div>
          </div>
        </dl>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2">
          <Label htmlFor="revoke-confirm">Paste The Credential To Confirm</Label>
          <Input
            ref={inputRef}
            id="revoke-confirm"
            placeholder="Paste credential here"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={() => setTouched(true)}
            disabled={submitting}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={showError}
            aria-describedby={showError ? errorId : undefined}
            className={cn(
              "font-mono",
              showError && "border-destructive focus-visible:ring-destructive/30",
            )}
          />
          <FormMessage id={errorId}>
            {showError ? "Credential doesn't match." : undefined}
          </FormMessage>

          <DialogFooter className="mt-4">
            <DialogClose asChild>
              <Button type="button" variant="secondary" disabled={submitting}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" variant="destructive" disabled={!matched || submitting}>
              {submitting ? "Revoking…" : "Revoke"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SummaryIconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex size-6 shrink-0 items-center justify-center rounded text-zinc-500 transition-colors duration-150 hover:text-zinc-800 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none disabled:opacity-40 disabled:hover:text-zinc-500"
    >
      {children}
    </button>
  );
}

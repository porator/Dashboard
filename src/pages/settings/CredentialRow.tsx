import { useEffect, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { toast } from "sonner";
import { CopyIcon, EyeIcon, EyeOffIcon, TrashIcon } from "../../components/icons";
import { cn } from "../../lib/utils";
import { revealCredential, type Credential } from "./credentials-api";

interface CredentialRowProps {
  credential: Credential;
  /** Plaintext of a just-generated credential (session-only), or null. */
  freshValue: string | null;
  /** Read-only slots (FF off, or Phase-2 types) hide the revoke control. */
  readOnly: boolean;
  onRevoke: (credential: Credential) => void;
}

export function CredentialRow({
  credential,
  freshValue,
  readOnly,
  onRevoke,
}: CredentialRowProps) {
  const [revealed, setRevealed] = useState(false);
  const [plaintext, setPlaintext] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const copyRef = useRef<HTMLButtonElement>(null);

  const isFresh = freshValue !== null;

  // A freshly rotated credential is shown once: reveal it and focus Copy.
  useEffect(() => {
    if (freshValue !== null) {
      setPlaintext(freshValue);
      setRevealed(true);
      const id = window.setTimeout(() => copyRef.current?.focus(), 0);
      return () => window.clearTimeout(id);
    }
    setRevealed(false);
    setPlaintext(null);
  }, [freshValue]);

  async function toggleReveal() {
    if (revealed) {
      setRevealed(false);
      return;
    }
    if (plaintext) {
      setRevealed(true);
      return;
    }
    setRevealing(true);
    try {
      const secret = await revealCredential(credential.id);
      setPlaintext(secret);
      setRevealed(true);
    } catch {
      toast.error("Couldn't reveal credential");
    } finally {
      setRevealing(false);
    }
  }

  async function copy() {
    try {
      let secret = plaintext ?? freshValue;
      if (!secret) {
        secret = await revealCredential(credential.id);
        setPlaintext(secret);
      }
      await navigator.clipboard.writeText(secret);
      toast.success("Credential copied");
    } catch {
      toast.error("Couldn't copy to clipboard");
    }
  }

  const displayValue = revealed && plaintext ? plaintext : credential.maskedValue;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex w-full items-center gap-3">
        <div
          className={cn(
            "flex h-10 min-w-0 flex-1 items-center gap-1 rounded-md border bg-white px-3 transition-colors duration-200",
            isFresh ? "border-indigo-400 ring-2 ring-indigo-100" : "border-input-token",
          )}
        >
          <span className="min-w-0 flex-1 truncate font-mono text-sm text-zinc-500">
            {displayValue}
          </span>
          <IconButton
            label={revealed ? "Hide credential" : "Reveal credential"}
            onClick={toggleReveal}
            disabled={revealing}
          >
            {revealed ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
          </IconButton>
          <IconButton ref={copyRef} label="Copy credential" onClick={copy}>
            <CopyIcon className="h-4 w-4" />
          </IconButton>
          {!readOnly && (
            <IconButton label="Revoke credential" onClick={() => onRevoke(credential)}>
              <TrashIcon className="h-4 w-4" />
            </IconButton>
          )}
        </div>
      </div>

      {isFresh && (
        <p className="text-sm leading-snug text-indigo-600">
          Copy this credential now. For security reasons it won't be shown again.
        </p>
      )}

      <p className="text-sm leading-none text-zinc-500">
        Created by {credential.createdBy} · {credential.createdAt}
      </p>
    </div>
  );
}

interface IconButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

function IconButton({ label, onClick, disabled, children, ref }: IconButtonProps) {
  return (
    <button
      ref={ref}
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

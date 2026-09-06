import { CirclePlusIcon } from "../../components/icons";
import { Button } from "../../components/ui/button";
import { Chip } from "../../components/ui/Chip";
import { CredentialRow } from "./CredentialRow";
import {
  MAX_ACTIVE_PER_TYPE,
  type Credential,
  type CredentialType,
  type TypeMeta,
} from "./credentials-api";

interface CredentialTypeGroupProps {
  meta: TypeMeta;
  /** Active credentials for this type (0–2). */
  credentials: Credential[];
  /** Plaintext of just-generated credentials, keyed by credential id. */
  freshValues: Record<string, string>;
  /** When false, the group is read-only (FF off, or a Phase-2 type). */
  editable: boolean;
  /** Note explaining why the group is read-only (e.g. Phase 2), or null. */
  phaseNote: string | null;
  generating: boolean;
  onGenerate: (type: CredentialType) => void;
  onRevoke: (credential: Credential) => void;
}

export function CredentialTypeGroup({
  meta,
  credentials,
  freshValues,
  editable,
  phaseNote,
  generating,
  onGenerate,
  onRevoke,
}: CredentialTypeGroupProps) {
  const atLimit = credentials.length >= MAX_ACTIVE_PER_TYPE;
  const isEmpty = credentials.length === 0;
  // The button is present only while there's an open slot; it disappears at the
  // 2-active limit and returns once a credential is revoked.
  const showGenerate = editable && !atLimit;

  return (
    <div className="flex flex-col gap-4 px-4 py-6 md:px-9 md:py-8">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <h3 className="text-sm leading-none font-medium text-zinc-900">{meta.name}</h3>
            {!isEmpty && (
              <Chip
                tone="bg-green-500/20 text-green-500"
                label={
                  <>
                    <span className="size-2 rounded-full bg-green-500" />
                    Active
                  </>
                }
              />
            )}
          </div>
          <p className="text-sm leading-snug text-zinc-500">{meta.description}</p>
          <code className="text-xs text-zinc-400">{meta.header}</code>
        </div>
        {editable && credentials.length > 0 && (
          <span className="shrink-0 text-xs text-zinc-400">
            {credentials.length} of {MAX_ACTIVE_PER_TYPE} active
          </span>
        )}
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-8">
        <div className="flex w-full min-w-0 max-w-[560px] flex-col gap-5">
          {isEmpty && editable ? (
            <div className="flex h-10 items-center rounded-md border border-dashed border-input-token bg-zinc-50/60 px-3">
              <span className="text-sm text-zinc-400">No active credentials</span>
            </div>
          ) : (
            credentials.map((credential) => (
              <CredentialRow
                key={credential.id}
                credential={credential}
                freshValue={freshValues[credential.id] ?? null}
                readOnly={!editable}
                onRevoke={onRevoke}
              />
            ))
          )}
        </div>

        {showGenerate && (
          <Button
            variant={isEmpty ? "default" : "secondary"}
            disabled={generating}
            onClick={() => onGenerate(meta.type)}
            className="w-full shrink-0 md:w-auto"
          >
            <CirclePlusIcon aria-hidden className="h-4 w-4" />
            {generating ? "Generating…" : "Generate New"}
          </Button>
        )}
      </div>

      {phaseNote && <p className="text-sm leading-snug text-zinc-400">{phaseNote}</p>}
    </div>
  );
}

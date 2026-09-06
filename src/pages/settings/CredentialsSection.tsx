import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CircleCheckIcon, RefreshIcon } from "../../components/icons";
import { Button } from "../../components/ui/button";
import { Skeleton } from "../../components/ui/skeleton";
import { useFeatureFlag } from "../../lib/feature-flags";
import { CredentialTypeGroup } from "./CredentialTypeGroup";
import { RevokeCredentialDialog } from "./RevokeCredentialDialog";
import {
  ConflictError,
  CredentialStatus,
  TYPE_META,
  fetchCredentials,
  generateCredential,
  maskValue,
  type Credential,
  type CredentialType,
} from "./credentials-api";

type LoadState = "loading" | "error" | "ready";

/** The signed-in publisher user, recorded as `createdBy` on new credentials. */
const CURRENT_USER = "Daniel Hershkovits";

export function CredentialsSection() {
  const ffOn = useFeatureFlag("credentials_v2");

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [fresh, setFresh] = useState<Record<string, string>>({});
  const [reloadKey, setReloadKey] = useState(0);

  const [generatingType, setGeneratingType] = useState<CredentialType | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<Credential | null>(null);

  useEffect(() => {
    let active = true;
    setLoadState("loading");
    fetchCredentials()
      .then((list) => {
        if (!active) return;
        setCredentials(list);
        setLoadState("ready");
      })
      .catch(() => {
        if (active) setLoadState("error");
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const doGenerate = useCallback(
    async (type: CredentialType) => {
      setGeneratingType(type);
      try {
        const res = await generateCredential(type, CURRENT_USER);
        setCredentials((prev) => [
          ...prev,
          {
            id: res.credentialId,
            publisherId: prev[0]?.publisherId ?? "",
            type,
            maskedValue: maskValue(res.plaintextCredential),
            lastFour: res.plaintextCredential.slice(-4),
            status: CredentialStatus.ACTIVE,
            createdBy: CURRENT_USER,
            createdAt: res.createdAt,
          },
        ]);
        setFresh((prev) => ({ ...prev, [res.credentialId]: res.plaintextCredential }));
        toast("Copy it now — you won't see it again", {
          description: "Token generated successfully",
          icon: <CircleCheckIcon className="h-4 w-4 text-muted-foreground" />,
          duration: 5000,
        });
      } catch (err) {
        toast.error(
          err instanceof ConflictError
            ? err.message
            : "Couldn't generate credential. Try again.",
        );
      } finally {
        setGeneratingType(null);
      }
    },
    [],
  );

  const handleRevoked = useCallback((id: string) => {
    setCredentials((prev) => prev.filter((c) => c.id !== id));
    setFresh((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const groups = useMemo(
    () =>
      TYPE_META.map((meta) => ({
        meta,
        list: credentials.filter((c) => c.type === meta.type),
      })),
    [credentials],
  );

  const revokeHasSibling = revokeTarget
    ? credentials.some((c) => c.type === revokeTarget.type && c.id !== revokeTarget.id)
    : false;

  return (
    <section className="w-full max-w-[1144px] rounded-[10px] border border-zinc-200 bg-white">
      <div className="px-4 py-6 md:px-9 md:py-8">
        <h2 className="text-xl leading-7 font-semibold text-zinc-900">Credentials</h2>
        <p className="mt-1.5 text-base leading-6 text-zinc-500">
          {ffOn
            ? "Rotate keys with zero downtime — a new key stays active alongside the old one until you revoke it."
            : "Keys and tokens required to authenticate your API and SDK requests."}
        </p>
      </div>

      <div className="divide-y divide-zinc-200 border-t border-zinc-200">
        {loadState === "loading" && <GroupSkeletons />}

        {loadState === "error" && (
          <div className="flex flex-col items-start gap-3 px-4 py-8 md:px-9 md:py-10">
            <div>
              <p className="text-sm font-medium text-zinc-900">Couldn't load credentials.</p>
              <p className="mt-1 text-sm text-zinc-500">Something went wrong. Try again.</p>
            </div>
            <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
              <RefreshIcon aria-hidden className="h-4 w-4" />
              Try again
            </Button>
          </div>
        )}

        {loadState === "ready" &&
          groups.map(({ meta, list }) => (
            <CredentialTypeGroup
              key={meta.type}
              meta={meta}
              credentials={list}
              freshValues={fresh}
              editable={ffOn && meta.phase === 1}
              phaseNote={
                ffOn && meta.phase === 2
                  ? "Rotation for the Main Key arrives in Phase 2."
                  : null
              }
              generating={generatingType === meta.type}
              onGenerate={doGenerate}
              onRevoke={setRevokeTarget}
            />
          ))}
      </div>

      <RevokeCredentialDialog
        credential={revokeTarget}
        hasSibling={revokeHasSibling}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
        onRevoked={handleRevoked}
      />
    </section>
  );
}

function GroupSkeletons() {
  return (
    <>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="flex flex-col gap-4 px-4 py-6 md:px-9 md:py-8">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-64" />
          </div>
          <Skeleton className="h-10 w-full max-w-[560px]" />
          <Skeleton className="h-9 w-36" />
        </div>
      ))}
    </>
  );
}

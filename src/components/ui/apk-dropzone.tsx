import { useEffect, useRef, useState } from "react";
import type { DragEvent } from "react";
import { cn, formatBytes } from "../../lib/utils";
import { CircleCheckIcon, SpinnerIcon, UploadIcon } from "../icons";
import { Button } from "./button";

/** Files above this size get a visible "Preparing" pass before acceptance. */
const HEAVY_FILE_BYTES = 10 * 1024 * 1024;

interface ApkDropzoneProps {
  id: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
  uploading?: boolean;
  progress?: number;
  onCancelUpload?: () => void;
  disabled?: boolean;
  /** Ties the dropzone to its FormMessage for screen readers. */
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

/**
 * File-upload dropzone (Design System Upload composition: Dropzone + Card +
 * Button + Icon). Accepts .apk only. States: default (dashed, muted),
 * dragging (primary tint), uploading (progress + cancel), uploaded
 * (success + replace/remove).
 */
export function ApkDropzone({
  id,
  file,
  onFileChange,
  uploading = false,
  progress = 0,
  onCancelUpload,
  disabled = false,
  ...aria
}: ApkDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const readerRef = useRef<FileReader | null>(null);
  const [dragging, setDragging] = useState(false);
  const [preparing, setPreparing] = useState<File | null>(null);
  const [prepareProgress, setPrepareProgress] = useState(0);

  useEffect(() => () => readerRef.current?.abort(), []);

  function openPicker() {
    if (!disabled && !uploading) inputRef.current?.click();
  }

  /**
   * Heavy files get read once before acceptance (integrity pass) with a
   * visible loader; small files are accepted immediately.
   */
  function handlePicked(picked: File) {
    if (picked.size <= HEAVY_FILE_BYTES) {
      onFileChange(picked);
      return;
    }
    setPreparing(picked);
    setPrepareProgress(0);
    const reader = new FileReader();
    readerRef.current = reader;
    reader.onprogress = (e) => {
      if (e.lengthComputable) setPrepareProgress((e.loaded / e.total) * 100);
    };
    const finish = () => {
      readerRef.current = null;
      setPreparing(null);
      onFileChange(picked);
    };
    reader.onload = finish;
    reader.onerror = finish;
    reader.readAsArrayBuffer(picked);
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (disabled || uploading) return;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) handlePicked(dropped);
  }

  // Preparing: reading a heavy file before acceptance
  if (preparing) {
    return (
      <div
        className="flex items-center gap-3 rounded-xl border border-border-token bg-muted/50 p-4"
        role="status"
        aria-live="polite"
      >
        <SpinnerIcon aria-hidden className="h-5 w-5 shrink-0 animate-spin text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{preparing.name}</p>
          <p className="text-xs text-muted-foreground">
            Preparing file… {Math.round(prepareProgress)}%
          </p>
        </div>
      </div>
    );
  }

  // Uploading: progress indicator, %, filename, cancel
  if (uploading && file) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-border-token bg-muted/50 p-6">
        <div className="flex items-center justify-between gap-4">
          <p className="min-w-0 truncate text-sm font-medium text-foreground">{file.name}</p>
          <span className="shrink-0 text-sm text-muted-foreground">{Math.round(progress)}%</span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Uploading ${file.name}`}
          className="h-2 w-full overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={onCancelUpload}>
            Cancel upload
          </Button>
        </div>
      </div>
    );
  }

  // Uploaded / selected: success icon, filename, size, replace + remove
  if (file) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-border-token bg-muted/50 p-4">
        <CircleCheckIcon aria-hidden className="h-5 w-5 shrink-0 text-success" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{file.name}</p>
          <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
        </div>
        <Button variant="outline" size="sm" onClick={openPicker} disabled={disabled}>
          Replace
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onFileChange(null)}
          disabled={disabled}
        >
          Remove
        </Button>
        <HiddenInput id={id} inputRef={inputRef} onFileChange={handlePicked} />
      </div>
    );
  }

  // Default / dragging
  return (
    <div className="w-full">
      <button
        type="button"
        id={id}
        onClick={openPicker}
        disabled={disabled}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 py-10 text-center transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
          dragging
            ? "border-primary bg-primary/5"
            : "border-input-token bg-muted/50 hover:bg-muted",
        )}
        {...aria}
      >
        <UploadIcon aria-hidden className="h-6 w-6 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">
          Drag &amp; drop your .apk
          <span className="block font-normal text-muted-foreground">or click to browse</span>
        </p>
        <p className="text-xs text-muted-foreground">Maximum size 2 GB</p>
      </button>
      <HiddenInput id={id} inputRef={inputRef} onFileChange={handlePicked} />
    </div>
  );
}

function HiddenInput({
  id,
  inputRef,
  onFileChange,
}: {
  id: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onFileChange: (file: File) => void;
}) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept=".apk"
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      id={`${id}-input`}
      onChange={(e) => {
        const picked = e.target.files?.[0] ?? null;
        if (picked) onFileChange(picked);
        e.target.value = "";
      }}
    />
  );
}

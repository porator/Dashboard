import * as DialogPrimitive from "@radix-ui/react-dialog";
import type { ComponentPropsWithoutRef, HTMLAttributes } from "react";
import { forwardRef } from "react";
import { cn } from "../../lib/utils";
import { XIcon } from "../icons";
import { Button } from "./button";

/*
 * Design-system Dialog (shadcn dialog over Radix): focus trap, Esc to close,
 * outside-click close, focus returned to the trigger — all inherited from
 * Radix. On mobile it renders as a full-width bottom sheet (Drawer pattern).
 */

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

interface DialogContentProps
  extends ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  /** Blocks Esc/outside-click dismissal (e.g. while an upload is running). */
  dismissable?: boolean;
  /** Accessible label for the top-right close button. */
  closeLabel?: string;
  /** "default" for forms/tables, "sm" for single-field dialogs. */
  size?: "default" | "sm";
}

const CONTENT_SIZES = {
  default: "w-[640px]",
  sm: "w-[440px]",
} as const;

export const DialogContent = forwardRef<HTMLDivElement, DialogContentProps>(
  (
    { className, children, dismissable = true, closeLabel = "Close", size = "default", ...props },
    ref,
  ) => (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-foreground/40 backdrop-blur-sm" />
      <DialogPrimitive.Content
        ref={ref}
        onEscapeKeyDown={(e) => {
          if (!dismissable) e.preventDefault();
        }}
        onPointerDownOutside={(e) => {
          if (!dismissable) e.preventDefault();
        }}
        onInteractOutside={(e) => {
          if (!dismissable) e.preventDefault();
        }}
        className={cn(
          "fixed z-50 flex max-w-[90vw] flex-col gap-6 rounded-xl bg-background p-8 shadow-lg focus:outline-none",
          CONTENT_SIZES[size],
          // Desktop/tablet: centered dialog
          "sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2",
          // Mobile: full-width bottom sheet (Drawer pattern)
          "max-sm:inset-x-0 max-sm:bottom-0 max-sm:max-h-[92vh] max-sm:w-full max-sm:max-w-full max-sm:overflow-y-auto max-sm:rounded-b-none max-sm:p-6",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={closeLabel}
            className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
          >
            <XIcon aria-hidden className="h-4 w-4" />
          </Button>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  ),
);
DialogContent.displayName = "DialogContent";

export function DialogHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1.5", className)} {...props} />;
}

export const DialogTitle = forwardRef<
  HTMLHeadingElement,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-lg leading-7 font-semibold text-foreground", className)}
    {...props}
  />
));
DialogTitle.displayName = "DialogTitle";

export const DialogDescription = forwardRef<
  HTMLParagraphElement,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm leading-5 text-muted-foreground", className)}
    {...props}
  />
));
DialogDescription.displayName = "DialogDescription";

export function DialogFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex justify-end gap-3 max-sm:sticky max-sm:bottom-0 max-sm:-mx-6 max-sm:border-t max-sm:border-border-token max-sm:bg-background max-sm:px-6 max-sm:pt-4",
        className,
      )}
      {...props}
    />
  );
}

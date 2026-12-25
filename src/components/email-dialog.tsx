"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { site } from "@/lib/content";
import { cn } from "@/lib/utils";

/**
 * Classic 1-bit pixel system dialog: double-bordered Bone Cream window over a
 * 50% checkerboard dithered Void Black scrim. Focus stays trapped inside until
 * closed, then returns to the trigger.
 */
export default function EmailDialog({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const primaryAction = useRef<HTMLButtonElement>(null);
  const copyTimer = useRef<number | undefined>(undefined);

  const close = useCallback(() => {
    setOpen(false);
    trigger.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = panel.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])'
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    (
      primaryAction.current ??
      panel.current?.querySelector<HTMLElement>("button, a")
    )?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  useEffect(() => {
    setMounted(true);
    return () => window.clearTimeout(copyTimer.current);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; the address is on screen either way.
    }
  };

  return (
    <>
      <button
        ref={trigger}
        type='button'
        onClick={() => setOpen(true)}
        className={cn("pill pill-outline", className)}
      >
        {children}
      </button>

      {mounted
        ? createPortal(
            <div
              aria-hidden={!open}
              className={cn(
                "fixed inset-0 z-[80] flex items-center justify-center px-16",
                "transition-opacity duration-100 ease-[steps(2,end)]",
                open ? "opacity-100" : "pointer-events-none opacity-0"
              )}
            >
              <button
                type='button'
                tabIndex={-1}
                aria-label='Close'
                onClick={close}
                className='pixel-scrim absolute inset-0'
              />

              <div
                ref={panel}
                role='dialog'
                aria-modal='true'
                aria-label='Email address'
                className='pixel-dialog-frame relative flex w-full max-w-[460px] flex-col items-start p-24'
              >
                <div className='flex w-full items-center gap-12 border-b-2 border-void-black pb-12'>
                  <p className='eyebrow flex shrink-0 items-center gap-8'>
                    <span
                      aria-hidden
                      className='inline-block size-[8px] flex-none bg-alarm-red'
                    />
                    Direct line
                  </p>
                  <div
                    aria-hidden
                    className='pixel-titlebar-stripes flex-1'
                  />
                  <button
                    type='button'
                    onClick={close}
                    aria-label='Close dialog'
                    className='eyebrow flex size-[26px] items-center justify-center border-2 border-void-black bg-bone-cream leading-none hover:bg-void-black hover:text-bone-cream'
                  >
                    ×
                  </button>
                </div>

                <p className='mt-20 text-[18px] font-bold tracking-[-0.01em] break-all sm:text-[20px]'>
                  {site.email.split("@")[0]}
                  <wbr />@{site.email.split("@")[1]}
                </p>

                <div className='mt-24 flex flex-wrap gap-12'>
                  <button
                    ref={primaryAction}
                    type='button'
                    onClick={copy}
                    className='pill'
                  >
                    {copied ? "Copied!" : "Copy address"}
                  </button>
                  <a href={`mailto:${site.email}`} className='pill pill-outline'>
                    Open mail app
                  </a>
                </div>

                <div className='mt-24 flex w-full items-center justify-between border-t-2 border-void-black pt-12'>
                  <span className='eyebrow'>ESC to close</span>
                  <button
                    type='button'
                    onClick={close}
                    className='eyebrow link-underline'
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}

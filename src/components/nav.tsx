"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { nav, site } from "@/lib/content";

/**
 * Square pixel logo seal on the left, crisp stepped pixel tabs in the center,
 * and the primary Resume action on the right. Active routes show an Alarm Red
 * 6px hardware pip inside the dark tab.
 */
export default function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className='border-b-2 border-void-black bg-bone-cream text-void-black'>
      <nav
        aria-label='Primary'
        className='intro-rise page-frame flex h-[66px] items-center gap-12'
        style={{ "--intro-delay": "60ms" } as React.CSSProperties}
      >
        <Link href='/' className='logo-mark' aria-label={site.name}>
          S
        </Link>
        <p className='eyebrow hidden sm:block'>Vol. 01</p>

        <ul className='hidden flex-1 items-center justify-center gap-8 md:flex'>
          {nav.map((item) => {
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("pill", active ? "" : "pill-outline")}
                >
                  {active ? (
                    <span
                      aria-hidden
                      className='inline-block size-[6px] flex-none bg-alarm-red'
                    />
                  ) : null}
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className='ml-auto flex items-center gap-8 md:ml-0'>
          <a
            href={site.resume}
            target='_blank'
            rel='noopener noreferrer'
            className='pill'
          >
            Resume
          </a>
          <button
            type='button'
            className='logo-mark md:hidden'
            aria-expanded={open}
            aria-controls='nav-overflow'
            onClick={() => setOpen((value) => !value)}
          >
            <span className='sr-only'>{open ? "Close menu" : "Open menu"}</span>
            {open ? "×" : "+"}
          </button>
        </div>
      </nav>

      {open ? (
        <div
          id='nav-overflow'
          className='border-t-2 border-void-black bg-bone-cream px-16 py-16 md:hidden'
        >
          <ul className='flex flex-col gap-8'>
            {nav.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn("pill w-full", active ? "" : "pill-outline")}
                  >
                    {active ? (
                      <span
                        aria-hidden
                        className='inline-block size-[6px] flex-none bg-alarm-red'
                      />
                    ) : null}
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

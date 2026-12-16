"use client";

import { useRef, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * OBS-0014: a filter bar that applies itself. Picking from a dropdown filters at once; typing in a
 * search box filters after a short pause (or on Enter). No Filter / Apply button; a Clear button
 * appears while any filter is set. Filters stay in the URL, so links, Back and refresh keep working.
 */
export function FilterBar({
  children, className = "mb-4 flex flex-wrap items-center gap-2", active, clearHref, delayMs = 450,
}: {
  children: React.ReactNode;
  className?: string;
  /** true while any filter is set (the server knows from searchParams) */
  active: boolean;
  /** where Clear goes; keep here any setting that is not a filter (e.g. a view mode) */
  clearHref: string;
  delayMs?: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pending, start] = useTransition();

  const go = (href: string) => start(() => router.replace(href, { scroll: false }));
  const apply = () => {
    if (timer.current) clearTimeout(timer.current);
    if (!form.current) return;
    const q = new URLSearchParams();
    for (const [k, v] of new FormData(form.current)) if (typeof v === "string" && v.trim()) q.set(k, v.trim());
    const s = q.toString();
    go(s ? `${pathname}?${s}` : pathname);
  };
  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    for (const el of Array.from(form.current?.elements ?? [])) {
      if (el instanceof HTMLSelectElement) el.value = "";
      else if (el instanceof HTMLInputElement && el.type !== "hidden" && el.type !== "submit") el.value = "";
    }
    go(clearHref);
  };

  return (
    <form
      ref={form}
      role="search"
      className={className}
      onSubmit={(e) => { e.preventDefault(); apply(); }}
      onChange={(e) => {
        const el = e.target as HTMLElement;
        if (el instanceof HTMLInputElement && (el.type === "text" || el.type === "search" || el.type === "")) {
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(apply, delayMs);
        } else apply();
      }}
    >
      {children}
      {/* keeps Enter working in the search box; not shown */}
      <button type="submit" className="sr-only" tabIndex={-1}>Apply filters</button>
      {active && <button type="button" onClick={clear} className="btn-ghost">Clear</button>}
      <span aria-live="polite" className="text-xs text-slate-400">{pending ? "Updating…" : ""}</span>
    </form>
  );
}

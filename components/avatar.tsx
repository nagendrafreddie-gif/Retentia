"use client";
import { useEffect, useState } from "react";
import { initials } from "@/lib/avatars";

/** Fired by the profile page so every avatar on screen updates the moment a photo is picked. */
export const AVATAR_EVENT = "retentia:avatar";
export function announceAvatar(url: string | null) {
  window.dispatchEvent(new CustomEvent<string | null>(AVATAR_EVENT, { detail: url }));
}

/** Circular photo, or the user's initials when none is set. `live` follows AVATAR_EVENT. */
export function Avatar({ url, name, size = 36, live = false, className = "" }: { url: string | null; name: string; size?: number; live?: boolean; className?: string }) {
  const [src, setSrc] = useState(url);
  useEffect(() => setSrc(url), [url]);
  useEffect(() => {
    if (!live) return;
    const on = (e: Event) => setSrc((e as CustomEvent<string | null>).detail);
    window.addEventListener(AVATAR_EVENT, on);
    return () => window.removeEventListener(AVATAR_EVENT, on);
  }, [live]);
  const style = { width: size, height: size };
  if (src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={`${name}'s profile photo`} style={style} className={`shrink-0 rounded-full bg-slate-100 object-cover ring-1 ring-slate-200 ${className}`} onError={() => setSrc(null)} />;
  return (
    <span
      style={{ ...style, fontSize: Math.max(11, Math.round(size * 0.38)) }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700 ring-1 ring-indigo-200 ${className}`}
      aria-label={`${name} (no photo)`}
    >
      {initials(name)}
    </span>
  );
}

/** Top-right header avatar: links to My profile; shows a small camera badge while no photo is set. */
export function HeaderAvatar({ url, name, href }: { url: string | null; name: string; href: string | null }) {
  const [has, setHas] = useState(!!url);
  useEffect(() => setHas(!!url), [url]);
  useEffect(() => {
    const on = (e: Event) => setHas(!!(e as CustomEvent<string | null>).detail);
    window.addEventListener(AVATAR_EVENT, on);
    return () => window.removeEventListener(AVATAR_EVENT, on);
  }, []);
  const inner = (
    <span className="relative inline-block">
      <Avatar url={url} name={name} size={36} live />
      {!has && (
        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-white text-slate-500 shadow ring-1 ring-slate-200" aria-hidden="true">
          <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="currentColor"><path d="M5.5 3 6.4 1.8A1 1 0 0 1 7.2 1.4h1.6a1 1 0 0 1 .8.4L10.5 3H13a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 13 13H3a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 3 3zM8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6m0-1.4a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2"/></svg>
        </span>
      )}
    </span>
  );
  if (!href) return inner;
  return (
    <a href={href} className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500" title={has ? "My profile" : "Add a profile photo"} aria-label={has ? "Open my profile" : "Add a profile photo"}>
      {inner}
    </a>
  );
}

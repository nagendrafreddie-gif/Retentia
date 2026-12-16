"use client";
import { useRef, useState, useTransition } from "react";
import { Avatar, announceAvatar } from "./avatar";
import { AVATAR_MAX_BYTES, AVATAR_TYPES, PRESET_AVATARS } from "@/lib/avatars";
import { choosePresetAvatarAction, removeAvatarAction, uploadAvatarAction, type AvatarResult } from "@/app/actions/profile";

/** Profile Photo & Avatar card: upload (JPG/PNG/WebP ≤ 2 MB) or pick a preset. Every choice saves at once. */
export function AvatarPicker({ name, current }: { name: string; current: string | null }) {
  const [url, setUrl] = useState(current);
  const [msg, setMsg] = useState<AvatarResult>(null);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  function apply(next: string | null, run: () => Promise<AvatarResult>) {
    const prev = url;
    setUrl(next); announceAvatar(next); // instant preview, header included
    start(async () => {
      const r = await run();
      setMsg(r);
      if (r?.error) { setUrl(prev); announceAvatar(prev); }
      else if (r && "url" in r) { setUrl(r.url ?? null); announceAvatar(r.url ?? null); }
    });
  }

  function onFile(f: File | undefined) {
    if (!f) return;
    if (!(AVATAR_TYPES as readonly string[]).includes(f.type)) { setMsg({ error: "Only JPG, PNG or WebP images are accepted." }); return; }
    if (f.size > AVATAR_MAX_BYTES) { setMsg({ error: `That image is ${(f.size / 1048576).toFixed(1)} MB; the limit is 2 MB.` }); return; }
    const preview = URL.createObjectURL(f);
    const fd = new FormData();
    fd.set("photo", f);
    apply(preview, () => uploadAvatarAction(fd));
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="card">
      <h2 className="h2">Profile photo &amp; avatar</h2>
      <p className="muted mb-4">Shown in the top-right corner of every page. Upload a photo or pick an avatar; changes save immediately.</p>
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex flex-col items-center gap-2">
          <Avatar url={url} name={name} size={96} />
          <span className="text-xs text-slate-500">{pending ? "Saving…" : "Preview"}</span>
        </div>
        <div className="min-w-0 flex-1 space-y-4">
          <div>
            <div className="label">Upload a photo</div>
            <div className="flex flex-wrap items-center gap-2">
              <input ref={fileRef} id="avatar-file" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
              <label htmlFor="avatar-file" className="btn-secondary cursor-pointer">Choose image…</label>
              {url && <button type="button" className="btn-ghost text-rose-600" disabled={pending} onClick={() => apply(null, removeAvatarAction)}>Remove photo</button>}
              <span className="text-xs text-slate-500">JPG, PNG or WebP, up to 2 MB.</span>
            </div>
          </div>
          {(["Male", "Female"] as const).map((g) => (
            <div key={g}>
              <div className="label">{g} avatars</div>
              <div className="flex flex-wrap gap-3">
                {PRESET_AVATARS.filter((p) => p.group === g).map((p) => {
                  const on = url === p.url;
                  return (
                    <button
                      key={p.url} type="button" disabled={pending} aria-pressed={on} aria-label={`Use ${p.label}`}
                      onClick={() => apply(p.url, () => choosePresetAvatarAction(p.url))}
                      className={`rounded-full p-0.5 transition hover:scale-105 ${on ? "ring-2 ring-indigo-600 ring-offset-2" : "ring-1 ring-slate-200 hover:ring-indigo-300"}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt="" width={56} height={56} className="h-14 w-14 rounded-full" />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      {msg?.error && <p className="mt-3 text-sm text-rose-600" role="alert">{msg.error}</p>}
      {msg?.ok && <p className="mt-3 text-sm text-emerald-700">{msg.ok}</p>}
    </div>
  );
}

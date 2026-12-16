"use server";
import { revalidatePath } from "next/cache";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { db, DATA_DIR } from "@/lib/db";
import { requireCtx, type Ctx } from "@/lib/auth";
import { fieldLengthError } from "@/lib/text-input";
import { audit } from "@/lib/audit";
import { normalizeCountry } from "@/lib/countries";
import { AVATAR_MAX_BYTES, GENDERS, UPLOAD_FILE_RE, UPLOAD_PREFIX, isPresetAvatar } from "@/lib/avatars";
import type { ActionResult } from "@/lib/types";
import { todayIn } from "@/lib/dates";

export type AvatarResult = { ok?: string; error?: string; url?: string | null } | null;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const avatarDir = () => path.join(DATA_DIR, "uploads", "avatars");

function scope(ctx: Ctx) {
  return ctx.isSuper ? "platform" as const : "company" as const;
}
function auditOwn(ctx: Ctx, action: string, details: string | Record<string, unknown>) {
  // a Super Admin edits their own (platform) profile: log it on the platform side
  audit(ctx, scope(ctx), action, details, ctx.isSuper ? { tenantId: null } : {});
}

/** Removes the user's previously uploaded file (never presets). */
function removeOldUpload(url: string | null) {
  if (!url?.startsWith(UPLOAD_PREFIX)) return;
  const file = url.slice(UPLOAD_PREFIX.length);
  if (!UPLOAD_FILE_RE.test(file)) return;
  try { fs.rmSync(path.join(avatarDir(), file), { force: true }); } catch { /* already gone */ }
}

function setAvatar(ctx: Ctx, url: string | null) {
  const prev = (db().prepare("SELECT avatar_url FROM users WHERE id = ?").get(ctx.user.id) as { avatar_url: string | null }).avatar_url;
  db().prepare("UPDATE users SET avatar_url = ? WHERE id = ?").run(url, ctx.user.id);
  if (prev !== url) removeOldUpload(prev);
  revalidatePath("/w", "layout");
}

export async function choosePresetAvatarAction(url: string): Promise<AvatarResult> {
  const ctx = await requireCtx();
  if (!isPresetAvatar(url)) return { error: "Unknown avatar." };
  setAvatar(ctx, url);
  auditOwn(ctx, "user.avatar.update", { avatar: url });
  return { ok: "Avatar updated.", url };
}

export async function removeAvatarAction(): Promise<AvatarResult> {
  const ctx = await requireCtx();
  setAvatar(ctx, null);
  auditOwn(ctx, "user.avatar.remove", "Back to initials");
  return { ok: "Photo removed. Your initials are shown instead.", url: null };
}

/** Accepts JPG / PNG / WebP up to 2 MB; the type is checked from the file's own bytes, not its name. */
export async function uploadAvatarAction(fd: FormData): Promise<AvatarResult> {
  const ctx = await requireCtx();
  const file = fd.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image file." };
  if (file.size > AVATAR_MAX_BYTES) return { error: "That image is larger than 2 MB." };
  const buf = Buffer.from(await file.arrayBuffer());
  const ext =
    buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff ? "jpg"
    : buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? "png"
    : buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP" ? "webp"
    : null;
  if (!ext) return { error: "Only JPG, PNG or WebP images are accepted." };
  fs.mkdirSync(avatarDir(), { recursive: true });
  const name = `u${ctx.user.id}-${crypto.randomBytes(8).toString("hex")}.${ext}`;
  fs.writeFileSync(path.join(avatarDir(), name), buf);
  const url = UPLOAD_PREFIX + name;
  setAvatar(ctx, url);
  auditOwn(ctx, "user.avatar.upload", { bytes: buf.length, type: ext });
  return { ok: "Photo uploaded.", url };
}

function isoDate(v: string, label: string, opts: { past?: boolean } = {}): string | null {
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(v + "T00:00:00Z"))) throw new Error(`${label}: use a valid date.`);
  const y = Number(v.slice(0, 4));
  if (y < 1900 || y > 2100) throw new Error(`${label}: year must be between 1900 and 2100.`);
  if (opts.past && v > todayIn()) throw new Error(`${label} cannot be in the future.`);
  return v;
}

/** The signed-in user's own personal & employment details. Reporting manager stays admin-managed. */
export async function updateOwnProfileAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireCtx();
  const u = ctx.user;
  try {
    const designation = str(fd, "designation").slice(0, 100) || null;
    const joining = isoDate(str(fd, "joining_date"), "Joining date");
    const dob = isoDate(str(fd, "date_of_birth"), "Date of birth", { past: true });
    const genderRaw = str(fd, "gender");
    const gender = genderRaw ? (GENDERS as readonly string[]).find((g) => g === genderRaw) ?? null : null;
    if (genderRaw && !gender) throw new Error("Pick a gender option from the list.");
    const country = normalizeCountry(str(fd, "country"));
    if (str(fd, "country") && !country) throw new Error("Pick a country from the list.");
    db().prepare("UPDATE users SET designation = ?, joining_date = ?, date_of_birth = ?, gender = ?, country = ? WHERE id = ?")
      .run(designation, joining, dob, gender, country, u.id);
    const changed = ([["designation", u.designation, designation], ["joining_date", u.joining_date, joining], ["date_of_birth", u.date_of_birth, dob], ["gender", u.gender, gender], ["country", u.country, country]] as const)
      .filter(([, a, b]) => (a ?? null) !== (b ?? null))
      // date of birth is personal: log that it changed, not the value
      .map(([k, a, b]) => (k === "date_of_birth" ? [k, "updated"] : [k, `${a ?? "—"} → ${b ?? "—"}`]));
    if (changed.length) auditOwn(ctx, "user.profile.update", { changes: Object.fromEntries(changed) });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/w", "layout");
  return { ok: "Profile saved." };
}

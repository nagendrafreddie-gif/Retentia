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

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

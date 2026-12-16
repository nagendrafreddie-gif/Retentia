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

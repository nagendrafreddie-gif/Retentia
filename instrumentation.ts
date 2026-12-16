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

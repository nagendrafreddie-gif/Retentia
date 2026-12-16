import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const ctx = await requireCtx();
  if (ctx.isSuper && !ctx.impersonating) redirect("/platform");
  redirect("/w");
}

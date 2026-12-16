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

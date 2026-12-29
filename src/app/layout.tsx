import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareerPulse AI — Resume Scanner, ATS Optimizer & Career Coach",
  description:
    "AI-powered resume scanner, ATS compatibility analyzer, resume builder, personalized 30/60/90-day career roadmap, and interview preparation platform.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}

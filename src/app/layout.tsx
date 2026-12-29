import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareerPulse AI — Resume Scanner, ATS Optimizer & Career Coach",
  description:
    "AI-powered resume scanner, ATS compatibility analyzer, resume builder, personalized 30/60/90-day career roadmap, and interview preparation platform.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("cp_theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark");}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}

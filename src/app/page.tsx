import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  FileEdit,
  MessageSquareCode,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Wand2,
} from "lucide-react";

const FEATURES = [
  {
    icon: ScanSearch,
    title: "Deep ATS Resume Scanner",
    desc: "Parses PDF, DOCX, and DOC files to audit formatting, weak verbs, missing metrics, and 100-point ATS compatibility.",
  },
  {
    icon: BarChart3,
    title: "Job Description Matching",
    desc: "Compares your resume side-by-side against target roles and job postings to surface missing skills and keywords.",
  },
  {
    icon: Wand2,
    title: "Ethical AI Improvement Studio",
    desc: "Rewrites passive bullets into crisp, ATS-ready achievements without ever fabricating metrics or experience.",
  },
  {
    icon: FileEdit,
    title: "ATS-Safe Resume Builder",
    desc: "Live editor with section reordering, typography controls, and one-click PDF & DOCX exports.",
  },
  {
    icon: Compass,
    title: "30/60/90-Day Career Roadmap",
    desc: "Generates a 6-phase learning, project, portfolio, and job-application plan with persistent task tracking.",
  },
  {
    icon: MessageSquareCode,
    title: "AI Interview Preparation",
    desc: "Role-specific technical, project, HR, scenario, and coding questions with instant rubric feedback.",
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    name: "Aarav S. (Sample Profile)",
    role: "Final-Year CS Student → Backend Engineer",
    quote:
      "Seeing my exact missing keywords and following the 60-day project roadmap helped me turn a generic 52 ATS score into an 84.",
  },
  {
    name: "Priya M. (Sample Profile)",
    role: "Data Analyst → Senior BI Analyst",
    quote:
      "The Improvement Studio rewrote my passive project bullets cleanly without inventing fake numbers. Exporting to DOCX took one click.",
  },
  {
    name: "Daniel K. (Sample Profile)",
    role: "Frontend Developer → Full-Stack Engineer",
    quote:
      "Having my resume gaps, learning roadmap, and mock interview practice in one workspace saved weeks of scattered prep.",
  },
];

const FAQS = [
  {
    q: "Is the ATS score an official employer score?",
    a: "No. It is an evidence-based estimated compatibility score calculated from deterministic formatting checks, keyword coverage, and resume quality heuristics. Different employers configure their ATS differently.",
  },
  {
    q: "Does the AI invent fake metrics or experience on my resume?",
    a: "Never. CareerPulse AI is strictly grounded in your uploaded resume content. It improves clarity, action verbs, and structure without fabricating numbers, companies, or skills.",
  },
  {
    q: "What file formats can I upload and export?",
    a: "You can upload PDF, DOCX, and DOC resumes for scanning, and export your edited resume as clean, ATS-parseable PDF or DOCX files.",
  },
  {
    q: "How is my resume data protected?",
    a: "Your resumes and scan history are scoped to your authenticated account, never exposed in frontend API keys, and you can delete any resume permanently at any time.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0A0F1E] text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0A0F1E]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 shadow-sm shadow-blue-500/30">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-semibold tracking-tight">
              CareerPulse <span className="text-blue-400">AI</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-slate-300 md:flex">
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#how-it-works" className="hover:text-white transition">How It Works</a>
            <a href="#pricing" className="hover:text-white transition">Pricing</a>
            <a href="#faq" className="hover:text-white transition">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition"
            >
              Dashboard
            </Link>
            <Link
              href="/scanner"
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/30 hover:bg-blue-500 transition"
            >
              Scan Resume Free
            </Link>
            <ThemeToggle className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800" />
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80 py-20 sm:py-28">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.22),transparent_50%)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-medium text-blue-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              ATS Scanner • AI Resume Studio • Career Roadmap • Mock Interviews
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.1]">
              Your Resume Gets One Chance.{" "}
              <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                Make It Count.
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Stop guessing why applications get rejected. Upload your PDF or DOCX resume, compare it against your target job description, fix ATS mistakes factually, and follow a personalized 30/60/90-day roadmap to land offers.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/scanner"
                className="inline-flex items-center gap-2.5 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500"
              >
                <UploadCloud className="h-4 w-4" />
                Scan Your Resume Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-6 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
              >
                Open Career Dashboard
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-400">
              Supports PDF, DOCX & DOC • Evidence-based 100-point ATS breakdown • Instant PDF & DOCX export
            </p>
          </div>

          {/* Hero Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Sample Analysis Preview
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white">Full-Stack Software Engineer</p>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400">
                  ATS: 82 / 100
                </span>
              </div>
              <div className="mt-5 space-y-3.5">
                {[
                  { label: "Keywords & Skills", score: "21 / 25", pct: "84%", color: "bg-blue-500" },
                  { label: "Experience & Impact", score: "16 / 20", pct: "80%", color: "bg-emerald-500" },
                  { label: "Resume Formatting", score: "18 / 20", pct: "90%", color: "bg-cyan-400" },
                  { label: "Job Relevance", score: "15 / 20", pct: "75%", color: "bg-indigo-400" },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="text-slate-300">{row.label}</span>
                      <span className="font-semibold text-white">{row.score}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800">
                      <div className={`h-2 rounded-full ${row.color}`} style={{ width: row.pct }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs text-slate-300">
                <span className="font-semibold text-blue-400">Next Action:</span> Add missing keywords{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">Docker</code>,{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">CI/CD</code> &amp; build 1 deployed API project in Phase 3.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Overview */}
      <section id="features" className="bg-white py-20 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need to go from resume to offer
            </h2>
            <p className="mt-3 text-slate-600">
              Built like a commercial career platform combining ATS diagnostics, ethical AI rewriting, a live builder, and structured coaching.
            </p>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 transition hover:border-blue-300 hover:bg-white hover:shadow-md"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-slate-200 bg-slate-50 py-20 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">
            How CareerPulse AI Works
          </h2>
          <div className="mt-12 grid gap-6 md:grid-cols-4">
            {[
              { step: "01", title: "Upload & Target", desc: "Upload your PDF/DOCX resume and paste your target role or job description." },
              { step: "02", title: "Diagnose Gaps", desc: "Get your 100-point ATS breakdown, missing keywords, and quality audit." },
              { step: "03", title: "Rewrite & Export", desc: "Accept factual bullet improvements and export an ATS-safe PDF or DOCX." },
              { step: "04", title: "Execute & Practice", desc: "Follow your 6-phase 30/60/90-day roadmap and practice mock interviews." },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <span className="text-xs font-bold tracking-widest text-blue-600">STEP {item.step}</span>
                <h3 className="mt-2 text-base font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sample Testimonials */}
      <section className="bg-white py-20 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="text-center">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              Sample User Stories (Illustrative Examples)
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight">Built for students, freshers &amp; pros</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <div key={t.name} className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <p className="text-sm leading-relaxed text-slate-700">&ldquo;{t.quote}&rdquo;</p>
                <div className="mt-5 border-t border-slate-200 pt-4">
                  <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="bg-[#0A0F1E] py-20 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Simple, transparent plans</h2>
            <p className="mt-3 text-slate-400">Start free with full local &amp; AI-powered resume diagnostics.</p>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8">
              <h3 className="text-lg font-semibold">Starter</h3>
              <p className="mt-1 text-sm text-slate-400">For students and job seekers getting started</p>
              <p className="mt-6 text-4xl font-bold">$0 <span className="text-sm font-normal text-slate-400">/ month</span></p>
              <ul className="mt-6 space-y-3 text-sm text-slate-300">
                {["PDF, DOCX & DOC resume scanning", "100-point ATS breakdown & gap report", "Resume Builder with PDF & DOCX export", "30/60/90-day Career Roadmap"].map((i) => (
                  <li key={i} className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-blue-400" /> {i}
                  </li>
                ))}
              </ul>
              <Link
                href="/scanner"
                className="mt-8 block w-full rounded-xl border border-slate-700 py-3 text-center text-sm font-semibold hover:bg-slate-800 transition"
              >
                Start Free
              </Link>
            </div>
            <div className="rounded-2xl border border-blue-500/60 bg-gradient-to-b from-blue-950/50 to-slate-900 p-8 shadow-xl shadow-blue-950/40">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Career Coach Pro</h3>
                <span className="rounded-full bg-blue-600 px-3 py-0.5 text-xs font-semibold">Popular</span>
              </div>
              <p className="mt-1 text-sm text-slate-300">For active job switches and interview sprints</p>
              <p className="mt-6 text-4xl font-bold">$19 <span className="text-sm font-normal text-slate-400">/ month</span></p>
              <ul className="mt-6 space-y-3 text-sm text-slate-200">
                {["Everything in Starter", "Unlimited JD matching & AI bullet rewrites", "Unlimited mock interview evaluations", "Priority Groq LLM deep analysis"].map((i) => (
                  <li key={i} className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" /> {i}
                  </li>
                ))}
              </ul>
              <Link
                href="/scanner"
                className="mt-8 block w-full rounded-xl bg-blue-600 py-3 text-center text-sm font-semibold text-white hover:bg-blue-500 transition"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-white py-20 text-slate-900">
        <div className="mx-auto max-w-4xl px-4 sm:px-8">
          <h2 className="text-center text-3xl font-bold tracking-tight">Frequently Asked Questions</h2>
          <div className="mt-10 space-y-4">
            {FAQS.map((item) => (
              <div key={item.q} className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <h3 className="text-base font-semibold text-slate-900">{item.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-[#0A0F1E] py-10 text-center text-xs text-slate-400">
        <p>© {new Date().getFullYear()} CareerPulse AI — Resume Scanner, ATS Optimizer &amp; Career Coach.</p>
      </footer>
    </div>
  );
}

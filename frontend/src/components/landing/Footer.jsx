import Link from "next/link";
import { Sparkles } from "lucide-react";

export default function Footer() {
  return (
    <footer className="relative border-t border-white/[0.08] bg-[#05080e] text-slate-400">
      {/* Top subtle highlight divider */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-indigo-500/40 to-transparent" />

      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-2">
        <div>
          <Link href="/" className="flex items-center gap-2.5 text-lg font-bold text-white">
            <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 text-white shadow-md shadow-indigo-600/30">
              <Sparkles className="size-4" />
            </div>
            <span>
              Meet<span className="bg-gradient-to-r from-indigo-400 to-cyan-300 bg-clip-text text-transparent">Mind</span>
            </span>
          </Link>
          <p className="mt-4 max-w-xs text-xs sm:text-sm leading-relaxed text-slate-400">
            Upload a recording, review the recap, and share the follow-up.
          </p>

        </div>

        <nav aria-label="Footer" className="flex flex-wrap gap-4 text-sm">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <a href="#faq">FAQ</a>
          <Link href="/login">Sign in</Link>
        </nav>
      </div>

      <div className="border-t border-white/[0.04] py-6 text-center text-xs text-slate-400">
        © 2026 MeetMind All rights reserved.
      </div>
    </footer>
  );
}


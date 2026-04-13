import Link from 'next/link';
import { TrendingUp } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4">

          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600">
                <TrendingUp className="h-3.5 w-3.5 text-white" />
              </div>
              <span className="font-bold tracking-tight text-slate-900">MatchFund</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Intelligent matching for founders and investors. Close your round faster.
            </p>
          </div>

          {/* Product */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Product
            </h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <a href="#features" className="text-sm text-slate-500 transition-colors hover:text-slate-900">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="text-sm text-slate-500 transition-colors hover:text-slate-900">
                  How it works
                </a>
              </li>
              <li>
                <Link href="/register" className="text-sm text-slate-500 transition-colors hover:text-slate-900">
                  Sign up
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-sm text-slate-500 transition-colors hover:text-slate-900">
                  Sign in
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5">
              {['About', 'Blog', 'Careers', 'Contact'].map((item) => (
                <li key={item}>
                  <span className="cursor-default text-sm text-slate-400">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Legal
            </h3>
            <ul className="mt-4 space-y-2.5">
              {['Privacy Policy', 'Terms of Service', 'Cookie Policy'].map((item) => (
                <li key={item}>
                  <span className="cursor-default text-sm text-slate-400">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-100 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-xs text-slate-400">
            © 2026 MatchFund, Inc. All rights reserved.
          </p>
          <p className="text-xs text-slate-400">
            Built for founders and investors who move fast.
          </p>
        </div>
      </div>
    </footer>
  );
}

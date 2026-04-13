import Link from 'next/link';
import {
  ArrowRight,
  Zap,
  MessageSquare,
  Briefcase,
  Users,
  Bell,
  BarChart3,
  CheckCircle2,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';

// ── Section: Hero ─────────────────────────────────────────────────────────────

function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-white">
      {/* Subtle grid background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(#6366f1 1px, transparent 1px), linear-gradient(to right, #6366f1 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-20 sm:px-6 sm:pb-32 sm:pt-28 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">

          {/* Eyebrow */}
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-4 py-1.5 text-xs font-semibold text-indigo-700">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
            AI-powered fundraising matching
          </span>

          {/* Headline */}
          <h1 className="mt-6 text-5xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-6xl">
            Find investors who{' '}
            <span className="text-indigo-600">actually fit</span>{' '}
            your startup
          </h1>

          {/* Subheadline */}
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-600">
            MatchFund scores compatibility between founders and investors based on sector,
            stage, thesis, and check size — then gives you a direct line to start the
            conversation and close the deal.
          </p>

          {/* CTAs */}
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-indigo-700 hover:shadow-indigo-300"
            >
              Get started free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-7 py-3.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              Sign in to your account
            </Link>
          </div>

          {/* Social proof stats */}
          <div className="mt-14 flex flex-col items-center justify-center gap-6 sm:flex-row sm:gap-12">
            {[
              { value: '500+', label: 'Founders active' },
              { value: '200+', label: 'Investors onboard' },
              { value: '$50M+', label: 'In deals tracked' },
            ].map(({ value, label }) => (
              <div key={label} className="flex flex-col items-center">
                <span className="text-3xl font-extrabold text-slate-900">{value}</span>
                <span className="mt-0.5 text-sm text-slate-500">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ── Section: Features ─────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: Zap,
    title: 'Smart AI matching',
    description:
      'Our algorithm scores compatibility across 6 dimensions — sector, stage, geography, check size, investment thesis, and deal structure.',
  },
  {
    icon: MessageSquare,
    title: 'Direct messaging',
    description:
      'Skip cold email. Start a conversation directly with interested investors or founders from your match list.',
  },
  {
    icon: Briefcase,
    title: 'Deal rooms',
    description:
      'Once both sides are interested, open a structured deal room with milestones, notes, and a shared timeline.',
  },
  {
    icon: Users,
    title: 'Dual-sided profiles',
    description:
      'Founders share their startup details. Investors share their thesis and check size. Everyone gets matched on what matters.',
  },
  {
    icon: Bell,
    title: 'Real-time notifications',
    description:
      'Get notified instantly when you have a new match, a message, or movement in your deal rooms.',
  },
  {
    icon: BarChart3,
    title: 'Match scoring',
    description:
      'Every match comes with a transparent breakdown so you understand exactly why a connection was surfaced.',
  },
];

function FeaturesSection() {
  return (
    <section id="features" className="bg-slate-50 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Everything you need to raise faster
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            From first match to signed term sheet — MatchFund supports every step of the
            fundraising journey.
          </p>
        </div>

        {/* Grid */}
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 group-hover:bg-indigo-100 transition-colors">
                <Icon className="h-5 w-5 text-indigo-600" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Section: How it works ─────────────────────────────────────────────────────

const STEPS = [
  {
    step: '01',
    title: 'Create your profile',
    description:
      'Founders complete their startup profile — sector, stage, funding ask, and traction. Investors share their thesis, preferred check sizes, and geography.',
  },
  {
    step: '02',
    title: 'Get matched instantly',
    description:
      'Our engine runs a multi-factor compatibility score and surfaces your best matches — ranked, explained, and ready to connect with.',
  },
  {
    step: '03',
    title: 'Connect and close',
    description:
      'Start a direct conversation from your match list. When both sides are aligned, open a deal room to structure the transaction and track progress.',
  },
];

function HowItWorksSection() {
  return (
    <section id="how-it-works" className="bg-white py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            From signup to term sheet in three steps
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            No cold outreach. No endless email threads. Just structured, high-signal
            connections.
          </p>
        </div>

        {/* Steps */}
        <div className="relative mt-16">
          {/* Connector line (desktop) */}
          <div
            className="absolute left-1/2 top-8 hidden h-0.5 w-2/3 -translate-x-1/2 bg-slate-200 lg:block"
            aria-hidden="true"
          />

          <div className="grid gap-10 lg:grid-cols-3">
            {STEPS.map(({ step, title, description }) => (
              <div key={step} className="relative flex flex-col items-center text-center">
                {/* Number badge */}
                <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-2 border-indigo-100 bg-white shadow-sm">
                  <span className="text-xl font-extrabold text-indigo-600">{step}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Benefit list */}
        <div className="mt-16 rounded-2xl border border-indigo-100 bg-indigo-50 px-8 py-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              'No cold outreach required',
              'Transparent match scoring',
              'Secure, private conversations',
              'Free to get started',
            ].map((benefit) => (
              <div key={benefit} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
                <span className="text-sm font-medium text-slate-800">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ── Section: Social proof / Testimonials placeholder ─────────────────────────

function SocialProofSection() {
  const roles = [
    {
      quote:
        '"We found our lead investor within two weeks. The match score was 87 — and the investor had backed three other companies exactly like ours. That signal was invaluable."',
      name: 'Sara K.',
      role: 'Founder, Series A SaaS startup',
      initials: 'SK',
    },
    {
      quote:
        '"As an investor, my inbox was chaotic. MatchFund filters out noise and surfaces founders who fit our thesis precisely. The deal room feature alone saved us weeks of back-and-forth."',
      name: 'James T.',
      role: 'Principal, Venture Partners',
      initials: 'JT',
    },
    {
      quote:
        '"The profile system forced us to articulate our raise clearly. That clarity alone improved every conversation — not just the ones we had through MatchFund."',
      name: 'Amir R.',
      role: 'Co-founder, Climate Tech startup',
      initials: 'AR',
    },
  ];

  return (
    <section className="bg-slate-900 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-center text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Trusted by founders and investors
        </h2>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map(({ quote, name, role, initials }) => (
            <div
              key={name}
              className="rounded-2xl border border-slate-700 bg-slate-800 p-6"
            >
              <p className="text-sm leading-relaxed text-slate-300">{quote}</p>
              <div className="mt-5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  {initials}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{name}</p>
                  <p className="text-xs text-slate-400">{role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Section: Final CTA ────────────────────────────────────────────────────────

function CtaSection() {
  return (
    <section className="bg-white py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-indigo-600 px-8 py-16 text-center sm:px-16">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Ready to find your perfect match?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-indigo-200">
            Join hundreds of founders and investors already using MatchFund. Setup takes
            less than five minutes.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-semibold text-indigo-700 shadow-lg transition-all hover:bg-indigo-50"
            >
              Create a free account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-400 px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:border-indigo-300 hover:bg-indigo-500"
            >
              I already have an account
            </Link>
          </div>

          {/* Trust signals */}
          <p className="mt-8 text-xs text-indigo-300">
            No credit card required · Free to get started · Cancel anytime
          </p>
        </div>
      </div>
    </section>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />
        <SocialProofSection />
        <CtaSection />
      </main>
      <Footer />
    </div>
  );
}

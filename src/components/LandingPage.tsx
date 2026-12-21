import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  Check,
  ChevronDown,
  MessageCircle,
  QrCode,
  ReceiptIndianRupee,
  Smartphone,
  Users,
} from 'lucide-react';
import { FAQ_ITEMS, GENERATED_ASSETS, TESTIMONIALS } from '../lib/constants';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'signup', selectedPlan?: 'basic' | 'pro') => void;
  onOpenSetup: () => void;
  dataSourceMode: 'supabase' | 'preview';
}

const FEATURES = [
  {
    icon: Users,
    index: '01',
    title: 'Student Management',
    description:
      'Store photos, phone numbers, batches, assigned teachers, and fee cycle dates in one searchable roster with live Active, Due Today, and Overdue statuses.',
    span: 'lg:col-span-2',
  },
  {
    icon: MessageCircle,
    index: '02',
    title: '1-Click WhatsApp Fee Reminders',
    description:
      'Send polite pre-filled reminders directly through free WhatsApp links with student name, plan, due date, and amount—zero API charges.',
    span: 'lg:col-span-1',
  },
  {
    icon: QrCode,
    index: '03',
    title: 'Reception Check-in Desk',
    description:
      'Turn any tablet or phone into a full-screen kiosk. Active students get a green welcome and auto-attendance; overdue students see a respectful desk alert.',
    span: 'lg:col-span-1',
  },
  {
    icon: BarChart3,
    index: '04',
    title: 'Income & Mode Reports',
    description:
      'Track month-wise revenue growth and exact UPI, Cash, and Card collection splits with clean charts ready for monthly reconciliation.',
    span: 'lg:col-span-2',
  },
  {
    icon: Smartphone,
    index: '05',
    title: 'Student Pass App',
    description:
      'Passwordless login using institute code and phone number. Shows remaining fee days ring, attendance calendar, schedule, receipts, and teacher call button.',
    span: 'lg:col-span-1',
  },
  {
    icon: CalendarClock,
    index: '06',
    title: 'Batch Schedules',
    description:
      'Start immediately with editable weekly plans for 10th Board Foundation, JEE/NEET Prep, and Spoken English, or create custom batches.',
    span: 'lg:col-span-1',
  },
  {
    icon: ReceiptIndianRupee,
    index: '07',
    title: 'Digital Fee Receipts',
    description:
      'Mark a fee paid, automatically extend the student expiry date, and generate a crisp receipt number ready to print or share on WhatsApp.',
    span: 'lg:col-span-1',
  },
];

export function LandingPage({ onOpenAuth, onOpenSetup, dataSourceMode }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [kioskImgFailed, setKioskImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a href="#top" className="shrink-0">
            <BrandMark />
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a href="#features" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#pricing" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <a href="#testimonials" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Reviews
            </a>
            <a href="#faq" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton />
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup', 'basic')}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              Start Free Trial
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 lg:pb-24 lg:pt-16">
          <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold text-blue-700">
                Built for Indian coaching &amp; tuition institutes
              </p>
              <h1 className="mt-3 text-balance text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
                Run Your Coaching Institute on Autopilot
              </h1>
              <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-slate-600">
                Replace paper fee registers and manual follow-ups with automated WhatsApp fee
                reminders, instant digital receipts, a reception check-in kiosk, and a
                passwordless Student Pass app—all in one clean workspace.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup', 'basic')}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
                >
                  Start 14-Day Free Trial
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  Login
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>No credit card needed</span>
                <span aria-hidden="true">·</span>
                <span>Zero WhatsApp API cost</span>
                <span aria-hidden="true">·</span>
                <span>Multi-tenant isolated data</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                {!heroImgFailed ? (
                  <img
                    src={GENERATED_ASSETS.heroClassroom}
                    alt="Modern Indian coaching institute classroom with students studying"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 to-blue-900 p-8 text-center text-white">
                    <div>
                      <p className="font-display text-2xl font-bold">ClassDesk</p>
                      <p className="mt-1 text-sm text-blue-100">Modern Coaching Operations</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-width Quantitative Strip below Hero Split */}
          <div className="mt-12 grid grid-cols-2 gap-4 border-t border-slate-200 pt-8 md:grid-cols-4 md:gap-8">
            <div>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">1-Click</p>
              <p className="mt-1 text-sm text-slate-600">WhatsApp reminders &amp; receipts</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">3 Roles</p>
              <p className="mt-1 text-sm text-slate-600">Owner, Student &amp; Super Admin</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">14 Days</p>
              <p className="mt-1 text-sm text-slate-600">Free full-feature trial</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">₹499/mo</p>
              <p className="mt-1 text-sm text-slate-600">Flat transparent institute pricing</p>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="border-t border-slate-200 bg-white py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-blue-700">Everything you need</p>
              <h2 className="mt-2 text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Built around how coaching desks actually run
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                From the first admission photo to overdue fee follow-ups and parent-ready digital
                receipts, every workflow takes seconds.
              </p>
            </div>

            <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <article
                    key={feat.title}
                    className={`flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 transition-colors hover:border-slate-300 ${feat.span}`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-700">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <span className="font-mono text-xs font-semibold text-slate-400">
                          {feat.index}
                        </span>
                      </div>
                      <h3 className="mt-5 text-lg font-bold text-slate-900">{feat.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {feat.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Reception Kiosk Spotlight */}
            <div className="mt-14 grid items-stretch gap-8 overflow-hidden rounded-xl border border-slate-200 bg-slate-900 text-white lg:grid-cols-12">
              <div className="flex flex-col justify-center p-8 lg:col-span-6 lg:p-10">
                <p className="text-xs font-semibold text-blue-300">Reception Check-in Kiosk</p>
                <h3 className="mt-2 text-balance text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Instant green welcome or overdue alert at the door
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  Place any spare Android tablet or phone at your front desk. Students tap in
                  their 10-digit number on arrival. Active fee cycles log attendance automatically
                  with a green welcome screen showing days left; expired fees trigger a clear red
                  desk alert so collections never slip.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup', 'basic')}
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100"
                  >
                    Try Kiosk Mode
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="min-h-[260px] lg:col-span-6">
                {!kioskImgFailed ? (
                  <img
                    src={GENERATED_ASSETS.kioskTablet}
                    alt="Tablet kiosk mounted on modern coaching institute reception desk"
                    referrerPolicy="no-referrer"
                    onError={() => setKioskImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-slate-800 p-8 text-sm text-slate-300">
                    Reception Check-in Tablet
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="border-t border-slate-200 bg-[#F8FAFC] py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold text-blue-700">Simple monthly pricing</p>
              <h2 className="mt-2 text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Pay less than one student’s monthly tuition
              </h2>
              <p className="mt-3 text-[15px] text-slate-600">
                Every new institute starts with a 14-day free trial. Upgrade or switch plans anytime.
              </p>
            </div>

            <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
              {/* Basic Plan */}
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-8">
                <div>
                  <p className="text-sm font-semibold text-slate-600">For growing tuition centres</p>
                  <h3 className="mt-1 text-2xl font-bold text-slate-900">Basic Plan</h3>
                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-mono text-4xl font-extrabold text-slate-900 tabular-nums">
                      ₹499
                    </span>
                    <span className="text-sm text-slate-500">/month</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">Up to 200 active students</p>

                  <ul className="mt-6 space-y-3 border-t border-slate-100 pt-6 text-sm text-slate-700">
                    {[
                      'Up to 200 students',
                      '1-Click WhatsApp fee reminders',
                      'Digital fee receipts (Print & WhatsApp)',
                      'Reception Check-in Desk kiosk',
                      'Passwordless Student Pass app',
                      'Editable batch & study schedules',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenAuth('signup', 'basic')}
                  className="mt-8 w-full rounded-lg border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50"
                >
                  Start 14-Day Basic Trial
                </button>
              </div>

              {/* Pro Plan */}
              <div className="flex flex-col justify-between rounded-xl border border-blue-700 bg-slate-900 p-8 text-white">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-blue-300">For scaling academies</p>
                    <span className="text-xs font-semibold text-amber-300">Recommended</span>
                  </div>
                  <h3 className="mt-1 text-2xl font-bold text-white">Pro Plan</h3>
                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-mono text-4xl font-extrabold text-white tabular-nums">
                      ₹999
                    </span>
                    <span className="text-sm text-slate-400">/month</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">Unlimited students &amp; multiple teachers</p>

                  <ul className="mt-6 space-y-3 border-t border-slate-800 pt-6 text-sm text-slate-200">
                    {[
                      'Unlimited students',
                      'Multiple teachers & assignments',
                      'Advanced income & mode reports',
                      '1-Click Demo Mode for live pitches',
                      'Everything in Basic Plan',
                      'Priority WhatsApp & phone support',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenAuth('signup', 'pro')}
                  className="mt-8 w-full rounded-lg bg-blue-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
                >
                  Start 14-Day Pro Trial
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section id="testimonials" className="border-t border-slate-200 bg-white py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-blue-700">Customer stories</p>
              <h2 className="mt-2 text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Trusted by coaching owners across India
              </h2>
            </div>

            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              {TESTIMONIALS.map((t) => (
                <figure
                  key={t.name}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-6"
                >
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">{t.metric}</p>
                    <blockquote className="mt-3 text-sm leading-relaxed text-slate-700">
                      “{t.quote}”
                    </blockquote>
                  </div>
                  <figcaption className="mt-6 flex items-center gap-3 border-t border-slate-200 pt-4">
                    <img
                      src={t.avatar}
                      alt={t.name}
                      referrerPolicy="no-referrer"
                      className="h-11 w-11 rounded-full object-cover object-top border border-slate-200"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{t.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {t.role} · {t.institute}
                      </p>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section id="faq" className="border-t border-slate-200 bg-[#F8FAFC] py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-xs font-semibold text-blue-700">Frequently asked questions</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                Clear answers before you start
              </h2>
            </div>

            <div className="mt-10 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-slate-900 hover:bg-slate-50"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm leading-relaxed text-slate-600">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-4">
            <BrandMark size="sm" />
            <span className="text-xs text-slate-500">
              Multi-tenant Coaching &amp; Tuition Management
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600">
            <button type="button" onClick={() => onOpenAuth('login')} className="hover:text-slate-900">
              Owner / Student Login
            </button>
            <button type="button" onClick={onOpenSetup} className="hover:text-slate-900">
              {dataSourceMode === 'supabase' ? 'Database Connected' : 'Connect Supabase'}
            </button>
            <span className="text-slate-400">© {new Date().getFullYear()} ClassDesk</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

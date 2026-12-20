import { ArrowRight, Lock, UserCheck, Vote } from 'lucide-react';

interface LandingViewProps {
  cloudEnabled: boolean;
  authBusy: boolean;
  authError: string | null;
  onSignIn: () => void;
  onStartDemo: () => void;
}

export function LandingView({ cloudEnabled, authBusy, authError, onSignIn, onStartDemo }: LandingViewProps) {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#f5f6f8]">
      {/* Hero section */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h1 className="text-[clamp(2.1rem,3.8vw,3.35rem)] leading-[1.08] font-bold tracking-tight text-[#111827]">
              Run honest team retrospectives that turn into owned work
            </h1>
            <p className="text-base sm:text-lg text-[#4b5563] leading-relaxed max-w-[54ch]">
              Gather sprint feedback across Went Well, Needs Improvement, and Action Items in real time. Let teammates post anonymously, prioritize with dot-votes, and leave with clear owners.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onSignIn}
                disabled={!cloudEnabled || authBusy}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1d4ed8] rounded-lg hover:bg-[#1e40af] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <span>{authBusy ? 'Connecting Google...' : 'Continue with Google'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onStartDemo}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#111827] bg-white border border-[#cdd4de] rounded-lg hover:bg-[#f0f2f5] transition-colors whitespace-nowrap cursor-pointer"
              >
                Try interactive preview
              </button>
            </div>

            {!cloudEnabled && (
              <p className="text-sm text-[#4b5563]">Cloud sign-in is not configured. You can still try the preview.</p>
            )}

            {authError ? (
              <p role="alert" className="text-sm text-[#b91c1c] bg-white border border-[#fecaca] rounded-lg px-4 py-2.5">
                {authError}
              </p>
            ) : null}

            <p className="text-xs text-[#6b7280] pt-1">
              Real-time Firestore sync · Email addresses stay private · Instant link sharing
            </p>
          </div>

          {/* Crisp static board preview showing the 3-column layout */}
          <div className="lg:col-span-6">
            <div className="bg-white border border-[#e2e6ec] rounded-xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#e2e6ec] mb-5">
                <div>
                  <p className="text-sm font-semibold text-[#111827]">Platform Sprint 24 Retro</p>
                  <p className="text-xs text-[#6b7280] tabular-nums">Sprint 24 · Vote phase · 5 dots each</p>
                </div>
                <span className="text-xs font-mono text-[#1d4ed8] tabular-nums">04:15</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#15803d]">
                    <span>Went Well</span>
                    <span className="font-mono text-[#6b7280] tabular-nums">2</span>
                  </div>
                  <div className="border border-[#e2e6ec] rounded-lg p-3 space-y-2">
                    <p className="text-xs text-[#111827] leading-relaxed">
                      Zero-downtime rollout finished ahead of schedule.
                    </p>
                    <p className="text-[11px] text-[#6b7280] tabular-nums">3 votes · Alex</p>
                  </div>
                  <div className="border border-[#e2e6ec] rounded-lg p-3 space-y-2">
                    <p className="text-xs text-[#111827] leading-relaxed">
                      Daily pairing caught edge cases early.
                    </p>
                    <p className="text-[11px] text-[#6b7280] tabular-nums">2 votes · Anonymous</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#b45309]">
                    <span>Needs Improvement</span>
                    <span className="font-mono text-[#6b7280] tabular-nums">1</span>
                  </div>
                  <div className="border border-[#e2e6ec] rounded-lg p-3 space-y-2">
                    <p className="text-xs text-[#111827] leading-relaxed">
                      Design feedback arrived after API freeze.
                    </p>
                    <p className="text-[11px] text-[#6b7280] tabular-nums">4 votes · Anonymous</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#1d4ed8]">
                    <span>Action Items</span>
                    <span className="font-mono text-[#6b7280] tabular-nums">1</span>
                  </div>
                  <div className="border border-[#e2e6ec] rounded-lg p-3 space-y-2">
                    <p className="text-xs text-[#111827] leading-relaxed">
                      Add design-eng kickoff check before API freeze.
                    </p>
                    <p className="text-[11px] text-[#6b7280] tabular-nums">Owner: Priya · Dec 29</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow row */}
      <section id="workflow" className="border-t border-[#e2e6ec] bg-white">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div id="features" className="space-y-2.5">
            <div className="flex items-center gap-2 text-[#111827]">
              <Lock className="w-4 h-4 text-[#1d4ed8]" aria-hidden="true" />
              <h2 className="text-base font-semibold">Anonymous submissions</h2>
            </div>
            <p className="text-sm text-[#4b5563] leading-relaxed">
              Toggle anonymity per card so candid feedback surfaces cleanly while keeping your team’s email addresses private.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-[#111827]">
              <Vote className="w-4 h-4 text-[#1d4ed8]" aria-hidden="true" />
              <h2 className="text-base font-semibold">Budgeted dot-voting</h2>
            </div>
            <p className="text-sm text-[#4b5563] leading-relaxed">
              Every participant gets the same dot budget and can stack votes on high-impact items, with live totals synced across screens.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-[#111827]">
              <UserCheck className="w-4 h-4 text-[#1d4ed8]" aria-hidden="true" />
              <h2 className="text-base font-semibold">Action-owner assignment</h2>
            </div>
            <p className="text-sm text-[#4b5563] leading-relaxed">
              Convert any discussion card into an Action Item with one click, assign an owner, pick a due date, and track status.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

import { LogOut } from 'lucide-react';
import { deriveInitials } from '../domain/boardLogic';
import type { AppMode } from '../domain/types';

interface HeaderProps {
  mode: AppMode | null;
  userName: string | null;
  userPhotoUrl: string | null;
  cloudEnabled: boolean;
  authBusy: boolean;
  onBrandClick: () => void;
  onOpenBoards: () => void;
  onOpenCreate: () => void;
  onOpenJoin: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Header({
  mode,
  userName,
  userPhotoUrl,
  cloudEnabled,
  authBusy,
  onBrandClick,
  onOpenBoards,
  onOpenCreate,
  onOpenJoin,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  const isSignedIn = mode === 'cloud' && userName !== null;
  const isDemo = mode === 'demo';

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#e2e6ec]">
      <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={onBrandClick}
          className="text-lg font-bold tracking-tight text-[#111827] hover:text-[#1d4ed8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Cadence
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Workspace navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4b5563]">
          {mode !== null ? (
            <>
              <button
                type="button"
                onClick={onOpenBoards}
                className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
              >
                Boards
              </button>
              <button
                type="button"
                onClick={onOpenCreate}
                className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
              >
                New Retro
              </button>
              {isSignedIn ? (
                <button
                  type="button"
                  onClick={onOpenJoin}
                  className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
                >
                  Join Board
                </button>
              ) : null}
            </>
          ) : (
            <>
              <a href="#workflow" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 py-1">
                Workflow
              </a>
              <a href="#features" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 py-1">
                Capabilities
              </a>
            </>
          )}
        </nav>

        {/* Zone 3: Single primary action or compact account control */}
        <div className="flex items-center gap-3 shrink-0">
          {isSignedIn ? (
            <>
              <div className="hidden sm:flex items-center gap-2.5 pr-1">
                {userPhotoUrl ? (
                  <img
                    src={userPhotoUrl}
                    alt={userName}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover border border-[#e2e6ec]"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="w-7 h-7 rounded-full bg-[#eff4ff] text-[#1d4ed8] text-xs font-semibold flex items-center justify-center border border-[#dbeafe]"
                  >
                    {deriveInitials(userName)}
                  </span>
                )}
                <span className="text-sm font-medium text-[#111827] max-w-[140px] truncate">
                  {userName}
                </span>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                disabled={!cloudEnabled || authBusy}
                aria-label="Sign out"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#4b5563] border border-[#e2e6ec] rounded-lg hover:bg-[#f0f2f5] hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={!cloudEnabled || authBusy}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1d4ed8] rounded-lg hover:bg-[#1e40af] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {authBusy ? 'Signing in...' : isDemo ? 'Sign in to Save' : 'Sign in with Google'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings2,
} from 'lucide-react';
import { computeBoardSummary, formatTimerSeconds, getRemainingVotes } from '../domain/boardLogic';
import {
  PHASE_LABELS,
  type AppMode,
  type BoardMemberRecord,
  type BoardPhase,
  type BoardRecord,
  type RetroCardRecord,
  type SortOrder,
} from '../domain/types';

interface BoardToolbarProps {
  mode: AppMode;
  board: BoardRecord;
  cards: readonly RetroCardRecord[];
  members: readonly BoardMemberRecord[];
  currentUserVotesUsed: number;
  isHost: boolean;
  sortOrder: SortOrder;
  searchQuery: string;
  onPhaseChange: (phase: BoardPhase) => void;
  onSortChange: (sort: SortOrder) => void;
  onSearchChange: (q: string) => void;
  onOpenSettings: () => void;
  onOpenBoards: () => void;
  onExportMarkdown: () => void;
  onCopyShareLink: () => Promise<void>;
}

const PHASES: readonly BoardPhase[] = ['reflect', 'vote', 'discuss', 'closed'];

export function BoardToolbar({
  mode,
  board,
  cards,
  members,
  currentUserVotesUsed,
  isHost,
  sortOrder,
  searchQuery,
  onPhaseChange,
  onSortChange,
  onSearchChange,
  onOpenSettings,
  onOpenBoards,
  onExportMarkdown,
  onCopyShareLink,
}: BoardToolbarProps) {
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const handle = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(handle);
  }, [timerRunning]);

  const remainingVotes = getRemainingVotes(board.maxVotesPerUser, currentUserVotesUsed);
  const summary = computeBoardSummary(cards);

  const handleCopy = async (): Promise<void> => {
    await onCopyShareLink();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section aria-label="Board controls" className="bg-white border-b border-[#e2e6ec]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 space-y-4">
        {/* Top row: Board title, unboxed metadata, and key actions */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827] truncate">
                {board.title}
              </h1>
              <button
                type="button"
                onClick={onOpenBoards}
                className="text-xs font-medium text-[#1d4ed8] hover:underline whitespace-nowrap cursor-pointer md:hidden"
              >
                Switch board
              </button>
            </div>
            <div className="text-xs sm:text-sm text-[#6b7280] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
              {board.sprint ? (
                <span>{board.sprint} ·</span>
              ) : null}
              <span>{members.length} {members.length === 1 ? 'participant' : 'participants'} ·</span>
              <span>{summary.totalCards} cards ·</span>
              <span>
                {summary.assignedActions}/{summary.actionCount} actions assigned
              </span>
              {mode === 'demo' ? (
                <span className="text-[#b45309] font-medium basis-full sm:basis-auto">
                  <span aria-hidden="true" className="hidden sm:inline mr-2 text-[#6b7280] font-normal">·</span>
                  Preview mode (local only)
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Compact Facilitation Timer */}
            <div className="inline-flex items-center gap-1 border border-[#e2e6ec] rounded-lg px-2 py-1.5 bg-[#f5f6f8]">
              <span className="font-mono text-xs font-medium text-[#111827] tabular-nums w-11 text-center">
                {formatTimerSeconds(secondsLeft)}
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
                className="p-1 text-[#4b5563] hover:text-[#111827] rounded cursor-pointer"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5" aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(300);
                }}
                aria-label="Reset 5-minute timer"
                className="p-1 text-[#4b5563] hover:text-[#111827] rounded cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#e2e6ec] rounded-lg hover:bg-[#f0f2f5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#15803d]" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5 text-[#4b5563]" aria-hidden="true" />}
              <span>{copied ? 'Copied' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={onExportMarkdown}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#e2e6ec] rounded-lg hover:bg-[#f0f2f5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#4b5563]" aria-hidden="true" />
              <span>Export</span>
            </button>

            {isHost && board.phase !== 'closed' ? (
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Board settings"
                className="inline-flex items-center justify-center p-2 text-[#4b5563] bg-white border border-[#e2e6ec] rounded-lg hover:bg-[#f0f2f5] hover:text-[#111827] transition-colors shrink-0 cursor-pointer"
              >
                <Settings2 className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Bottom row: Phase selector, Dot-vote budget meter, Search & Sort */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
            {/* Phase Segmented Control */}
            <div
              role="group"
              aria-label="Retrospective phase"
              className="inline-flex items-center gap-0.5 p-1 bg-[#f0f2f5] rounded-lg"
            >
              {PHASES.map((phase) => {
                const active = board.phase === phase;
                const disabled = !isHost || (board.phase === 'closed' && phase !== 'closed');
                return (
                  <button
                    key={phase}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => onPhaseChange(phase)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#4b5563] hover:text-[#111827]'
                    } ${disabled && !active ? 'cursor-default opacity-70' : 'cursor-pointer'}`}
                  >
                    {PHASE_LABELS[phase]}
                  </button>
                );
              })}
            </div>

            {/* Dot-vote budget pips */}
            <div className="flex items-center gap-2 text-xs text-[#4b5563]" aria-live="polite">
              <div className="flex items-center gap-1" aria-hidden="true">
                {Array.from({ length: Math.min(board.maxVotesPerUser, 10) }).map((_, idx) => {
                  const isRemaining = idx < remainingVotes;
                  return (
                    <span
                      key={idx}
                      className={`w-2.5 h-2.5 rounded-full transition-colors ${
                        isRemaining ? 'bg-[#1d4ed8]' : 'bg-[#e2e6ec]'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="tabular-nums font-medium text-[#111827] whitespace-nowrap">
                {remainingVotes} of {board.maxVotesPerUser} dots left
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <label className="relative flex items-center flex-1 min-w-0 md:flex-initial">
              <Search className="w-3.5 h-3.5 text-[#6b7280] absolute left-3 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Filter cards or owners..."
                aria-label="Filter cards or owners"
                className="w-full md:w-52 pl-8 pr-3 py-1.5 text-xs text-[#111827] bg-white border border-[#e2e6ec] rounded-lg placeholder:text-[#6b7280] focus:border-[#1d4ed8] focus:outline-none"
              />
            </label>

            <div role="group" aria-label="Sort cards" className="inline-flex items-center gap-0.5 p-1 bg-[#f0f2f5] rounded-lg shrink-0">
              <button
                type="button"
                aria-pressed={sortOrder === 'newest'}
                onClick={() => onSortChange('newest')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  sortOrder === 'newest' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#4b5563] hover:text-[#111827]'
                }`}
              >
                Newest
              </button>
              <button
                type="button"
                aria-pressed={sortOrder === 'votes'}
                onClick={() => onSortChange('votes')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  sortOrder === 'votes' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#4b5563] hover:text-[#111827]'
                }`}
              >
                Most Voted
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

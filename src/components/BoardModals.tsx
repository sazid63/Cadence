import { useState } from 'react';
import { X } from 'lucide-react';
import { CONSTRAINTS } from '../domain/constraints';
import { validateBoardIdInput, validateCreateBoard } from '../domain/boardLogic';
import type { BoardRecord, CreateBoardInput } from '../domain/types';

interface ModalShellProps {
  title: string;
  description: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalShell({ title, description, onClose, children }: ModalShellProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white border border-[#e2e6ec] rounded-xl p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 id="modal-title" className="text-lg font-semibold text-[#111827]">
              {title}
            </h2>
            <p className="text-xs text-[#6b7280] mt-1">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 text-[#6b7280] hover:text-[#111827] rounded-md hover:bg-[#f0f2f5] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

interface CreateBoardModalProps {
  onClose: () => void;
  onCreate: (input: CreateBoardInput) => Promise<void>;
}

export function CreateBoardModal({ onClose, onCreate }: CreateBoardModalProps) {
  const [title, setTitle] = useState('');
  const [sprint, setSprint] = useState('');
  const [maxVotesPerUser, setMaxVotesPerUser] = useState<number>(CONSTRAINTS.DEFAULT_MAX_VOTES);
  const [allowAnonymous, setAllowAnonymous] = useState(true);
  const [isOpenForJoin, setIsOpenForJoin] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const check = validateCreateBoard({ title, sprint, maxVotesPerUser, allowAnonymous, isOpenForJoin });
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onCreate(check.value);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create board.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      title="New retrospective board"
      description="Create a three-column retro board for your next sprint."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-[#111827]">Board title</span>
          <input
            type="text"
            required
            maxLength={CONSTRAINTS.BOARD_TITLE_MAX}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Payments Team Sprint 25 Retro"
            className="w-full text-sm text-[#111827] bg-white border border-[#cdd4de] rounded-lg px-3 py-2 focus:border-[#1d4ed8] focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#111827]">Sprint label</span>
            <input
              type="text"
              maxLength={CONSTRAINTS.SPRINT_MAX}
              value={sprint}
              onChange={(e) => setSprint(e.target.value)}
              placeholder="Sprint 25"
              className="w-full text-sm text-[#111827] bg-white border border-[#cdd4de] rounded-lg px-3 py-2 focus:border-[#1d4ed8] focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#111827]">Dots per person</span>
            <input
              type="number"
              min={CONSTRAINTS.MAX_VOTES_MIN}
              max={CONSTRAINTS.MAX_VOTES_MAX}
              value={maxVotesPerUser}
              onChange={(e) => setMaxVotesPerUser(Number(e.target.value))}
              className="w-full text-sm text-[#111827] bg-white border border-[#cdd4de] rounded-lg px-3 py-2 tabular-nums focus:border-[#1d4ed8] focus:outline-none"
            />
          </label>
        </div>

        <div className="space-y-2.5 pt-1">
          <label className="flex items-start gap-2.5 text-xs text-[#4b5563] cursor-pointer">
            <input
              type="checkbox"
              checked={allowAnonymous}
              onChange={(e) => setAllowAnonymous(e.target.checked)}
              className="mt-0.5 rounded border-[#cdd4de] accent-[#1d4ed8]"
            />
            <span>
              <strong className="font-medium text-[#111827]">Allow anonymous cards</strong>
              <span className="block text-[#6b7280]">Participants can hide their name per card.</span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-xs text-[#4b5563] cursor-pointer">
            <input
              type="checkbox"
              checked={isOpenForJoin}
              onChange={(e) => setIsOpenForJoin(e.target.checked)}
              className="mt-0.5 rounded border-[#cdd4de] accent-[#1d4ed8]"
            />
            <span>
              <strong className="font-medium text-[#111827]">Open to teammates with link</strong>
              <span className="block text-[#6b7280]">Signed-in users with the board ID can join.</span>
            </span>
          </label>
        </div>

        {error ? (
          <p role="alert" className="text-xs text-[#b91c1c]">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 text-xs font-medium text-[#4b5563] hover:text-[#111827] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#1d4ed8] rounded-lg hover:bg-[#1e40af] transition-colors cursor-pointer disabled:opacity-60"
          >
            {busy ? 'Creating...' : 'Create board'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface JoinBoardModalProps {
  onClose: () => void;
  onJoin: (boardId: string) => Promise<void>;
}

export function JoinBoardModal({ onClose, onJoin }: JoinBoardModalProps) {
  const [rawInput, setRawInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const check = validateBoardIdInput(rawInput);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onJoin(check.value);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join that board.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      title="Join a retrospective"
      description="Paste a teammate’s share link or board ID to join their live session."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-[#111827]">Share link or Board ID</span>
          <input
            type="text"
            required
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder="https://.../?board=board_abc123"
            className="w-full text-sm text-[#111827] bg-white border border-[#cdd4de] rounded-lg px-3 py-2 focus:border-[#1d4ed8] focus:outline-none"
          />
        </label>

        {error ? (
          <p role="alert" className="text-xs text-[#b91c1c]">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 text-xs font-medium text-[#4b5563] hover:text-[#111827] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#1d4ed8] rounded-lg hover:bg-[#1e40af] transition-colors cursor-pointer disabled:opacity-60"
          >
            {busy ? 'Joining...' : 'Join board'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface BoardSettingsModalProps {
  board: BoardRecord;
  onClose: () => void;
  onSave: (updates: CreateBoardInput) => Promise<void>;
  onDelete: () => Promise<void>;
}

export function BoardSettingsModal({ board, onClose, onSave, onDelete }: BoardSettingsModalProps) {
  const [title, setTitle] = useState(board.title);
  const [sprint, setSprint] = useState(board.sprint);
  const [maxVotesPerUser, setMaxVotesPerUser] = useState(board.maxVotesPerUser);
  const [allowAnonymous, setAllowAnonymous] = useState(board.allowAnonymous);
  const [isOpenForJoin, setIsOpenForJoin] = useState(board.isOpenForJoin);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const check = validateCreateBoard({ title, sprint, maxVotesPerUser, allowAnonymous, isOpenForJoin });
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSave(check.value);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      title="Board settings"
      description={`Board ID: ${board.id} · Invite code: ${board.inviteCode}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-[#111827]">Board title</span>
          <input
            type="text"
            required
            maxLength={CONSTRAINTS.BOARD_TITLE_MAX}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full text-sm text-[#111827] bg-white border border-[#cdd4de] rounded-lg px-3 py-2 focus:border-[#1d4ed8] focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#111827]">Sprint label</span>
            <input
              type="text"
              maxLength={CONSTRAINTS.SPRINT_MAX}
              value={sprint}
              onChange={(e) => setSprint(e.target.value)}
              className="w-full text-sm text-[#111827] bg-white border border-[#cdd4de] rounded-lg px-3 py-2 focus:border-[#1d4ed8] focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#111827]">Dots per person</span>
            <input
              type="number"
              min={CONSTRAINTS.MAX_VOTES_MIN}
              max={CONSTRAINTS.MAX_VOTES_MAX}
              value={maxVotesPerUser}
              onChange={(e) => setMaxVotesPerUser(Number(e.target.value))}
              className="w-full text-sm text-[#111827] bg-white border border-[#cdd4de] rounded-lg px-3 py-2 tabular-nums focus:border-[#1d4ed8] focus:outline-none"
            />
          </label>
        </div>

        <div className="space-y-2.5">
          <label className="flex items-center gap-2 text-xs text-[#111827] cursor-pointer">
            <input
              type="checkbox"
              checked={allowAnonymous}
              onChange={(e) => setAllowAnonymous(e.target.checked)}
              className="rounded border-[#cdd4de] accent-[#1d4ed8]"
            />
            <span>Allow anonymous card submission</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-[#111827] cursor-pointer">
            <input
              type="checkbox"
              checked={isOpenForJoin}
              onChange={(e) => setIsOpenForJoin(e.target.checked)}
              className="rounded border-[#cdd4de] accent-[#1d4ed8]"
            />
            <span>Allow teammates with the board link to join</span>
          </label>
        </div>

        {error ? (
          <p role="alert" className="text-xs text-[#b91c1c]">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#e2e6ec]">
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onDelete()}
                className="text-xs font-semibold text-[#b91c1c] hover:underline cursor-pointer"
              >
                Confirm delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="text-xs text-[#4b5563] cursor-pointer"
              >
                Keep
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="text-xs font-medium text-[#b91c1c] hover:underline cursor-pointer"
            >
              Delete board
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-xs font-medium text-[#4b5563] hover:text-[#111827] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1d4ed8] rounded-lg hover:bg-[#1e40af] transition-colors cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}

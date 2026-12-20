import { useState } from 'react';
import { ArrowRightCircle, Minus, Pencil, Trash2 } from 'lucide-react';
import { CONSTRAINTS } from '../domain/constraints';
import { formatRelativeTime, validateCardDraft } from '../domain/boardLogic';
import {
  ACTION_STATUS_LABELS,
  type ActionStatus,
  type BoardMemberRecord,
  type BoardRecord,
  type RetroCardRecord,
  type VoteRecord,
} from '../domain/types';

interface RetroCardProps {
  board: BoardRecord;
  card: RetroCardRecord;
  members: readonly BoardMemberRecord[];
  myVotes: readonly VoteRecord[];
  currentUserId: string;
  isHost: boolean;
  canAddDot: boolean;
  busy: boolean;
  onAddDot: (card: RetroCardRecord) => void;
  onRemoveDot: (card: RetroCardRecord, vote: VoteRecord) => void;
  onEditCard: (card: RetroCardRecord, text: string, isAnonymous: boolean) => Promise<void>;
  onDeleteCard: (card: RetroCardRecord) => Promise<void>;
  onUpdateAction: (
    card: RetroCardRecord,
    updates: { ownerId: string; ownerName: string; dueDate: string; actionStatus: ActionStatus }
  ) => Promise<void>;
  onConvertToAction: (card: RetroCardRecord) => Promise<void>;
}

const ACTION_STATUS_OPTIONS: readonly ActionStatus[] = ['open', 'in_progress', 'done'];

export function RetroCard({
  board,
  card,
  members,
  myVotes,
  currentUserId,
  isHost,
  canAddDot,
  busy,
  onAddDot,
  onRemoveDot,
  onEditCard,
  onDeleteCard,
  onUpdateAction,
  onConvertToAction,
}: RetroCardProps) {
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(card.text);
  const [editAnon, setEditAnon] = useState(card.isAnonymous);
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isClosed = board.phase === 'closed';
  const canModify = !isClosed && (card.authorId === currentUserId || isHost);
  const isActionItem = card.column === 'action_items';
  const latestMyVote = myVotes.length > 0 ? myVotes[myVotes.length - 1] : null;
  const cardSnippet = card.text.slice(0, 32);

  const handleSaveEdit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const check = validateCardDraft({ column: card.column, text: editText, isAnonymous: editAnon });
    if (!check.ok) {
      setEditError(check.error);
      return;
    }
    setEditError(null);
    await onEditCard(card, check.value.text, editAnon);
    setEditing(false);
  };

  const handleOwnerChange = (nextOwnerId: string): void => {
    const member = members.find((m) => m.uid === nextOwnerId);
    void onUpdateAction(card, {
      ownerId: member ? member.uid : '',
      ownerName: member ? member.displayName : '',
      dueDate: card.dueDate,
      actionStatus: card.actionStatus,
    });
  };

  const handleDateChange = (nextDate: string): void => {
    void onUpdateAction(card, {
      ownerId: card.ownerId,
      ownerName: card.ownerName,
      dueDate: nextDate,
      actionStatus: card.actionStatus,
    });
  };

  const handleStatusChange = (nextStatus: ActionStatus): void => {
    void onUpdateAction(card, {
      ownerId: card.ownerId,
      ownerName: card.ownerName,
      dueDate: card.dueDate,
      actionStatus: nextStatus,
    });
  };

  return (
    <article className="bg-white border border-[#e2e6ec] rounded-xl p-4 transition-colors hover:border-[#cdd4de]">
      {editing ? (
        <form onSubmit={handleSaveEdit} className="space-y-3">
          <label className="sr-only" htmlFor={`edit-${card.id}`}>
            Edit card text
          </label>
          <textarea
            id={`edit-${card.id}`}
            rows={3}
            maxLength={CONSTRAINTS.CARD_TEXT_MAX}
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            className="w-full text-sm text-[#111827] bg-[#f5f6f8] border border-[#cdd4de] rounded-lg p-2.5 resize-y focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
          />
          {editError ? <p className="text-xs text-[#b91c1c]">{editError}</p> : null}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {board.allowAnonymous ? (
              <label className="inline-flex items-center gap-1.5 text-xs text-[#4b5563] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editAnon}
                  onChange={(e) => setEditAnon(e.target.checked)}
                  className="rounded border-[#cdd4de] accent-[#1d4ed8]"
                />
                <span>Anonymous</span>
              </label>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setEditText(card.text);
                  setEditAnon(card.isAnonymous);
                  setEditError(null);
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-[#4b5563] hover:text-[#111827] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] transition-colors cursor-pointer disabled:opacity-60"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="space-y-3">
          {/* Card prose */}
          <p
            className={`text-[14px] leading-relaxed whitespace-pre-wrap break-words ${
              isActionItem && card.actionStatus === 'done' ? 'text-[#6b7280] line-through' : 'text-[#111827]'
            }`}
          >
            {card.text}
          </p>

          {/* Quiet unboxed metadata line */}
          <div className="flex items-center justify-between gap-2 text-xs text-[#6b7280]">
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <span className={card.isAnonymous ? 'italic text-[#4b5563]' : 'text-[#4b5563] font-medium'}>
                {card.authorLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatRelativeTime(card.createdAtMs)}</span>
            </div>

            {canModify ? (
              <div className="flex items-center gap-1 shrink-0">
                {confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void onDeleteCard(card)}
                      disabled={busy}
                      className="text-xs font-semibold text-[#b91c1c] hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="text-xs text-[#4b5563] hover:text-[#111827] cursor-pointer"
                    >
                      Keep
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditText(card.text);
                        setEditAnon(card.isAnonymous);
                        setEditing(true);
                      }}
                      aria-label={`Edit card "${cardSnippet}"`}
                      className="p-1 text-[#6b7280] hover:text-[#111827] rounded transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      aria-label={`Delete card "${cardSnippet}"`}
                      className="p-1 text-[#6b7280] hover:text-[#b91c1c] rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            ) : null}
          </div>

          {/* Action Item assignment controls */}
          {isActionItem ? (
            <div className="pt-3 border-t border-[#f0f2f5] grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-[#6b7280]">Owner</span>
                <select
                  aria-label={`Assign owner for "${cardSnippet}"`}
                  value={card.ownerId}
                  disabled={isClosed || busy}
                  onChange={(e) => handleOwnerChange(e.target.value)}
                  className="text-xs text-[#111827] bg-[#f5f6f8] border border-[#e2e6ec] rounded-md px-2 py-1.5 focus:border-[#1d4ed8] focus:bg-white focus:outline-none disabled:opacity-60"
                >
                  <option value="">Unassigned</option>
                  {members.map((member) => (
                    <option key={member.uid} value={member.uid}>
                      {member.displayName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-[#6b7280]">Status</span>
                <select
                  aria-label={`Status for "${cardSnippet}"`}
                  value={card.actionStatus}
                  disabled={isClosed || busy}
                  onChange={(e) => handleStatusChange(e.target.value as ActionStatus)}
                  className="text-xs text-[#111827] bg-[#f5f6f8] border border-[#e2e6ec] rounded-md px-2 py-1.5 focus:border-[#1d4ed8] focus:bg-white focus:outline-none disabled:opacity-60"
                >
                  {ACTION_STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {ACTION_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-[11px] font-medium text-[#6b7280]">Due date</span>
                <input
                  type="date"
                  aria-label={`Due date for "${cardSnippet}"`}
                  value={card.dueDate}
                  disabled={isClosed || busy}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="text-xs text-[#111827] bg-[#f5f6f8] border border-[#e2e6ec] rounded-md px-2 py-1.5 focus:border-[#1d4ed8] focus:bg-white focus:outline-none disabled:opacity-60"
                />
              </label>
            </div>
          ) : null}

          {/* Bottom interactive row: Dot-voting & Convert to Action */}
          <div className="pt-2.5 border-t border-[#f0f2f5] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!canAddDot || busy}
                onClick={() => onAddDot(card)}
                aria-label={`Add dot vote to "${cardSnippet}" (${card.voteCount} total votes)`}
                className={`inline-flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap tabular-nums ${
                  myVotes.length > 0
                    ? 'bg-[#eff4ff] border-[#bfdbfe] text-[#1d4ed8] hover:bg-[#dbeafe]'
                    : 'bg-white border-[#e2e6ec] text-[#4b5563] hover:bg-[#f0f2f5] hover:text-[#111827]'
                } ${!canAddDot ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${myVotes.length > 0 ? 'bg-[#1d4ed8]' : 'bg-[#9ca3af]'}`}
                />
                <span>{card.voteCount}</span>
                <span className="text-[11px]">{card.voteCount === 1 ? 'vote' : 'votes'}</span>
              </button>

              {latestMyVote && !isClosed ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRemoveDot(card, latestMyVote)}
                  aria-label={`Remove one of your dot votes from "${cardSnippet}"`}
                  className="inline-flex items-center justify-center w-7 h-7 text-[#4b5563] border border-[#e2e6ec] rounded-md hover:bg-[#f0f2f5] hover:text-[#b91c1c] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Minus className="w-3 h-3" aria-hidden="true" />
                </button>
              ) : null}

              {myVotes.length > 1 ? (
                <span className="text-[11px] text-[#1d4ed8] font-medium tabular-nums pl-0.5">
                  ({myVotes.length} yours)
                </span>
              ) : null}
            </div>

            {!isActionItem && !isClosed ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void onConvertToAction(card)}
                aria-label={`Create action item from "${cardSnippet}"`}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#4b5563] hover:text-[#1d4ed8] rounded transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <ArrowRightCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Action</span>
              </button>
            ) : null}
          </div>
        </div>
      )}
    </article>
  );
}

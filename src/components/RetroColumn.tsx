import { useState } from 'react';
import { Plus } from 'lucide-react';
import { CONSTRAINTS } from '../domain/constraints';
import { getUserVotesForCard, validateCardDraft } from '../domain/boardLogic';
import type {
  ActionStatus,
  BoardMemberRecord,
  BoardRecord,
  CardDraftInput,
  ColumnDefinition,
  RetroCardRecord,
  VoteRecord,
} from '../domain/types';
import { RetroCard } from './RetroCard';

interface RetroColumnProps {
  board: BoardRecord;
  column: ColumnDefinition;
  cards: readonly RetroCardRecord[];
  members: readonly BoardMemberRecord[];
  votes: readonly VoteRecord[];
  currentUserId: string;
  isHost: boolean;
  canAddDot: boolean;
  busyCardId: string | null;
  onlyUnassigned?: boolean;
  onToggleOnlyUnassigned?: () => void;
  onCreateCard: (draft: CardDraftInput) => Promise<void>;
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

export function RetroColumn({
  board,
  column,
  cards,
  members,
  votes,
  currentUserId,
  isHost,
  canAddDot,
  busyCardId,
  onlyUnassigned = false,
  onToggleOnlyUnassigned,
  onCreateCard,
  onAddDot,
  onRemoveDot,
  onEditCard,
  onDeleteCard,
  onUpdateAction,
  onConvertToAction,
}: RetroColumnProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [text, setText] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(column.id !== 'action_items' && board.allowAnonymous);
  const [ownerId, setOwnerId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isClosed = board.phase === 'closed';
  const isActionColumn = column.id === 'action_items';

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const draft: CardDraftInput = {
      column: column.id,
      text,
      isAnonymous: board.allowAnonymous && isAnonymous,
      ownerId: isActionColumn ? ownerId : undefined,
      dueDate: isActionColumn ? dueDate : undefined,
    };
    const check = validateCardDraft(draft);
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onCreateCard({
        ...draft,
        text: check.value.text,
        dueDate: check.value.dueDate,
      });
      setText('');
      setOwnerId('');
      setDueDate('');
      setComposerOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add card right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label={column.title}
      data-testid={`column-${column.id}`}
      className="flex flex-col min-w-0"
    >
      {/* Column header */}
      <div className="pb-3 mb-3 border-b border-[#e2e6ec] flex items-start justify-between gap-3 lg:min-h-[54px]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className={`w-2 h-2 rounded-full shrink-0 ${column.dotClass}`} />
            <h2 className="text-sm font-semibold text-[#111827] truncate">{column.title}</h2>
            <span className="font-mono text-xs text-[#6b7280] tabular-nums">{cards.length}</span>
          </div>
          <p className="text-xs text-[#6b7280] mt-1">{column.description}</p>
        </div>

        {isActionColumn && onToggleOnlyUnassigned ? (
          <button
            type="button"
            aria-pressed={onlyUnassigned}
            onClick={onToggleOnlyUnassigned}
            className={`px-2 py-1 text-[11px] font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              onlyUnassigned
                ? 'bg-[#eff4ff] border-[#bfdbfe] text-[#1d4ed8]'
                : 'bg-white border-[#e2e6ec] text-[#4b5563] hover:text-[#111827]'
            }`}
          >
            Unassigned
          </button>
        ) : null}
      </div>

      {/* Add Card trigger / inline composer */}
      {!isClosed ? (
        composerOpen ? (
          <form
            onSubmit={handleSubmit}
            className="mb-3 bg-white border border-[#cdd4de] rounded-xl p-3.5 space-y-3"
          >
            <label htmlFor={`new-card-${column.id}`} className="sr-only">
              Add a card to {column.title}
            </label>
            <textarea
              id={`new-card-${column.id}`}
              rows={3}
              autoFocus
              maxLength={CONSTRAINTS.CARD_TEXT_MAX}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={column.placeholder}
              className="w-full text-sm text-[#111827] bg-[#f5f6f8] border border-[#e2e6ec] rounded-lg p-2.5 resize-y placeholder:text-[#6b7280] focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
            />

            {isActionColumn ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-[#6b7280]">Owner</span>
                  <select
                    aria-label="Initial action owner"
                    value={ownerId}
                    onChange={(e) => setOwnerId(e.target.value)}
                    className="text-xs text-[#111827] bg-[#f5f6f8] border border-[#e2e6ec] rounded-md px-2 py-1.5 focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {members.map((m) => (
                      <option key={m.uid} value={m.uid}>
                        {m.displayName}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-[#6b7280]">Due date</span>
                  <input
                    type="date"
                    aria-label="Initial due date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="text-xs text-[#111827] bg-[#f5f6f8] border border-[#e2e6ec] rounded-md px-2 py-1.5 focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                  />
                </label>
              </div>
            ) : null}

            {error ? (
              <p role="alert" className="text-xs text-[#b91c1c]">
                {error}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2">
              {board.allowAnonymous ? (
                <label className="inline-flex items-center gap-1.5 text-xs text-[#4b5563] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="rounded border-[#cdd4de] accent-[#1d4ed8]"
                  />
                  <span>Submit anonymously</span>
                </label>
              ) : (
                <span className="text-[11px] text-[#6b7280]">Name visible</span>
              )}

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-[#6b7280] tabular-nums">
                  {text.length}/{CONSTRAINTS.CARD_TEXT_MAX}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setComposerOpen(false);
                    setError(null);
                  }}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#4b5563] hover:text-[#111827] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Adding...' : 'Add card'}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => {
              setIsAnonymous(column.id !== 'action_items' && board.allowAnonymous);
              setComposerOpen(true);
            }}
            className="mb-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-[#4b5563] bg-white border border-dashed border-[#cdd4de] rounded-xl hover:border-[#1d4ed8] hover:text-[#1d4ed8] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add to {column.shortTitle}</span>
          </button>
        )
      ) : null}

      {/* Card list */}
      <div className="space-y-3">
        {cards.length === 0 ? (
          <div className="rounded-xl border border-[#e2e6ec] bg-[#fafbfc] px-4 py-8 text-center">
            <p className="text-xs text-[#6b7280]">
              {onlyUnassigned && isActionColumn
                ? 'Every action item currently has an owner.'
                : `No cards in ${column.title} yet.`}
            </p>
          </div>
        ) : (
          cards.map((card) => (
            <RetroCard
              key={card.id}
              board={board}
              card={card}
              members={members}
              myVotes={getUserVotesForCard(votes, card.id, currentUserId)}
              currentUserId={currentUserId}
              isHost={isHost}
              canAddDot={canAddDot}
              busy={busyCardId === card.id}
              onAddDot={onAddDot}
              onRemoveDot={onRemoveDot}
              onEditCard={onEditCard}
              onDeleteCard={onDeleteCard}
              onUpdateAction={onUpdateAction}
              onConvertToAction={onConvertToAction}
            />
          ))
        )}
      </div>
    </section>
  );
}

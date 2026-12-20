import { ANONYMOUS_AUTHOR_LABEL, CONSTRAINTS } from './constraints';
import {
  ACTION_STATUS_LABELS,
  BoardPhase,
  BoardRecord,
  CardDraftInput,
  CreateBoardInput,
  PHASE_LABELS,
  RETRO_COLUMNS,
  RetroCardRecord,
  RetroColumnId,
  SortOrder,
  ValidationOutcome,
  VoteRecord,
} from './types';

export function deriveInitials(displayName: string): string {
  const cleaned = displayName.trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'TM';
  const parts = cleaned.split(' ').filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase().slice(0, CONSTRAINTS.INITIALS_MAX);
}

export function sanitizeDisplayName(raw: string | null | undefined, fallback = 'Team Member'): string {
  const trimmed = (raw ?? '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return fallback;
  return trimmed.slice(0, CONSTRAINTS.DISPLAY_NAME_MAX);
}

export function resolveAuthorLabel(isAnonymous: boolean, allowAnonymous: boolean, displayName: string): string {
  if (isAnonymous && allowAnonymous) {
    return ANONYMOUS_AUTHOR_LABEL;
  }
  return sanitizeDisplayName(displayName);
}

export function makeSafeId(prefix: string, entropy: string): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'id';
  const safeEntropy = entropy.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return `${safePrefix}_${safeEntropy}`.slice(0, CONSTRAINTS.ID_MAX);
}

export function generateInviteCode(seedRandom: () => number = Math.random): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i += 1) {
    const idx = Math.floor(seedRandom() * alphabet.length) % alphabet.length;
    result += alphabet[idx];
  }
  return result;
}

export function validateCreateBoard(input: CreateBoardInput): ValidationOutcome<CreateBoardInput> {
  const title = input.title.trim();
  const sprint = input.sprint.trim();

  if (title.length < CONSTRAINTS.BOARD_TITLE_MIN) {
    return { ok: false, error: 'Please enter a board title.' };
  }
  if (title.length > CONSTRAINTS.BOARD_TITLE_MAX) {
    return { ok: false, error: `Board title must be ${CONSTRAINTS.BOARD_TITLE_MAX} characters or fewer.` };
  }
  if (sprint.length > CONSTRAINTS.SPRINT_MAX) {
    return { ok: false, error: `Sprint label must be ${CONSTRAINTS.SPRINT_MAX} characters or fewer.` };
  }
  const maxVotes = Math.round(input.maxVotesPerUser);
  if (!Number.isFinite(maxVotes) || maxVotes < CONSTRAINTS.MAX_VOTES_MIN || maxVotes > CONSTRAINTS.MAX_VOTES_MAX) {
    return {
      ok: false,
      error: `Votes per person must be between ${CONSTRAINTS.MAX_VOTES_MIN} and ${CONSTRAINTS.MAX_VOTES_MAX}.`,
    };
  }

  return {
    ok: true,
    value: {
      title,
      sprint,
      maxVotesPerUser: maxVotes,
      allowAnonymous: Boolean(input.allowAnonymous),
      isOpenForJoin: Boolean(input.isOpenForJoin),
    },
  };
}

export function validateCardDraft(input: CardDraftInput): ValidationOutcome<{ text: string; dueDate: string }> {
  const text = input.text.trim();
  if (text.length < CONSTRAINTS.CARD_TEXT_MIN) {
    return { ok: false, error: 'Card text cannot be empty.' };
  }
  if (text.length > CONSTRAINTS.CARD_TEXT_MAX) {
    return { ok: false, error: `Card text must be ${CONSTRAINTS.CARD_TEXT_MAX} characters or fewer.` };
  }
  const dueDate = (input.dueDate ?? '').trim();
  if (dueDate.length > 0 && !CONSTRAINTS.DATE_PATTERN.test(dueDate)) {
    return { ok: false, error: 'Due date must use YYYY-MM-DD format.' };
  }
  return { ok: true, value: { text, dueDate } };
}

export function validateBoardIdInput(raw: string): ValidationOutcome<string> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a board link or board ID to join.' };
  }
  // Extract ?board= param if user pasted a full URL
  let candidate = trimmed;
  try {
    if (trimmed.includes('://') || trimmed.includes('?board=')) {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://example.invalid/${trimmed.replace(/^\//, '')}`);
      const param = url.searchParams.get('board');
      if (param) {
        candidate = param.trim();
      }
    }
  } catch {
    // Fall back to raw trimmed string validation below
  }

  if (candidate.length < CONSTRAINTS.ID_MIN || candidate.length > CONSTRAINTS.ID_MAX) {
    return { ok: false, error: 'That board ID is not the right length.' };
  }
  if (!CONSTRAINTS.ID_PATTERN.test(candidate)) {
    return { ok: false, error: 'Board ID can only contain letters, numbers, hyphens, and underscores.' };
  }
  return { ok: true, value: candidate };
}

export function getUserVotesForCard(votes: readonly VoteRecord[], cardId: string, uid: string): VoteRecord[] {
  return votes
    .filter((v) => v.cardId === cardId && v.voterId === uid)
    .sort((a, b) => a.dotIndex - b.dotIndex);
}

export function countUserVotesOnBoard(votes: readonly VoteRecord[], uid: string): number {
  return votes.filter((v) => v.voterId === uid).length;
}

export function getRemainingVotes(maxVotesPerUser: number, votesUsed: number): number {
  return Math.max(0, maxVotesPerUser - Math.max(0, votesUsed));
}

export function getNextDotIndex(votes: readonly VoteRecord[], cardId: string, uid: string): number | null {
  const used = new Set(getUserVotesForCard(votes, cardId, uid).map((v) => v.dotIndex));
  for (let i = 1; i <= CONSTRAINTS.MAX_VOTES_MAX; i += 1) {
    if (!used.has(i)) return i;
  }
  return null;
}

export function buildVoteDocId(cardId: string, uid: string, dotIndex: number): string {
  return `${cardId}_${uid}_${dotIndex}`;
}

export function canAddVote(params: {
  phase: BoardPhase;
  maxVotesPerUser: number;
  userVotesUsed: number;
  nextDotIndex: number | null;
}): boolean {
  if (params.phase === 'closed') return false;
  if (params.userVotesUsed >= params.maxVotesPerUser) return false;
  if (params.nextDotIndex === null) return false;
  return true;
}

export function filterAndSortCards(
  cards: readonly RetroCardRecord[],
  column: RetroColumnId,
  searchQuery: string,
  sortOrder: SortOrder,
  filterOnlyUnassignedActions = false
): RetroCardRecord[] {
  const q = searchQuery.trim().toLowerCase();
  const filtered = cards.filter((card) => {
    if (card.column !== column) return false;
    if (filterOnlyUnassignedActions && column === 'action_items' && card.ownerId !== '') {
      return false;
    }
    if (!q) return true;
    return (
      card.text.toLowerCase().includes(q) ||
      card.authorLabel.toLowerCase().includes(q) ||
      card.ownerName.toLowerCase().includes(q)
    );
  });

  return [...filtered].sort((a, b) => {
    if (sortOrder === 'votes') {
      if (b.voteCount !== a.voteCount) return b.voteCount - a.voteCount;
    }
    return b.createdAtMs - a.createdAtMs;
  });
}

export function formatDueDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const [year, month, day] = isoDate.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function formatRelativeTime(timestampMs: number, nowMs: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestampMs).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatTimerSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function exportBoardToMarkdown(board: BoardRecord, cards: readonly RetroCardRecord[]): string {
  const lines: string[] = [];
  const subtitle = board.sprint ? `${board.sprint} · ` : '';
  lines.push(`# ${board.title}`);
  lines.push('');
  lines.push(`${subtitle}Phase: ${PHASE_LABELS[board.phase]} · Invite Code: ${board.inviteCode}`);
  lines.push('');

  for (const col of RETRO_COLUMNS) {
    const colCards = filterAndSortCards(cards, col.id, '', 'votes');
    lines.push(`## ${col.title} (${colCards.length})`);
    lines.push('');
    if (colCards.length === 0) {
      lines.push('_No cards recorded._');
      lines.push('');
      continue;
    }
    for (const card of colCards) {
      const voteLabel = `${card.voteCount} ${card.voteCount === 1 ? 'vote' : 'votes'}`;
      if (col.id === 'action_items') {
        const owner = card.ownerName ? `Owner: ${card.ownerName}` : 'Unassigned';
        const due = card.dueDate ? ` · Due: ${card.dueDate}` : '';
        const status = ACTION_STATUS_LABELS[card.actionStatus];
        lines.push(`- [${card.actionStatus === 'done' ? 'x' : ' '}] ${card.text} (${voteLabel} · ${owner}${due} · ${status})`);
      } else {
        lines.push(`- ${card.text} (${voteLabel} · ${card.authorLabel})`);
      }
    }
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}

export function computeBoardSummary(cards: readonly RetroCardRecord[]): {
  totalCards: number;
  totalVotes: number;
  actionCount: number;
  assignedActions: number;
  completedActions: number;
} {
  let totalVotes = 0;
  let actionCount = 0;
  let assignedActions = 0;
  let completedActions = 0;

  for (const card of cards) {
    totalVotes += card.voteCount;
    if (card.column === 'action_items') {
      actionCount += 1;
      if (card.ownerId !== '') assignedActions += 1;
      if (card.actionStatus === 'done') completedActions += 1;
    }
  }

  return {
    totalCards: cards.length,
    totalVotes,
    actionCount,
    assignedActions,
    completedActions,
  };
}

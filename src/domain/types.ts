export type BoardPhase = 'reflect' | 'vote' | 'discuss' | 'closed';

export type RetroColumnId = 'went_well' | 'needs_improvement' | 'action_items';

export type ActionStatus = 'open' | 'in_progress' | 'done';

export type MemberRole = 'host' | 'member';

export type SortOrder = 'newest' | 'votes';

export type AppMode = 'cloud' | 'demo';

export interface ColumnDefinition {
  id: RetroColumnId;
  title: string;
  shortTitle: string;
  description: string;
  placeholder: string;
  accentHex: string;
  textClass: string;
  dotClass: string;
}

export interface BoardRecord {
  id: string;
  title: string;
  sprint: string;
  hostId: string;
  hostName: string;
  phase: BoardPhase;
  maxVotesPerUser: number;
  allowAnonymous: boolean;
  isOpenForJoin: boolean;
  inviteCode: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface BoardRefRecord {
  boardId: string;
  title: string;
  sprint: string;
  role: MemberRole;
  phase: BoardPhase;
  joinedAtMs: number;
  updatedAtMs: number;
}

export interface BoardMemberRecord {
  uid: string;
  displayName: string;
  initials: string;
  role: MemberRole;
  votesUsed: number;
  joinedAtMs: number;
  updatedAtMs: number;
}

export interface RetroCardRecord {
  id: string;
  boardId: string;
  column: RetroColumnId;
  text: string;
  isAnonymous: boolean;
  authorId: string;
  authorLabel: string;
  voteCount: number;
  ownerId: string;
  ownerName: string;
  dueDate: string;
  actionStatus: ActionStatus;
  sourceCardId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface VoteRecord {
  id: string;
  boardId: string;
  cardId: string;
  voterId: string;
  dotIndex: number;
  createdAtMs: number;
}

export interface CardDraftInput {
  column: RetroColumnId;
  text: string;
  isAnonymous: boolean;
  ownerId?: string;
  dueDate?: string;
}

export interface CreateBoardInput {
  title: string;
  sprint: string;
  maxVotesPerUser: number;
  allowAnonymous: boolean;
  isOpenForJoin: boolean;
}

export interface ValidationResult<T> {
  ok: true;
  value: T;
}

export interface ValidationFailure {
  ok: false;
  error: string;
}

export type ValidationOutcome<T> = ValidationResult<T> | ValidationFailure;

export const RETRO_COLUMNS: readonly ColumnDefinition[] = [
  {
    id: 'went_well',
    title: 'Went Well',
    shortTitle: 'Went Well',
    description: 'Wins, smooth handoffs, and habits worth keeping.',
    placeholder: 'Share what helped the team move faster...',
    accentHex: '#15803d',
    textClass: 'text-[#15803d]',
    dotClass: 'bg-[#15803d]',
  },
  {
    id: 'needs_improvement',
    title: 'Needs Improvement',
    shortTitle: 'Improve',
    description: 'Friction, bottlenecks, and unclear expectations.',
    placeholder: 'Note a snag or something to tighten next sprint...',
    accentHex: '#b45309',
    textClass: 'text-[#b45309]',
    dotClass: 'bg-[#b45309]',
  },
  {
    id: 'action_items',
    title: 'Action Items',
    shortTitle: 'Actions',
    description: 'Concrete follow-ups with an owner and due date.',
    placeholder: 'Capture a specific change to ship next sprint...',
    accentHex: '#1d4ed8',
    textClass: 'text-[#1d4ed8]',
    dotClass: 'bg-[#1d4ed8]',
  },
] as const;

export const PHASE_LABELS: Record<BoardPhase, string> = {
  reflect: 'Reflect',
  vote: 'Vote',
  discuss: 'Discuss',
  closed: 'Closed',
};

export const ACTION_STATUS_LABELS: Record<ActionStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  done: 'Done',
};

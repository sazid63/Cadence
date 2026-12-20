import type { BoardMemberRecord, BoardRecord, RetroCardRecord, VoteRecord } from './types';

export const DEMO_USER_UID = 'demo_user_maya';
export const DEMO_BOARD_ID = 'demo_sprint_24';

export function createInitialDemoState(): {
  board: BoardRecord;
  members: BoardMemberRecord[];
  cards: RetroCardRecord[];
  votes: VoteRecord[];
} {
  const now = Date.now();
  const min = 60_000;

  const board: BoardRecord = {
    id: DEMO_BOARD_ID,
    title: 'Core Platform Sprint 24 Retro',
    sprint: 'Sprint 24',
    hostId: DEMO_USER_UID,
    hostName: 'Maya Chen',
    phase: 'vote',
    maxVotesPerUser: 5,
    allowAnonymous: true,
    isOpenForJoin: true,
    inviteCode: 'SPRN24',
    createdAtMs: now - 90 * min,
    updatedAtMs: now - 5 * min,
  };

  const members: BoardMemberRecord[] = [
    {
      uid: DEMO_USER_UID,
      displayName: 'Maya Chen',
      initials: 'MC',
      role: 'host',
      votesUsed: 2,
      joinedAtMs: now - 90 * min,
      updatedAtMs: now - 5 * min,
    },
    {
      uid: 'demo_user_alex',
      displayName: 'Alex Rivera',
      initials: 'AR',
      role: 'member',
      votesUsed: 3,
      joinedAtMs: now - 85 * min,
      updatedAtMs: now - 10 * min,
    },
    {
      uid: 'demo_user_sam',
      displayName: 'Sam Patel',
      initials: 'SP',
      role: 'member',
      votesUsed: 2,
      joinedAtMs: now - 80 * min,
      updatedAtMs: now - 15 * min,
    },
    {
      uid: 'demo_user_priya',
      displayName: 'Priya Nair',
      initials: 'PN',
      role: 'member',
      votesUsed: 2,
      joinedAtMs: now - 75 * min,
      updatedAtMs: now - 12 * min,
    },
  ];

  const cards: RetroCardRecord[] = [
    {
      id: 'demo_c1',
      boardId: DEMO_BOARD_ID,
      column: 'went_well',
      text: 'Zero-downtime schema rollout completed 2 hours ahead of schedule with clear rollback notes.',
      isAnonymous: false,
      authorId: 'demo_user_alex',
      authorLabel: 'Alex Rivera',
      voteCount: 3,
      ownerId: '',
      ownerName: '',
      dueDate: '',
      actionStatus: 'open',
      sourceCardId: '',
      createdAtMs: now - 48 * min,
      updatedAtMs: now - 20 * min,
    },
    {
      id: 'demo_c2',
      boardId: DEMO_BOARD_ID,
      column: 'went_well',
      text: 'Short daily pairing blocks kept auth edge cases from turning into late-sprint blockers.',
      isAnonymous: true,
      authorId: 'demo_user_priya',
      authorLabel: 'Anonymous',
      voteCount: 2,
      ownerId: '',
      ownerName: '',
      dueDate: '',
      actionStatus: 'open',
      sourceCardId: '',
      createdAtMs: now - 42 * min,
      updatedAtMs: now - 18 * min,
    },
    {
      id: 'demo_c3',
      boardId: DEMO_BOARD_ID,
      column: 'needs_improvement',
      text: 'Design review feedback arrived after API contracts were already frozen, causing rework.',
      isAnonymous: true,
      authorId: 'demo_user_sam',
      authorLabel: 'Anonymous',
      voteCount: 3,
      ownerId: '',
      ownerName: '',
      dueDate: '',
      actionStatus: 'open',
      sourceCardId: '',
      createdAtMs: now - 35 * min,
      updatedAtMs: now - 11 * min,
    },
    {
      id: 'demo_c4',
      boardId: DEMO_BOARD_ID,
      column: 'needs_improvement',
      text: 'Flaky integration tests added ~18 minutes to every Friday pull request queue.',
      isAnonymous: false,
      authorId: DEMO_USER_UID,
      authorLabel: 'Maya Chen',
      voteCount: 1,
      ownerId: '',
      ownerName: '',
      dueDate: '',
      actionStatus: 'open',
      sourceCardId: '',
      createdAtMs: now - 28 * min,
      updatedAtMs: now - 9 * min,
    },
    {
      id: 'demo_c5',
      boardId: DEMO_BOARD_ID,
      column: 'action_items',
      text: 'Schedule a 20-minute design-eng checkpoint during sprint kickoff before API freeze.',
      isAnonymous: false,
      authorId: DEMO_USER_UID,
      authorLabel: 'Maya Chen',
      voteCount: 0,
      ownerId: 'demo_user_priya',
      ownerName: 'Priya Nair',
      dueDate: '2026-12-29',
      actionStatus: 'in_progress',
      sourceCardId: 'demo_c3',
      createdAtMs: now - 20 * min,
      updatedAtMs: now - 6 * min,
    },
    {
      id: 'demo_c6',
      boardId: DEMO_BOARD_ID,
      column: 'action_items',
      text: 'Quarantine top three flaky browser specs and assign retry budget alert to CI owner.',
      isAnonymous: false,
      authorId: 'demo_user_sam',
      authorLabel: 'Sam Patel',
      voteCount: 0,
      ownerId: '',
      ownerName: '',
      dueDate: '2027-01-05',
      actionStatus: 'open',
      sourceCardId: 'demo_c4',
      createdAtMs: now - 14 * min,
      updatedAtMs: now - 4 * min,
    },
  ];

  const votes: VoteRecord[] = [
    { id: `demo_c1_${DEMO_USER_UID}_1`, boardId: DEMO_BOARD_ID, cardId: 'demo_c1', voterId: DEMO_USER_UID, dotIndex: 1, createdAtMs: now - 10 * min },
    { id: `demo_c3_${DEMO_USER_UID}_1`, boardId: DEMO_BOARD_ID, cardId: 'demo_c3', voterId: DEMO_USER_UID, dotIndex: 1, createdAtMs: now - 8 * min },
    { id: 'demo_c1_demo_user_alex_1', boardId: DEMO_BOARD_ID, cardId: 'demo_c1', voterId: 'demo_user_alex', dotIndex: 1, createdAtMs: now - 12 * min },
    { id: 'demo_c1_demo_user_sam_1', boardId: DEMO_BOARD_ID, cardId: 'demo_c1', voterId: 'demo_user_sam', dotIndex: 1, createdAtMs: now - 12 * min },
    { id: 'demo_c2_demo_user_alex_1', boardId: DEMO_BOARD_ID, cardId: 'demo_c2', voterId: 'demo_user_alex', dotIndex: 1, createdAtMs: now - 11 * min },
    { id: 'demo_c2_demo_user_priya_1', boardId: DEMO_BOARD_ID, cardId: 'demo_c2', voterId: 'demo_user_priya', dotIndex: 1, createdAtMs: now - 11 * min },
    { id: 'demo_c3_demo_user_alex_1', boardId: DEMO_BOARD_ID, cardId: 'demo_c3', voterId: 'demo_user_alex', dotIndex: 1, createdAtMs: now - 9 * min },
    { id: 'demo_c3_demo_user_priya_1', boardId: DEMO_BOARD_ID, cardId: 'demo_c3', voterId: 'demo_user_priya', dotIndex: 1, createdAtMs: now - 9 * min },
    { id: 'demo_c4_demo_user_sam_1', boardId: DEMO_BOARD_ID, cardId: 'demo_c4', voterId: 'demo_user_sam', dotIndex: 1, createdAtMs: now - 7 * min },
  ];

  return { board, members, cards, votes };
}

export const SAMPLE_SEED_TEMPLATES: readonly {
  column: 'went_well' | 'needs_improvement' | 'action_items';
  text: string;
  isAnonymous: boolean;
}[] = [
  {
    column: 'went_well',
    text: 'Feature flags let us ship incremental updates safely before the release cut.',
    isAnonymous: false,
  },
  {
    column: 'went_well',
    text: 'Code review turnaround dropped under 4 hours after pairing up reviewers.',
    isAnonymous: true,
  },
  {
    column: 'needs_improvement',
    text: 'Staging environment data drifted from production schemas mid-sprint.',
    isAnonymous: true,
  },
  {
    column: 'needs_improvement',
    text: 'Scope changes arrived mid-week without updating sprint priority trade-offs.',
    isAnonymous: false,
  },
  {
    column: 'action_items',
    text: 'Automate nightly anonymized seed refresh for staging environments.',
    isAnonymous: false,
  },
  {
    column: 'action_items',
    text: 'Confirm explicit trade-off sign-off whenever work enters mid-sprint.',
    isAnonymous: false,
  },
];

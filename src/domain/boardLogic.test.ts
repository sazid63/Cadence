import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVoteDocId,
  canAddVote,
  computeBoardSummary,
  deriveInitials,
  exportBoardToMarkdown,
  filterAndSortCards,
  formatTimerSeconds,
  getNextDotIndex,
  getRemainingVotes,
  resolveAuthorLabel,
  validateBoardIdInput,
  validateCardDraft,
  validateCreateBoard,
} from './boardLogic';
import type { BoardRecord, RetroCardRecord, VoteRecord } from './types';

const sampleBoard: BoardRecord = {
  id: 'board_sprint24',
  title: 'Platform Sprint 24 Retro',
  sprint: 'Sprint 24',
  hostId: 'uid_maya',
  hostName: 'Maya Chen',
  phase: 'vote',
  maxVotesPerUser: 5,
  allowAnonymous: true,
  isOpenForJoin: true,
  inviteCode: 'SPRN24',
  createdAtMs: 1_700_000_000_000,
  updatedAtMs: 1_700_000_000_000,
};

const sampleCards: RetroCardRecord[] = [
  {
    id: 'c1',
    boardId: sampleBoard.id,
    column: 'went_well',
    text: 'Zero-downtime database cutover finished early.',
    isAnonymous: false,
    authorId: 'uid_maya',
    authorLabel: 'Maya Chen',
    voteCount: 3,
    ownerId: '',
    ownerName: '',
    dueDate: '',
    actionStatus: 'open',
    sourceCardId: '',
    createdAtMs: 1000,
    updatedAtMs: 1000,
  },
  {
    id: 'c2',
    boardId: sampleBoard.id,
    column: 'went_well',
    text: 'Pairing on auth edge cases avoided regressions.',
    isAnonymous: true,
    authorId: 'uid_alex',
    authorLabel: 'Anonymous',
    voteCount: 5,
    ownerId: '',
    ownerName: '',
    dueDate: '',
    actionStatus: 'open',
    sourceCardId: '',
    createdAtMs: 2000,
    updatedAtMs: 2000,
  },
  {
    id: 'c3',
    boardId: sampleBoard.id,
    column: 'action_items',
    text: 'Add automated smoke checks to release checklist.',
    isAnonymous: false,
    authorId: 'uid_maya',
    authorLabel: 'Maya Chen',
    voteCount: 4,
    ownerId: 'uid_alex',
    ownerName: 'Alex Rivera',
    dueDate: '2026-12-28',
    actionStatus: 'in_progress',
    sourceCardId: 'c2',
    createdAtMs: 3000,
    updatedAtMs: 3000,
  },
  {
    id: 'c4',
    boardId: sampleBoard.id,
    column: 'action_items',
    text: 'Document rollback runbook for webhook queue.',
    isAnonymous: false,
    authorId: 'uid_sam',
    authorLabel: 'Sam Patel',
    voteCount: 2,
    ownerId: '',
    ownerName: '',
    dueDate: '',
    actionStatus: 'open',
    sourceCardId: '',
    createdAtMs: 4000,
    updatedAtMs: 4000,
  },
];

test('deriveInitials extracts clean uppercase initials', () => {
  assert.equal(deriveInitials('Maya Chen'), 'MC');
  assert.equal(deriveInitials('Alex'), 'AL');
  assert.equal(deriveInitials('  '), 'TM');
});

test('resolveAuthorLabel enforces Anonymous when board allows it', () => {
  assert.equal(resolveAuthorLabel(true, true, 'Maya Chen'), 'Anonymous');
  assert.equal(resolveAuthorLabel(true, false, 'Maya Chen'), 'Maya Chen');
  assert.equal(resolveAuthorLabel(false, true, 'Maya Chen'), 'Maya Chen');
});

test('validateCreateBoard rejects empty titles and out-of-range vote budgets', () => {
  assert.equal(
    validateCreateBoard({ title: '  ', sprint: 'S1', maxVotesPerUser: 5, allowAnonymous: true, isOpenForJoin: true }).ok,
    false
  );
  assert.equal(
    validateCreateBoard({ title: 'Q4 Retro', sprint: 'S1', maxVotesPerUser: 25, allowAnonymous: true, isOpenForJoin: true }).ok,
    false
  );
  const valid = validateCreateBoard({
    title: '  Q4 Retro  ',
    sprint: '  Sprint 24 ',
    maxVotesPerUser: 5,
    allowAnonymous: true,
    isOpenForJoin: true,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.title, 'Q4 Retro');
    assert.equal(valid.value.sprint, 'Sprint 24');
  }
});

test('validateCardDraft enforces non-empty text, max length, and ISO date format', () => {
  assert.equal(validateCardDraft({ column: 'went_well', text: '', isAnonymous: false }).ok, false);
  assert.equal(validateCardDraft({ column: 'went_well', text: 'a'.repeat(601), isAnonymous: false }).ok, false);
  assert.equal(validateCardDraft({ column: 'action_items', text: 'Ship fix', isAnonymous: false, dueDate: '12/28/2026' }).ok, false);
  assert.equal(validateCardDraft({ column: 'action_items', text: 'Ship fix', isAnonymous: false, dueDate: '2026-12-28' }).ok, true);
});

test('validateBoardIdInput parses raw IDs and full share URLs', () => {
  const fromUrl = validateBoardIdInput('https://cadence.app/?board=board_abc123');
  assert.deepEqual(fromUrl, { ok: true, value: 'board_abc123' });
  assert.equal(validateBoardIdInput('bad id with spaces!').ok, false);
});

test('dot-vote budget and next dot index math works deterministically', () => {
  const votes: VoteRecord[] = [
    { id: buildVoteDocId('c1', 'u1', 1), boardId: 'b1', cardId: 'c1', voterId: 'u1', dotIndex: 1, createdAtMs: 1 },
    { id: buildVoteDocId('c1', 'u1', 3), boardId: 'b1', cardId: 'c1', voterId: 'u1', dotIndex: 3, createdAtMs: 2 },
  ];
  assert.equal(getNextDotIndex(votes, 'c1', 'u1'), 2);
  assert.equal(getRemainingVotes(5, 2), 3);
  assert.equal(canAddVote({ phase: 'vote', maxVotesPerUser: 5, userVotesUsed: 2, nextDotIndex: 2 }), true);
  assert.equal(canAddVote({ phase: 'vote', maxVotesPerUser: 5, userVotesUsed: 5, nextDotIndex: 2 }), false);
  assert.equal(canAddVote({ phase: 'closed', maxVotesPerUser: 5, userVotesUsed: 1, nextDotIndex: 2 }), false);
});

test('filterAndSortCards sorts by votes and filters unassigned actions', () => {
  const sortedByVotes = filterAndSortCards(sampleCards, 'went_well', '', 'votes');
  assert.equal(sortedByVotes[0].id, 'c2');
  assert.equal(sortedByVotes[1].id, 'c1');

  const unassignedOnly = filterAndSortCards(sampleCards, 'action_items', '', 'newest', true);
  assert.equal(unassignedOnly.length, 1);
  assert.equal(unassignedOnly[0].id, 'c4');
});

test('computeBoardSummary and exportBoardToMarkdown stay consistent', () => {
  const summary = computeBoardSummary(sampleCards);
  assert.deepEqual(summary, {
    totalCards: 4,
    totalVotes: 14,
    actionCount: 2,
    assignedActions: 1,
    completedActions: 0,
  });

  const md = exportBoardToMarkdown(sampleBoard, sampleCards);
  assert.ok(md.includes('# Platform Sprint 24 Retro'));
  assert.ok(md.includes('## Went Well (2)'));
  assert.ok(md.includes('Owner: Alex Rivera'));
  assert.ok(md.includes('Unassigned'));
});

test('formatTimerSeconds pads minutes and seconds', () => {
  assert.equal(formatTimerSeconds(305), '05:05');
  assert.equal(formatTimerSeconds(-3), '00:00');
});

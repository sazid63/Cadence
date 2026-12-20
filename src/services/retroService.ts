import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { CONSTRAINTS } from '../domain/constraints';
import {
  buildVoteDocId,
  deriveInitials,
  generateInviteCode,
  makeSafeId,
  resolveAuthorLabel,
  sanitizeDisplayName,
} from '../domain/boardLogic';
import { SAMPLE_SEED_TEMPLATES } from '../domain/demoData';
import type {
  ActionStatus,
  BoardMemberRecord,
  BoardPhase,
  BoardRecord,
  BoardRefRecord,
  CardDraftInput,
  CreateBoardInput,
  RetroCardRecord,
  RetroColumnId,
  VoteRecord,
} from '../domain/types';
import { requireDb, handleFirestoreError, OperationType } from './firebase';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  return Date.now();
}

function mapBoard(id: string, data: DocumentData): BoardRecord {
  return {
    id,
    title: String(data.title ?? ''),
    sprint: String(data.sprint ?? ''),
    hostId: String(data.hostId ?? ''),
    hostName: String(data.hostName ?? ''),
    phase: (data.phase as BoardPhase) ?? 'reflect',
    maxVotesPerUser: Number(data.maxVotesPerUser ?? CONSTRAINTS.DEFAULT_MAX_VOTES),
    allowAnonymous: Boolean(data.allowAnonymous),
    isOpenForJoin: Boolean(data.isOpenForJoin),
    inviteCode: String(data.inviteCode ?? ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapBoardRef(data: DocumentData): BoardRefRecord {
  return {
    boardId: String(data.boardId ?? ''),
    title: String(data.title ?? ''),
    sprint: String(data.sprint ?? ''),
    role: data.role === 'host' ? 'host' : 'member',
    phase: (data.phase as BoardPhase) ?? 'reflect',
    joinedAtMs: toMillis(data.joinedAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapMember(id: string, data: DocumentData): BoardMemberRecord {
  return {
    uid: String(data.uid ?? id),
    displayName: String(data.displayName ?? 'Team Member'),
    initials: String(data.initials ?? 'TM'),
    role: data.role === 'host' ? 'host' : 'member',
    votesUsed: Number(data.votesUsed ?? 0),
    joinedAtMs: toMillis(data.joinedAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapCard(id: string, data: DocumentData): RetroCardRecord {
  return {
    id,
    boardId: String(data.boardId ?? ''),
    column: (data.column as RetroColumnId) ?? 'went_well',
    text: String(data.text ?? ''),
    isAnonymous: Boolean(data.isAnonymous),
    authorId: String(data.authorId ?? ''),
    authorLabel: String(data.authorLabel ?? 'Anonymous'),
    voteCount: Number(data.voteCount ?? 0),
    ownerId: String(data.ownerId ?? ''),
    ownerName: String(data.ownerName ?? ''),
    dueDate: String(data.dueDate ?? ''),
    actionStatus: (data.actionStatus as ActionStatus) ?? 'open',
    sourceCardId: String(data.sourceCardId ?? ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapVote(id: string, data: DocumentData): VoteRecord {
  return {
    id,
    boardId: String(data.boardId ?? ''),
    cardId: String(data.cardId ?? ''),
    voterId: String(data.voterId ?? ''),
    dotIndex: Number(data.dotIndex ?? 1),
    createdAtMs: toMillis(data.createdAt),
  };
}

function generateEntropy(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function subscribeUserBoardRefs(
  uid: string,
  onData: (refs: BoardRefRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/boardRefs`;
  const q = query(
    collection(requireDb(), 'users', uid, 'boardRefs'),
    orderBy('updatedAt', 'desc'),
    limit(CONSTRAINTS.BOARD_QUERY_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapBoardRef(d.data())));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeBoard(
  boardId: string,
  onData: (board: BoardRecord | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `boards/${boardId}`;
  return onSnapshot(
    doc(requireDb(), 'boards', boardId),
    (snap) => {
      onData(snap.exists() ? mapBoard(snap.id, snap.data()) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeBoardMembers(
  boardId: string,
  onData: (members: BoardMemberRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `boards/${boardId}/members`;
  const q = query(collection(requireDb(), 'boards', boardId, 'members'), limit(CONSTRAINTS.MEMBER_QUERY_LIMIT));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs
          .map((d) => mapMember(d.id, d.data()))
          .sort((a, b) => a.displayName.localeCompare(b.displayName))
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeBoardCards(
  boardId: string,
  onData: (cards: RetroCardRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `boards/${boardId}/cards`;
  const q = query(
    collection(requireDb(), 'boards', boardId, 'cards'),
    orderBy('createdAt', 'desc'),
    limit(CONSTRAINTS.CARD_QUERY_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapCard(d.id, d.data())));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeBoardVotes(
  boardId: string,
  onData: (votes: VoteRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `boards/${boardId}/votes`;
  const q = query(collection(requireDb(), 'boards', boardId, 'votes'), limit(CONSTRAINTS.VOTE_QUERY_LIMIT));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapVote(d.id, d.data())));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createRetroBoard(user: User, input: CreateBoardInput): Promise<string> {
  const boardId = makeSafeId('board', generateEntropy());
  const displayName = sanitizeDisplayName(user.displayName, user.email?.split('@')[0] ?? 'Host');
  const inviteCode = generateInviteCode();
  const batch = writeBatch(requireDb());

  batch.set(doc(requireDb(), 'boards', boardId), {
    title: input.title,
    sprint: input.sprint,
    hostId: user.uid,
    hostName: displayName,
    phase: 'reflect',
    maxVotesPerUser: input.maxVotesPerUser,
    allowAnonymous: input.allowAnonymous,
    isOpenForJoin: input.isOpenForJoin,
    inviteCode,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(requireDb(), 'boards', boardId, 'members', user.uid), {
    uid: user.uid,
    displayName,
    initials: deriveInitials(displayName),
    role: 'host',
    votesUsed: 0,
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(requireDb(), 'users', user.uid, 'boardRefs', boardId), {
    boardId,
    title: input.title,
    sprint: input.sprint,
    role: 'host',
    phase: 'reflect',
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return boardId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `boards/${boardId}`);
  }
}

export async function joinRetroBoard(user: User, boardId: string): Promise<BoardRecord> {
  const boardPath = `boards/${boardId}`;
  const displayName = sanitizeDisplayName(user.displayName, user.email?.split('@')[0] ?? 'Team Member');

  let boardSnap;
  try {
    boardSnap = await getDoc(doc(requireDb(), 'boards', boardId));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, boardPath);
  }

  if (!boardSnap.exists()) {
    throw new Error('No retrospective board was found with that ID.');
  }

  const board = mapBoard(boardSnap.id, boardSnap.data());
  const memberRef = doc(requireDb(), 'boards', boardId, 'members', user.uid);
  const memberSnap = await getDoc(memberRef).catch((error) => {
    handleFirestoreError(error, OperationType.GET, `${boardPath}/members/${user.uid}`);
  });

  if (memberSnap.exists()) {
    return board;
  }

  if (!board.isOpenForJoin) {
    throw new Error('This board is currently closed to new participants.');
  }
  if (board.phase === 'closed') {
    throw new Error('This retrospective has already been closed.');
  }

  const batch = writeBatch(requireDb());
  batch.set(memberRef, {
    uid: user.uid,
    displayName,
    initials: deriveInitials(displayName),
    role: 'member',
    votesUsed: 0,
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(requireDb(), 'users', user.uid, 'boardRefs', boardId), {
    boardId,
    title: board.title,
    sprint: board.sprint,
    role: 'member',
    phase: board.phase,
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return board;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${boardPath}/members/${user.uid}`);
  }
}

export async function updateBoardPhase(user: User, board: BoardRecord, nextPhase: BoardPhase): Promise<void> {
  const path = `boards/${board.id}`;
  const batch = writeBatch(requireDb());
  batch.update(doc(requireDb(), 'boards', board.id), {
    phase: nextPhase,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(requireDb(), 'users', user.uid, 'boardRefs', board.id), {
    title: board.title,
    sprint: board.sprint,
    phase: nextPhase,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBoardSettings(
  user: User,
  board: BoardRecord,
  updates: {
    title: string;
    sprint: string;
    maxVotesPerUser: number;
    allowAnonymous: boolean;
    isOpenForJoin: boolean;
  }
): Promise<void> {
  const path = `boards/${board.id}`;
  const batch = writeBatch(requireDb());
  batch.update(doc(requireDb(), 'boards', board.id), {
    title: updates.title,
    sprint: updates.sprint,
    maxVotesPerUser: updates.maxVotesPerUser,
    allowAnonymous: updates.allowAnonymous,
    isOpenForJoin: updates.isOpenForJoin,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(requireDb(), 'users', user.uid, 'boardRefs', board.id), {
    title: updates.title,
    sprint: updates.sprint,
    phase: board.phase,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBoard(user: User, boardId: string): Promise<void> {
  const batch = writeBatch(requireDb());
  batch.delete(doc(requireDb(), 'boards', boardId));
  batch.delete(doc(requireDb(), 'users', user.uid, 'boardRefs', boardId));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `boards/${boardId}`);
  }
}

export async function createRetroCard(params: {
  user: User;
  board: BoardRecord;
  draft: CardDraftInput;
  members: readonly BoardMemberRecord[];
  sourceCardId?: string;
}): Promise<string> {
  const { user, board, draft, members, sourceCardId = '' } = params;
  const cardId = makeSafeId('card', generateEntropy());
  const displayName = sanitizeDisplayName(user.displayName, user.email?.split('@')[0] ?? 'Team Member');
  const isAnonymous = draft.isAnonymous && board.allowAnonymous;
  const authorLabel = resolveAuthorLabel(isAnonymous, board.allowAnonymous, displayName);
  const owner = draft.ownerId ? members.find((m) => m.uid === draft.ownerId) : undefined;

  const path = `boards/${board.id}/cards/${cardId}`;
  try {
    await setDoc(doc(requireDb(), 'boards', board.id, 'cards', cardId), {
      boardId: board.id,
      column: draft.column,
      text: draft.text.trim().slice(0, CONSTRAINTS.CARD_TEXT_MAX),
      isAnonymous,
      authorId: user.uid,
      authorLabel,
      voteCount: 0,
      ownerId: owner ? owner.uid : '',
      ownerName: owner ? owner.displayName : '',
      dueDate: draft.dueDate ?? '',
      actionStatus: 'open',
      sourceCardId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return cardId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCardContent(params: {
  board: BoardRecord;
  card: RetroCardRecord;
  text: string;
  isAnonymous: boolean;
  displayName: string;
  column?: RetroColumnId;
}): Promise<void> {
  const { board, card, text, isAnonymous, displayName, column } = params;
  const finalAnon = isAnonymous && board.allowAnonymous;
  const path = `boards/${board.id}/cards/${card.id}`;
  try {
    await updateDoc(doc(requireDb(), 'boards', board.id, 'cards', card.id), {
      text: text.trim().slice(0, CONSTRAINTS.CARD_TEXT_MAX),
      column: column ?? card.column,
      isAnonymous: finalAnon,
      authorLabel: resolveAuthorLabel(finalAnon, board.allowAnonymous, displayName),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCardActionMeta(params: {
  boardId: string;
  cardId: string;
  ownerId: string;
  ownerName: string;
  dueDate: string;
  actionStatus: ActionStatus;
}): Promise<void> {
  const { boardId, cardId, ownerId, ownerName, dueDate, actionStatus } = params;
  const path = `boards/${boardId}/cards/${cardId}`;
  try {
    await updateDoc(doc(requireDb(), 'boards', boardId, 'cards', cardId), {
      ownerId,
      ownerName,
      dueDate,
      actionStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRetroCard(boardId: string, cardId: string): Promise<void> {
  const path = `boards/${boardId}/cards/${cardId}`;
  try {
    await deleteDoc(doc(requireDb(), 'boards', boardId, 'cards', cardId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addDotVote(params: {
  boardId: string;
  cardId: string;
  uid: string;
  dotIndex: number;
}): Promise<void> {
  const { boardId, cardId, uid, dotIndex } = params;
  const voteId = buildVoteDocId(cardId, uid, dotIndex);
  const batch = writeBatch(requireDb());

  batch.set(doc(requireDb(), 'boards', boardId, 'votes', voteId), {
    boardId,
    cardId,
    voterId: uid,
    dotIndex,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(requireDb(), 'boards', boardId, 'cards', cardId), {
    voteCount: increment(1),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(requireDb(), 'boards', boardId, 'members', uid), {
    votesUsed: increment(1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `boards/${boardId}/votes/${voteId}`);
  }
}

export async function removeDotVote(params: {
  boardId: string;
  cardId: string;
  uid: string;
  voteId: string;
}): Promise<void> {
  const { boardId, cardId, uid, voteId } = params;
  const batch = writeBatch(requireDb());

  batch.delete(doc(requireDb(), 'boards', boardId, 'votes', voteId));
  batch.update(doc(requireDb(), 'boards', boardId, 'cards', cardId), {
    voteCount: increment(-1),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(requireDb(), 'boards', boardId, 'members', uid), {
    votesUsed: increment(-1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `boards/${boardId}/votes/${voteId}`);
  }
}

export async function seedSampleCardsForBoard(user: User, board: BoardRecord): Promise<void> {
  const batch = writeBatch(requireDb());
  const displayName = sanitizeDisplayName(user.displayName, user.email?.split('@')[0] ?? 'Team Member');

  SAMPLE_SEED_TEMPLATES.forEach((tpl, idx) => {
    const cardId = makeSafeId('sample', `${Date.now().toString(36)}_${idx}`);
    const isAnon = tpl.isAnonymous && board.allowAnonymous;
    batch.set(doc(requireDb(), 'boards', board.id, 'cards', cardId), {
      boardId: board.id,
      column: tpl.column,
      text: tpl.text,
      isAnonymous: isAnon,
      authorId: user.uid,
      authorLabel: resolveAuthorLabel(isAnon, board.allowAnonymous, displayName),
      voteCount: 0,
      ownerId: '',
      ownerName: '',
      dueDate: '',
      actionStatus: 'open',
      sourceCardId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `boards/${board.id}/cards`);
  }
}

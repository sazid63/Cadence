import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Plus, UserPlus } from 'lucide-react';
import { BoardListDrawer } from './components/BoardListDrawer';
import { BoardSettingsModal, CreateBoardModal, JoinBoardModal } from './components/BoardModals';
import { BoardToolbar } from './components/BoardToolbar';
import { Header } from './components/Header';
import { LandingView } from './components/LandingView';
import { RetroColumn } from './components/RetroColumn';
import {
  buildVoteDocId,
  canAddVote,
  countUserVotesOnBoard,
  deriveInitials,
  exportBoardToMarkdown,
  filterAndSortCards,
  generateInviteCode,
  getNextDotIndex,
  makeSafeId,
  resolveAuthorLabel,
  sanitizeDisplayName,
} from './domain/boardLogic';
import { createInitialDemoState, DEMO_USER_UID } from './domain/demoData';
import {
  RETRO_COLUMNS,
  type ActionStatus,
  type AppMode,
  type BoardMemberRecord,
  type BoardPhase,
  type BoardRecord,
  type BoardRefRecord,
  type CardDraftInput,
  type CreateBoardInput,
  type RetroCardRecord,
  type RetroColumnId,
  type SortOrder,
  type VoteRecord,
} from './domain/types';
import { signInWithGoogle, signOutUser, upsertPrivateProfile } from './services/authService';
import { auth, formatReadableFirestoreError } from './services/firebase';
import {
  addDotVote,
  createRetroBoard,
  createRetroCard,
  deleteBoard,
  deleteRetroCard,
  joinRetroBoard,
  removeDotVote,
  seedSampleCardsForBoard,
  subscribeBoard,
  subscribeBoardCards,
  subscribeBoardMembers,
  subscribeBoardVotes,
  subscribeUserBoardRefs,
  updateBoardPhase,
  updateBoardSettings,
  updateCardActionMeta,
  updateCardContent,
} from './services/retroService';

function getUrlParam(name: string): string | null {
  try {
    return new URLSearchParams(window.location.search).get(name);
  } catch {
    return null;
  }
}

function setBoardUrlParam(boardId: string | null): void {
  try {
    const url = new URL(window.location.href);
    if (boardId) {
      url.searchParams.set('board', boardId);
    } else {
      url.searchParams.delete('board');
    }
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore history API restrictions in embedded frames
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(!auth);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [demoActive, setDemoActive] = useState<boolean>(() => getUrlParam('autostart') === '1');
  const [demoBoard, setDemoBoard] = useState<BoardRecord>(() => createInitialDemoState().board);
  const [demoMembers, setDemoMembers] = useState<BoardMemberRecord[]>(() => createInitialDemoState().members);
  const [demoCards, setDemoCards] = useState<RetroCardRecord[]>(() => createInitialDemoState().cards);
  const [demoVotes, setDemoVotes] = useState<VoteRecord[]>(() => createInitialDemoState().votes);

  const [boardRefs, setBoardRefs] = useState<BoardRefRecord[]>([]);
  const [activeBoardId, setActiveBoardId] = useState<string | null>(() => getUrlParam('board'));
  const [cloudBoard, setCloudBoard] = useState<BoardRecord | null>(null);
  const [cloudMembers, setCloudMembers] = useState<BoardMemberRecord[]>([]);
  const [cloudCards, setCloudCards] = useState<RetroCardRecord[]>([]);
  const [cloudVotes, setCloudVotes] = useState<VoteRecord[]>([]);
  const [boardLoading, setBoardLoading] = useState(false);

  const [bannerError, setBannerError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyCardId, setBusyCardId] = useState<string | null>(null);
  const [seedingSamples, setSeedingSamples] = useState(false);

  const [sortOrder, setSortOrder] = useState<SortOrder>('votes');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyUnassignedActions, setOnlyUnassignedActions] = useState(false);
  const [mobileColumn, setMobileColumn] = useState<RetroColumnId>('went_well');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  const mode: AppMode | null = user ? 'cloud' : demoActive ? 'demo' : null;
  const activeBoard = mode === 'cloud' ? cloudBoard : mode === 'demo' ? demoBoard : null;
  const members = mode === 'cloud' ? cloudMembers : mode === 'demo' ? demoMembers : [];
  const cards = mode === 'cloud' ? cloudCards : mode === 'demo' ? demoCards : [];
  const votes = mode === 'cloud' ? cloudVotes : mode === 'demo' ? demoVotes : [];
  const currentUserId = mode === 'cloud' ? user?.uid ?? '' : mode === 'demo' ? DEMO_USER_UID : '';
  const currentDisplayName =
    mode === 'cloud'
      ? sanitizeDisplayName(user?.displayName, user?.email?.split('@')[0] ?? 'Team Member')
      : 'Maya Chen';

  const showNotice = useCallback((msg: string): void => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const reportError = useCallback((err: unknown): void => {
    const raw = err instanceof Error ? err.message : String(err);
    setBannerError(formatReadableFirestoreError(raw));
  }, []);

  // Auth listener
  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setDemoActive(false);
        setAuthError(null);
        void upsertPrivateProfile(nextUser).catch((err) => {
          reportError(err);
        });
      }
    });
    return unsubscribe;
  }, [reportError]);

  // Subscribe to user's saved boards
  const userUid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !userUid) {
      setBoardRefs([]);
      return;
    }
    const unsub = subscribeUserBoardRefs(
      userUid,
      (refs) => {
        setBoardRefs(refs);
        setActiveBoardId((prev) => {
          if (prev) return prev;
          return refs.length > 0 ? refs[0].boardId : null;
        });
      },
      (err) => reportError(err)
    );
    return unsub;
  }, [authReady, userUid, reportError]);

  // Deep-link auto-join when authenticated and URL specifies ?board=<id>
  useEffect(() => {
    if (!authReady || !user || !activeBoardId) return;
    let cancelled = false;
    const ensureMember = async (): Promise<void> => {
      const alreadyListed = boardRefs.some((r) => r.boardId === activeBoardId);
      if (alreadyListed) return;
      try {
        await joinRetroBoard(user, activeBoardId);
      } catch (err) {
        if (!cancelled) {
          reportError(err);
        }
      }
    };
    void ensureMember();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, activeBoardId, boardRefs, reportError]);

  // Subscribe to active cloud board + subcollections
  const isListedMember = activeBoardId !== null && boardRefs.some((r) => r.boardId === activeBoardId);
  useEffect(() => {
    if (!authReady || !userUid || !activeBoardId || !isListedMember) {
      setCloudBoard(null);
      setCloudMembers([]);
      setCloudCards([]);
      setCloudVotes([]);
      setBoardLoading(false);
      return;
    }

    setBoardLoading(true);
    setBannerError(null);
    let boardLoaded = false;

    const unsubBoard = subscribeBoard(
      activeBoardId,
      (b) => {
        setCloudBoard(b);
        boardLoaded = true;
        setBoardLoading(false);
      },
      (err) => {
        setBoardLoading(false);
        reportError(err);
      }
    );
    const unsubMembers = subscribeBoardMembers(
      activeBoardId,
      (m) => setCloudMembers(m),
      (err) => reportError(err)
    );
    const unsubCards = subscribeBoardCards(
      activeBoardId,
      (c) => setCloudCards(c),
      (err) => reportError(err)
    );
    const unsubVotes = subscribeBoardVotes(
      activeBoardId,
      (v) => setCloudVotes(v),
      (err) => reportError(err)
    );

    const timer = window.setTimeout(() => {
      if (!boardLoaded) setBoardLoading(false);
    }, 3000);

    return () => {
      window.clearTimeout(timer);
      unsubBoard();
      unsubMembers();
      unsubCards();
      unsubVotes();
    };
  }, [authReady, userUid, activeBoardId, isListedMember, reportError]);

  const userVotesUsed = useMemo(() => {
    const member = members.find((m) => m.uid === currentUserId);
    if (member) return member.votesUsed;
    return countUserVotesOnBoard(votes, currentUserId);
  }, [members, currentUserId, votes]);

  const isHost = activeBoard !== null && activeBoard.hostId === currentUserId;
  const canVoteAny =
    activeBoard !== null && activeBoard.phase !== 'closed' && userVotesUsed < activeBoard.maxVotesPerUser;

  const columnCardsMap = useMemo(() => {
    return {
      went_well: filterAndSortCards(cards, 'went_well', searchQuery, sortOrder, false),
      needs_improvement: filterAndSortCards(cards, 'needs_improvement', searchQuery, sortOrder, false),
      action_items: filterAndSortCards(cards, 'action_items', searchQuery, sortOrder, onlyUnassignedActions),
    };
  }, [cards, searchQuery, sortOrder, onlyUnassignedActions]);

  const drawerBoardRefs: readonly BoardRefRecord[] = useMemo(() => {
    if (mode === 'cloud') return boardRefs;
    if (mode === 'demo') {
      return [
        {
          boardId: demoBoard.id,
          title: demoBoard.title,
          sprint: demoBoard.sprint,
          role: 'host',
          phase: demoBoard.phase,
          joinedAtMs: demoBoard.createdAtMs,
          updatedAtMs: demoBoard.updatedAtMs,
        },
      ];
    }
    return [];
  }, [mode, boardRefs, demoBoard]);

  // --- Auth handlers ---
  const handleSignIn = async (): Promise<void> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In did not complete.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in popup was closed before completing.');
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async (): Promise<void> => {
    setAuthBusy(true);
    try {
      await signOutUser();
      setActiveBoardId(null);
      setBoardUrlParam(null);
      setBannerError(null);
    } catch (err) {
      reportError(err);
    } finally {
      setAuthBusy(false);
    }
  };

  // --- Board actions ---
  const handleCreateBoard = async (input: CreateBoardInput): Promise<void> => {
    if (mode === 'cloud' && user) {
      const newId = await createRetroBoard(user, input);
      setActiveBoardId(newId);
      setBoardUrlParam(newId);
      showNotice(`Created "${input.title}"`);
      return;
    }

    const now = Date.now();
    const newBoard: BoardRecord = {
      id: makeSafeId('demo', now.toString(36)),
      title: input.title,
      sprint: input.sprint,
      hostId: DEMO_USER_UID,
      hostName: 'Maya Chen',
      phase: 'reflect',
      maxVotesPerUser: input.maxVotesPerUser,
      allowAnonymous: input.allowAnonymous,
      isOpenForJoin: input.isOpenForJoin,
      inviteCode: generateInviteCode(),
      createdAtMs: now,
      updatedAtMs: now,
    };
    setDemoBoard(newBoard);
    setDemoMembers([
      {
        uid: DEMO_USER_UID,
        displayName: 'Maya Chen',
        initials: deriveInitials('Maya Chen'),
        role: 'host',
        votesUsed: 0,
        joinedAtMs: now,
        updatedAtMs: now,
      },
      {
        uid: 'demo_user_alex',
        displayName: 'Alex Rivera',
        initials: 'AR',
        role: 'member',
        votesUsed: 0,
        joinedAtMs: now,
        updatedAtMs: now,
      },
    ]);
    setDemoCards([]);
    setDemoVotes([]);
    showNotice(`Created "${input.title}" (preview mode)`);
  };

  const handleJoinBoard = async (boardId: string): Promise<void> => {
    if (!user) return;
    const joined = await joinRetroBoard(user, boardId);
    setActiveBoardId(joined.id);
    setBoardUrlParam(joined.id);
    showNotice(`Joined "${joined.title}"`);
  };

  const handlePhaseChange = async (phase: BoardPhase): Promise<void> => {
    if (!activeBoard || !isHost) return;
    if (mode === 'cloud' && user) {
      try {
        await updateBoardPhase(user, activeBoard, phase);
      } catch (err) {
        reportError(err);
      }
      return;
    }
    setDemoBoard((prev) => ({ ...prev, phase, updatedAtMs: Date.now() }));
  };

  const handleSaveSettings = async (updates: CreateBoardInput): Promise<void> => {
    if (!activeBoard || !isHost) return;
    if (mode === 'cloud' && user) {
      await updateBoardSettings(user, activeBoard, updates);
      showNotice('Board settings saved');
      return;
    }
    setDemoBoard((prev) => ({
      ...prev,
      ...updates,
      updatedAtMs: Date.now(),
    }));
    showNotice('Board settings updated (preview mode)');
  };

  const handleDeleteBoard = async (): Promise<void> => {
    if (!activeBoard || !isHost) return;
    if (mode === 'cloud' && user) {
      try {
        await deleteBoard(user, activeBoard.id);
        setSettingsModalOpen(false);
        setActiveBoardId(null);
        setBoardUrlParam(null);
        showNotice('Board deleted');
      } catch (err) {
        reportError(err);
      }
      return;
    }
    const fresh = createInitialDemoState();
    setDemoBoard(fresh.board);
    setDemoMembers(fresh.members);
    setDemoCards(fresh.cards);
    setDemoVotes(fresh.votes);
    setSettingsModalOpen(false);
    showNotice('Preview board reset');
  };

  // --- Card actions ---
  const handleCreateCard = async (draft: CardDraftInput, sourceCardId = ''): Promise<void> => {
    if (!activeBoard) return;
    if (mode === 'cloud' && user) {
      await createRetroCard({ user, board: activeBoard, draft, members, sourceCardId });
      return;
    }

    const now = Date.now();
    const isAnon = draft.isAnonymous && activeBoard.allowAnonymous;
    const owner = draft.ownerId ? demoMembers.find((m) => m.uid === draft.ownerId) : undefined;
    const newCard: RetroCardRecord = {
      id: makeSafeId('demo_card', `${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`),
      boardId: activeBoard.id,
      column: draft.column,
      text: draft.text.trim(),
      isAnonymous: isAnon,
      authorId: currentUserId,
      authorLabel: resolveAuthorLabel(isAnon, activeBoard.allowAnonymous, currentDisplayName),
      voteCount: 0,
      ownerId: owner ? owner.uid : '',
      ownerName: owner ? owner.displayName : '',
      dueDate: draft.dueDate ?? '',
      actionStatus: 'open',
      sourceCardId,
      createdAtMs: now,
      updatedAtMs: now,
    };
    setDemoCards((prev) => [newCard, ...prev]);
  };

  const handleEditCard = async (card: RetroCardRecord, text: string, isAnonymous: boolean): Promise<void> => {
    if (!activeBoard) return;
    setBusyCardId(card.id);
    try {
      if (mode === 'cloud') {
        await updateCardContent({
          board: activeBoard,
          card,
          text,
          isAnonymous,
          displayName: currentDisplayName,
        });
      } else {
        const finalAnon = isAnonymous && activeBoard.allowAnonymous;
        setDemoCards((prev) =>
          prev.map((c) =>
            c.id === card.id
              ? {
                  ...c,
                  text,
                  isAnonymous: finalAnon,
                  authorLabel: resolveAuthorLabel(finalAnon, activeBoard.allowAnonymous, currentDisplayName),
                  updatedAtMs: Date.now(),
                }
              : c
          )
        );
      }
    } catch (err) {
      reportError(err);
    } finally {
      setBusyCardId(null);
    }
  };

  const handleDeleteCard = async (card: RetroCardRecord): Promise<void> => {
    if (!activeBoard) return;
    setBusyCardId(card.id);
    try {
      if (mode === 'cloud') {
        await deleteRetroCard(activeBoard.id, card.id);
      } else {
        const removedVotesForUser = demoVotes.filter((v) => v.cardId === card.id && v.voterId === currentUserId).length;
        setDemoCards((prev) => prev.filter((c) => c.id !== card.id));
        setDemoVotes((prev) => prev.filter((v) => v.cardId !== card.id));
        if (removedVotesForUser > 0) {
          setDemoMembers((prev) =>
            prev.map((m) =>
              m.uid === currentUserId
                ? { ...m, votesUsed: Math.max(0, m.votesUsed - removedVotesForUser) }
                : m
            )
          );
        }
      }
    } catch (err) {
      reportError(err);
    } finally {
      setBusyCardId(null);
    }
  };

  const handleUpdateAction = async (
    card: RetroCardRecord,
    updates: { ownerId: string; ownerName: string; dueDate: string; actionStatus: ActionStatus }
  ): Promise<void> => {
    if (!activeBoard) return;
    setBusyCardId(card.id);
    try {
      if (mode === 'cloud') {
        await updateCardActionMeta({
          boardId: activeBoard.id,
          cardId: card.id,
          ...updates,
        });
      } else {
        setDemoCards((prev) =>
          prev.map((c) =>
            c.id === card.id
              ? {
                  ...c,
                  ...updates,
                  updatedAtMs: Date.now(),
                }
              : c
          )
        );
      }
    } catch (err) {
      reportError(err);
    } finally {
      setBusyCardId(null);
    }
  };

  const handleConvertToAction = async (card: RetroCardRecord): Promise<void> => {
    if (!activeBoard) return;
    setBusyCardId(card.id);
    try {
      await handleCreateCard(
        {
          column: 'action_items',
          text: card.text,
          isAnonymous: false,
        },
        card.id
      );
      setMobileColumn('action_items');
      showNotice('Added to Action Items');
    } catch (err) {
      reportError(err);
    } finally {
      setBusyCardId(null);
    }
  };

  // --- Dot voting ---
  const handleAddDot = (card: RetroCardRecord): void => {
    if (!activeBoard) return;
    const nextDotIndex = getNextDotIndex(votes, card.id, currentUserId);
    if (
      !canAddVote({
        phase: activeBoard.phase,
        maxVotesPerUser: activeBoard.maxVotesPerUser,
        userVotesUsed,
        nextDotIndex,
      }) ||
      nextDotIndex === null
    ) {
      return;
    }

    if (mode === 'cloud') {
      setBusyCardId(card.id);
      void addDotVote({
        boardId: activeBoard.id,
        cardId: card.id,
        uid: currentUserId,
        dotIndex: nextDotIndex,
      })
        .catch((err) => reportError(err))
        .finally(() => setBusyCardId(null));
      return;
    }

    const voteId = buildVoteDocId(card.id, currentUserId, nextDotIndex);
    setDemoVotes((prev) => [
      ...prev,
      {
        id: voteId,
        boardId: activeBoard.id,
        cardId: card.id,
        voterId: currentUserId,
        dotIndex: nextDotIndex,
        createdAtMs: Date.now(),
      },
    ]);
    setDemoCards((prev) =>
      prev.map((c) => (c.id === card.id ? { ...c, voteCount: c.voteCount + 1, updatedAtMs: Date.now() } : c))
    );
    setDemoMembers((prev) =>
      prev.map((m) => (m.uid === currentUserId ? { ...m, votesUsed: m.votesUsed + 1, updatedAtMs: Date.now() } : m))
    );
  };

  const handleRemoveDot = (card: RetroCardRecord, vote: VoteRecord): void => {
    if (!activeBoard) return;
    if (mode === 'cloud') {
      setBusyCardId(card.id);
      void removeDotVote({
        boardId: activeBoard.id,
        cardId: card.id,
        uid: currentUserId,
        voteId: vote.id,
      })
        .catch((err) => reportError(err))
        .finally(() => setBusyCardId(null));
      return;
    }

    setDemoVotes((prev) => prev.filter((v) => v.id !== vote.id));
    setDemoCards((prev) =>
      prev.map((c) =>
        c.id === card.id ? { ...c, voteCount: Math.max(0, c.voteCount - 1), updatedAtMs: Date.now() } : c
      )
    );
    setDemoMembers((prev) =>
      prev.map((m) =>
        m.uid === currentUserId ? { ...m, votesUsed: Math.max(0, m.votesUsed - 1), updatedAtMs: Date.now() } : m
      )
    );
  };

  const handleSeedSamples = async (): Promise<void> => {
    if (!activeBoard || !user || mode !== 'cloud') return;
    setSeedingSamples(true);
    try {
      await seedSampleCardsForBoard(user, activeBoard);
      showNotice('Added starter cards');
    } catch (err) {
      reportError(err);
    } finally {
      setSeedingSamples(false);
    }
  };

  const handleCopyShareLink = async (): Promise<void> => {
    if (!activeBoard) return;
    const shareUrl = `${window.location.origin}/?board=${activeBoard.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showNotice('Share link copied to clipboard');
    } catch {
      showNotice(`Board ID: ${activeBoard.id}`);
    }
  };

  const handleExportMarkdown = (): void => {
    if (!activeBoard) return;
    const markdown = exportBoardToMarkdown(activeBoard, cards);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${activeBoard.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'retro'}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showNotice('Exported retrospective as Markdown');
  };

  // --- Render loading gate ---
  if (!authReady && !demoActive) {
    return (
      <div className="min-h-screen bg-[#f5f6f8] flex items-center justify-center">
        <p className="text-sm text-[#6b7280]">Loading Cadence...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f6f8] flex flex-col">
      <Header
        mode={mode}
        userName={user ? currentDisplayName : null}
        userPhotoUrl={user?.photoURL ?? null}
        cloudEnabled={Boolean(auth)}
        authBusy={authBusy}
        onBrandClick={() => {
          if (mode === 'demo' && !user) {
            setDemoActive(false);
          } else {
            setDrawerOpen(false);
          }
        }}
        onOpenBoards={() => setDrawerOpen(true)}
        onOpenCreate={() => setCreateModalOpen(true)}
        onOpenJoin={() => setJoinModalOpen(true)}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
      />

      {mode === null ? (
        <LandingView
          cloudEnabled={Boolean(auth)}
          authBusy={authBusy}
          authError={authError}
          onSignIn={() => void handleSignIn()}
          onStartDemo={() => setDemoActive(true)}
        />
      ) : (
        <main className="flex-1 flex flex-col">
          {bannerError ? (
            <div role="alert" className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-4">
              <div className="flex items-center justify-between gap-4 bg-white border border-[#fecaca] rounded-lg px-4 py-2.5 text-sm text-[#b91c1c]">
                <span>{bannerError}</span>
                <button
                  type="button"
                  onClick={() => setBannerError(null)}
                  className="text-xs font-medium underline whitespace-nowrap cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ) : null}

          {activeBoard ? (
            <>
              <BoardToolbar
                mode={mode}
                board={activeBoard}
                cards={cards}
                members={members}
                currentUserVotesUsed={userVotesUsed}
                isHost={isHost}
                sortOrder={sortOrder}
                searchQuery={searchQuery}
                onPhaseChange={(p) => void handlePhaseChange(p)}
                onSortChange={setSortOrder}
                onSearchChange={setSearchQuery}
                onOpenSettings={() => setSettingsModalOpen(true)}
                onOpenBoards={() => setDrawerOpen(true)}
                onExportMarkdown={handleExportMarkdown}
                onCopyShareLink={handleCopyShareLink}
              />

              {/* Mobile column tabs (hidden on desktop) */}
              <div className="lg:hidden px-4 pt-4">
                <div role="tablist" aria-label="Retrospective columns" className="grid grid-cols-3 gap-1 p-1 bg-[#e8ebf0] rounded-lg">
                  {RETRO_COLUMNS.map((col) => {
                    const active = mobileColumn === col.id;
                    const count = columnCardsMap[col.id].length;
                    return (
                      <button
                        key={col.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setMobileColumn(col.id)}
                        className={`px-2 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                          active ? 'bg-white text-[#111827] shadow-xs' : 'text-[#4b5563]'
                        }`}
                      >
                        {col.shortTitle} <span className="font-mono text-[11px] text-[#6b7280] tabular-nums">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Main 3-column board */}
              <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 flex-1">
                {activeBoard.phase === 'closed' ? (
                  <div className="mb-5 px-4 py-3 bg-white border border-[#e2e6ec] rounded-xl text-xs text-[#4b5563]">
                    This retrospective is closed and archived. Export the summary above or create a new board for your next sprint.
                  </div>
                ) : null}

                {mode === 'cloud' && cards.length === 0 && activeBoard.phase !== 'closed' ? (
                  <div className="mb-5 px-4 py-3 bg-white border border-[#e2e6ec] rounded-xl flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[#4b5563]">
                      Share the link with your team to collect cards live, or load starter prompts to try the workflow.
                    </p>
                    <button
                      type="button"
                      disabled={seedingSamples}
                      onClick={() => void handleSeedSamples()}
                      className="text-xs font-medium text-[#1d4ed8] hover:underline whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      {seedingSamples ? 'Adding starter cards...' : 'Load starter cards'}
                    </button>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                  {RETRO_COLUMNS.map((col) => (
                    <div
                      key={col.id}
                      className={mobileColumn === col.id ? 'block' : 'hidden lg:block'}
                    >
                      <RetroColumn
                        board={activeBoard}
                        column={col}
                        cards={columnCardsMap[col.id]}
                        members={members}
                        votes={votes}
                        currentUserId={currentUserId}
                        isHost={isHost}
                        canAddDot={canVoteAny}
                        busyCardId={busyCardId}
                        onlyUnassigned={col.id === 'action_items' ? onlyUnassignedActions : false}
                        onToggleOnlyUnassigned={
                          col.id === 'action_items'
                            ? () => setOnlyUnassignedActions((v) => !v)
                            : undefined
                        }
                        onCreateCard={(draft) => handleCreateCard(draft)}
                        onAddDot={handleAddDot}
                        onRemoveDot={handleRemoveDot}
                        onEditCard={handleEditCard}
                        onDeleteCard={handleDeleteCard}
                        onUpdateAction={handleUpdateAction}
                        onConvertToAction={handleConvertToAction}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : boardLoading ? (
            <div className="flex-1 flex items-center justify-center p-12">
              <p className="text-sm text-[#6b7280]">Loading board...</p>
            </div>
          ) : (
            <div className="flex-1 max-w-lg mx-auto px-6 py-20 text-center space-y-5">
              <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
                Start your first retrospective
              </h1>
              <p className="text-sm text-[#4b5563] leading-relaxed">
                Create a live board with Went Well, Needs Improvement, and Action Items columns, or join a session your teammate shared.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1d4ed8] rounded-lg hover:bg-[#1e40af] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>New retrospective</span>
                </button>
                <button
                  type="button"
                  onClick={() => setJoinModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#111827] bg-white border border-[#cdd4de] rounded-lg hover:bg-[#f0f2f5] transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Join with link</span>
                </button>
              </div>
            </div>
          )}
        </main>
      )}

      {/* Subtle toast notification */}
      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 bg-[#111827] text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-md text-center sm:text-left"
        >
          {notice}
        </div>
      ) : null}

      {/* Drawers & modals */}
      {drawerOpen && mode !== null ? (
        <BoardListDrawer
          mode={mode}
          boardRefs={drawerBoardRefs}
          activeBoardId={activeBoard?.id ?? null}
          onClose={() => setDrawerOpen(false)}
          onSelectBoard={(id) => {
            if (mode === 'cloud') {
              setActiveBoardId(id);
              setBoardUrlParam(id);
            }
          }}
          onOpenCreate={() => setCreateModalOpen(true)}
          onOpenJoin={() => setJoinModalOpen(true)}
        />
      ) : null}

      {createModalOpen ? (
        <CreateBoardModal
          onClose={() => setCreateModalOpen(false)}
          onCreate={handleCreateBoard}
        />
      ) : null}

      {joinModalOpen && mode === 'cloud' ? (
        <JoinBoardModal
          onClose={() => setJoinModalOpen(false)}
          onJoin={handleJoinBoard}
        />
      ) : null}

      {settingsModalOpen && activeBoard ? (
        <BoardSettingsModal
          board={activeBoard}
          onClose={() => setSettingsModalOpen(false)}
          onSave={handleSaveSettings}
          onDelete={handleDeleteBoard}
        />
      ) : null}
    </div>
  );
}

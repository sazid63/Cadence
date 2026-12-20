# Security Specification — Cadence Retrospective Board

## 1. Data Invariants

1. **Email PII Isolation**: Email addresses live exclusively at `/users/{userId}/private/profile` and are readable/writable only by `request.auth.uid == userId`. Board, member, card, and vote documents never contain email fields.
2. **Master Gate Membership**: Access to `/boards/{boardId}/members`, `/boards/{boardId}/cards`, and `/boards/{boardId}/votes` requires verified authentication AND membership in `/boards/{boardId}/members/{request.auth.uid}`.
3. **Anonymous Card Integrity**: When a card sets `isAnonymous: true`, `authorLabel` must strictly equal `'Anonymous'`.
4. **Atomic Dot-Voting**: Every vote create/delete must occur atomically alongside a `+1`/`-1` update to `cards/{cardId}.voteCount` and `members/{uid}.votesUsed`, and `votesUsed` can never exceed `boards/{boardId}.maxVotesPerUser`.
5. **Terminal State Locking**: Once a board transitions to `phase: 'closed'`, neither the board nor its cards nor its votes may be mutated or deleted.
6. **Verified Accounts Only**: All authenticated writes require `request.auth.token.email_verified == true`.
7. **Immutable Ownership & Timestamps**: `hostId`, `authorId`, `voterId`, `boardId`, and `createdAt`/`joinedAt` are immutable after creation; timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unverified Email Spoof**: Signed-in user with `email_verified: false` creating a board → `PERMISSION_DENIED`.
2. **Shadow Field Injection on Card Create**: Card payload containing an extra `"isAdmin": true` key → `PERMISSION_DENIED`.
3. **Identity Spoofing on Card Create**: User A submits card with `authorId: "userB"` → `PERMISSION_DENIED`.
4. **Anonymous Label Leak**: Card with `isAnonymous: true` and `authorLabel: "Alice"` → `PERMISSION_DENIED`.
5. **Role Self-Promotion on Join**: Teammate joining an open board sets `role: "host"` → `PERMISSION_DENIED`.
6. **Non-Member Card Read/List**: Signed-in non-member lists `/boards/{boardId}/cards` → `PERMISSION_DENIED`.
7. **PII Cross-User Read**: User B reads `/users/userA/private/profile` → `PERMISSION_DENIED`.
8. **Blanket Board List Scraping**: User lists `/boards` without scoping `where('hostId', '==', uid)` → `PERMISSION_DENIED`.
9. **Vote Budget Overflow**: Member with `maxVotesPerUser: 5` submits a 6th dot-vote → `PERMISSION_DENIED`.
10. **Desynced Vote Write**: User creates a vote document without atomically incrementing `card.voteCount` and `member.votesUsed` → `PERMISSION_DENIED`.
11. **Closed Board Mutation**: Member edits a card or adds a vote when `board.phase == 'closed'` → `PERMISSION_DENIED`.
12. **Resource Poisoning / Invalid ID**: Create request using a 1,500-char card text or malformed document ID containing spaces/`$` → `PERMISSION_DENIED`.

## 3. Red Team Audit Notes

- All `allow update` blocks begin with `isValid[Entity](incoming())`.
- All `allow update` blocks use named action branches with `affectedKeys().hasOnly(...)`.
- No `allow list` block delegates filtering to the client.
- All string checks include explicit `.size()` boundaries.
- Evaluation order strictly checks authentication → static validation → DB reads (`get`/`exists`).

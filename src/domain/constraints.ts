/**
 * Verbatim validation constants synchronized with firebase-blueprint.json
 * and firestore.rules.
 */
export const CONSTRAINTS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MIN: 1,
  ID_MAX: 128,
  DATE_PATTERN: /^$|^\d{4}-\d{2}-\d{2}$/,
  DATE_MAX: 10,
  INVITE_CODE_PATTERN: /^[A-Z0-9]{6,12}$/,
  INVITE_CODE_MIN: 6,
  INVITE_CODE_MAX: 12,
  BOARD_TITLE_MIN: 1,
  BOARD_TITLE_MAX: 100,
  SPRINT_MIN: 0,
  SPRINT_MAX: 40,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 80,
  INITIALS_MIN: 1,
  INITIALS_MAX: 4,
  EMAIL_MIN: 3,
  EMAIL_MAX: 254,
  PHOTO_URL_MAX: 500,
  CARD_TEXT_MIN: 1,
  CARD_TEXT_MAX: 600,
  MAX_VOTES_MIN: 1,
  MAX_VOTES_MAX: 20,
  VOTE_COUNT_MAX: 1000,
  DEFAULT_MAX_VOTES: 5,
  BOARD_QUERY_LIMIT: 50,
  CARD_QUERY_LIMIT: 200,
  VOTE_QUERY_LIMIT: 500,
  MEMBER_QUERY_LIMIT: 100,
} as const;

export const ANONYMOUS_AUTHOR_LABEL = 'Anonymous' as const;

export const VIEWER_STATE = {
  BLOCKING: "blocking",
  FOLLOWING: "following",
} as const;

export const BSKY_USER_MATCH_TYPE = {
  HANDLE: "handle",
  DISPLAY_NAME: "display_name",
  DESCRIPTION: "description",
  NONE: "none",
} as const;

export const FILTER_TYPE = {
  HANDLE: "handle",
  DISPLAY_NAME: "display_name",
  DESCRIPTION: "description",
  FOLLOWING: "following",
  AVATAR_NOT_SIMILAR: "avatar_not_similar",
} as const;

export const FILTER_TYPE_LABEL_AND_COLOR = {
  [FILTER_TYPE.HANDLE]: {
    label: "Same handle name",
    color: "info",
  },
  [FILTER_TYPE.DISPLAY_NAME]: {
    label: "Same display name",
    color: "warning",
  },
  [FILTER_TYPE.DESCRIPTION]: {
    label: "Handle in description",
    color: "secondary",
  },
  [FILTER_TYPE.FOLLOWING]: {
    label: "Followed users",
    color: "success",
  },
  [FILTER_TYPE.AVATAR_NOT_SIMILAR]: {
    label: "Avatar not similar",
    color: "danger",
  },
} as const;

export const AUTH_FACTOR_TOKEN_REQUIRED_ERROR_MESSAGE =
  "AuthFactorTokenRequiredError";

export const INVALID_IDENTIFIER_OR_PASSWORD_ERROR_MESSAGE =
  "Invalid identifier or password";

export const RATE_LIMIT_ERROR_MESSAGE = "Rate limit";

export const BSKY_DOMAIN = "bsky.social";

export const BSKY_PROFILE_LABEL = {
  IMPERSONATION: "impersonation",
} as const;

export const AVATAR_SIMILARITY_SCORE_THRESHOLD = 0.6;

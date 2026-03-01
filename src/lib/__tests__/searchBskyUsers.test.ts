import type { AppBskyActorDefs } from "@atproto/api";
import type { CrawledUserInfo } from "../../types";
import { searchBskyUser } from "../searchBskyUsers";
import { BSKY_USER_MATCH_TYPE, BSKY_PROFILE_LABEL } from "../constants";

const mockSearchUser = jest.fn();

const mockClient = {
  searchUser: mockSearchUser,
} as unknown as Parameters<typeof searchBskyUser>[0]["client"];

const mockUserData = (
  overrides?: Partial<CrawledUserInfo>,
): CrawledUserInfo => ({
  accountName: "testuser",
  displayName: "Test User",
  bskyHandleInDescription: "",
  originalAvatar: "",
  originalAvatarDataUrl: "",
  originalProfileLink: "",
  accountNameRemoveUnderscore: "testuser",
  accountNameReplaceUnderscore: "testuser",
  ...overrides,
});

const mockProfile = (
  overrides?: Partial<AppBskyActorDefs.ProfileView>,
): AppBskyActorDefs.ProfileView => ({
  did: "did:plc:test",
  handle: "testuser.bsky.social",
  displayName: "Test User",
  avatar: "",
  description: "",
  indexedAt: "",
  labels: [],
  ...overrides,
});

describe("searchBskyUser", () => {
  beforeEach(() => {
    mockSearchUser.mockReset();
  });

  it("should return matching profile when handle matches", async () => {
    const profile = mockProfile();
    mockSearchUser.mockResolvedValue([profile]);

    const result = await searchBskyUser({
      client: mockClient,
      userData: mockUserData(),
    });

    expect(result).not.toBeNull();
    expect(result!.bskyProfile).toBe(profile);
    expect(result!.matchType).toBe(BSKY_USER_MATCH_TYPE.HANDLE);
  });

  it("should return null when no matching users found", async () => {
    const profile = mockProfile({
      handle: "completely-different.bsky.social",
      displayName: "Completely Different",
    });
    mockSearchUser.mockResolvedValue([profile]);

    const result = await searchBskyUser({
      client: mockClient,
      userData: mockUserData({ accountName: "nomatch", displayName: "No Match" }),
    });

    expect(result).toBeNull();
  });

  it("should skip impersonation users", async () => {
    const impersonator = mockProfile({
      labels: [
        {
          val: BSKY_PROFILE_LABEL.IMPERSONATION,
          src: "did:plc:mod",
          uri: "at://did:plc:mod/app.bsky.feed.post/123",
          cts: new Date().toISOString(),
        },
      ],
    });
    const realUser = mockProfile({
      did: "did:plc:real",
      handle: "testuser.bsky.social",
    });
    mockSearchUser.mockResolvedValue([impersonator, realUser]);

    const result = await searchBskyUser({
      client: mockClient,
      userData: mockUserData(),
    });

    expect(result).not.toBeNull();
    expect(result!.bskyProfile.did).toBe("did:plc:real");
  });

  it("should skip single-symbol search terms", async () => {
    mockSearchUser.mockResolvedValue([]);

    await searchBskyUser({
      client: mockClient,
      userData: mockUserData({ accountName: "@", displayName: "#" }),
    });

    expect(mockSearchUser).not.toHaveBeenCalled();
  });

  it("should try bskyHandleInDescription as search term", async () => {
    const profile = mockProfile({ handle: "bskyhandle.bsky.social" });
    mockSearchUser.mockResolvedValue([profile]);

    const result = await searchBskyUser({
      client: mockClient,
      userData: mockUserData({
        accountName: "xuser",
        bskyHandleInDescription: "bskyhandle",
        displayName: "X User",
      }),
    });

    expect(result).not.toBeNull();
    expect(result!.matchType).toBe(BSKY_USER_MATCH_TYPE.DESCRIPTION);
  });

  it("should deduplicate search terms", async () => {
    mockSearchUser.mockResolvedValue([]);

    await searchBskyUser({
      client: mockClient,
      userData: mockUserData({
        accountName: "same",
        displayName: "same",
        bskyHandleInDescription: "",
      }),
    });

    expect(mockSearchUser).toHaveBeenCalledTimes(1);
  });

  it("should handle API errors gracefully and continue searching", async () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation();
    mockSearchUser
      .mockRejectedValueOnce(new Error("API error"))
      .mockResolvedValueOnce([
        mockProfile({ handle: "testuser.bsky.social", displayName: "Test User" }),
      ]);

    const result = await searchBskyUser({
      client: mockClient,
      userData: mockUserData({
        accountName: "first",
        displayName: "testuser",
      }),
    });

    expect(result).not.toBeNull();
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});

import type { AppBskyActorDefs } from "@atproto/api";
import { BskyMobileClient } from "../bskyClient";

const mockSearchActors = jest.fn();
const mockFollow = jest.fn();
const mockDeleteFollow = jest.fn();

const mockAgent = {
  searchActors: mockSearchActors,
  follow: mockFollow,
  deleteFollow: mockDeleteFollow,
} as unknown as ConstructorParameters<typeof BskyMobileClient>[0];

const mockProfile = (
  overrides?: Partial<AppBskyActorDefs.ProfileView>,
): AppBskyActorDefs.ProfileView => ({
  did: "did:plc:test123",
  handle: "testuser.bsky.social",
  displayName: "Test User",
  avatar: "",
  description: "",
  indexedAt: "",
  labels: [],
  ...overrides,
});

describe("BskyMobileClient", () => {
  let client: BskyMobileClient;

  beforeEach(() => {
    client = new BskyMobileClient(mockAgent);
    mockSearchActors.mockReset();
    mockFollow.mockReset();
    mockDeleteFollow.mockReset();
  });

  describe("searchUser", () => {
    it("should convert term parameter to q for searchActors", async () => {
      const profiles = [mockProfile()];
      mockSearchActors.mockResolvedValue({ data: { actors: profiles } });

      await client.searchUser({ term: "testuser", limit: 3 });

      expect(mockSearchActors).toHaveBeenCalledWith({
        q: "testuser",
        limit: 3,
      });
    });

    it("should return result.data.actors", async () => {
      const profiles = [
        mockProfile({ did: "did:plc:a" }),
        mockProfile({ did: "did:plc:b" }),
      ];
      mockSearchActors.mockResolvedValue({ data: { actors: profiles } });

      const result = await client.searchUser({ term: "test", limit: 5 });

      expect(result).toBe(profiles);
      expect(result).toHaveLength(2);
    });

    it("should return empty array when no actors found", async () => {
      mockSearchActors.mockResolvedValue({ data: { actors: [] } });

      const result = await client.searchUser({ term: "nonexistent", limit: 3 });

      expect(result).toEqual([]);
    });

    it("should propagate API errors", async () => {
      mockSearchActors.mockRejectedValue(new Error("Rate limit exceeded"));

      await expect(
        client.searchUser({ term: "test", limit: 3 }),
      ).rejects.toThrow("Rate limit exceeded");
    });
  });

  describe("follow", () => {
    it("should call agent.follow with the correct DID", async () => {
      const expectedResult = { uri: "at://did:plc:test/app.bsky.graph.follow/abc" };
      mockFollow.mockResolvedValue(expectedResult);

      const result = await client.follow("did:plc:target");

      expect(mockFollow).toHaveBeenCalledWith("did:plc:target");
      expect(result).toBe(expectedResult);
    });
  });

  describe("unfollow", () => {
    it("should call agent.deleteFollow with the correct URI", async () => {
      const followUri = "at://did:plc:me/app.bsky.graph.follow/abc";
      mockDeleteFollow.mockResolvedValue(undefined);

      await client.unfollow(followUri);

      expect(mockDeleteFollow).toHaveBeenCalledWith(followUri);
    });
  });

  describe("createAgent", () => {
    it("should throw 'Not implemented' error (Phase 2)", async () => {
      await expect(
        BskyMobileClient.createAgent({
          identifier: "user",
          password: "pass",
          service: "https://bsky.social",
        }),
      ).rejects.toThrow("Not implemented — Phase 2");
    });
  });

  describe("restoreSession", () => {
    it("should throw 'Not implemented' error (Phase 2)", async () => {
      await expect(BskyMobileClient.restoreSession()).rejects.toThrow(
        "Not implemented — Phase 2",
      );
    });
  });
});

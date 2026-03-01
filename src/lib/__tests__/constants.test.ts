import {
  BSKY_USER_MATCH_TYPE,
  FILTER_TYPE,
  FILTER_TYPE_LABEL_AND_COLOR,
  BSKY_DOMAIN,
  BSKY_PROFILE_LABEL,
  VIEWER_STATE,
} from "../constants";

describe("constants", () => {
  describe("BSKY_USER_MATCH_TYPE", () => {
    it("should have all required match types", () => {
      expect(BSKY_USER_MATCH_TYPE.HANDLE).toBe("handle");
      expect(BSKY_USER_MATCH_TYPE.DISPLAY_NAME).toBe("display_name");
      expect(BSKY_USER_MATCH_TYPE.DESCRIPTION).toBe("description");
      expect(BSKY_USER_MATCH_TYPE.NONE).toBe("none");
    });
  });

  describe("FILTER_TYPE", () => {
    it("should have all required filter types", () => {
      expect(FILTER_TYPE.HANDLE).toBe("handle");
      expect(FILTER_TYPE.DISPLAY_NAME).toBe("display_name");
      expect(FILTER_TYPE.DESCRIPTION).toBe("description");
      expect(FILTER_TYPE.FOLLOWING).toBe("following");
      expect(FILTER_TYPE.AVATAR_NOT_SIMILAR).toBe("avatar_not_similar");
    });
  });

  describe("FILTER_TYPE_LABEL_AND_COLOR", () => {
    it("should have label and color for each filter type", () => {
      for (const key of Object.values(FILTER_TYPE)) {
        const entry = FILTER_TYPE_LABEL_AND_COLOR[key];
        expect(entry).toBeDefined();
        expect(typeof entry.label).toBe("string");
        expect(entry.label.length).toBeGreaterThan(0);
        expect(typeof entry.color).toBe("string");
      }
    });

    it("should not contain chrome.i18n references", () => {
      for (const entry of Object.values(FILTER_TYPE_LABEL_AND_COLOR)) {
        expect(entry.label).not.toContain("chrome");
        expect(entry.label).not.toContain("getMessage");
      }
    });
  });

  describe("BSKY_DOMAIN", () => {
    it("should be bsky.social", () => {
      expect(BSKY_DOMAIN).toBe("bsky.social");
    });
  });

  describe("VIEWER_STATE", () => {
    it("should have blocking and following states", () => {
      expect(VIEWER_STATE.BLOCKING).toBe("blocking");
      expect(VIEWER_STATE.FOLLOWING).toBe("following");
    });
  });

  describe("BSKY_PROFILE_LABEL", () => {
    it("should have impersonation label", () => {
      expect(BSKY_PROFILE_LABEL.IMPERSONATION).toBe("impersonation");
    });
  });
});

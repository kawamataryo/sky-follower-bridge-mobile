import { isOneSymbol, wait, debugLog } from "../utils";

describe("utils", () => {
  describe("isOneSymbol", () => {
    it("should return true for single symbol characters", () => {
      expect(isOneSymbol("@")).toBe(true);
      expect(isOneSymbol("#")).toBe(true);
      expect(isOneSymbol("!")).toBe(true);
      expect(isOneSymbol("$")).toBe(true);
      expect(isOneSymbol("✓")).toBe(true);
    });

    it("should return false for single word characters", () => {
      expect(isOneSymbol("a")).toBe(false);
      expect(isOneSymbol("Z")).toBe(false);
      expect(isOneSymbol("0")).toBe(false);
      expect(isOneSymbol("_")).toBe(false);
    });

    it("should return false for multiple characters", () => {
      expect(isOneSymbol("ab")).toBe(false);
      expect(isOneSymbol("@@")).toBe(false);
      expect(isOneSymbol("hello")).toBe(false);
    });

    it("should return false for empty string", () => {
      expect(isOneSymbol("")).toBe(false);
    });

    it("should return false for whitespace", () => {
      expect(isOneSymbol(" ")).toBe(false);
    });
  });

  describe("wait", () => {
    it("should resolve after the specified time", async () => {
      const start = Date.now();
      await wait(50);
      const elapsed = Date.now() - start;
      expect(elapsed).toBeGreaterThanOrEqual(40);
    });

    it("should return a promise that resolves to undefined", async () => {
      const result = await wait(1);
      expect(result).toBeUndefined();
    });
  });

  describe("debugLog", () => {
    const originalDev = (globalThis as Record<string, unknown>).__DEV__;

    afterEach(() => {
      (globalThis as Record<string, unknown>).__DEV__ = originalDev;
      jest.restoreAllMocks();
    });

    it("should call console.log in development mode", () => {
      (globalThis as Record<string, unknown>).__DEV__ = true;
      const spy = jest.spyOn(console, "log").mockImplementation();
      debugLog("test message", 123);
      expect(spy).toHaveBeenCalledWith("test message", 123);
    });

    it("should not call console.log in production mode", () => {
      (globalThis as Record<string, unknown>).__DEV__ = false;
      const spy = jest.spyOn(console, "log").mockImplementation();
      debugLog("test message");
      expect(spy).not.toHaveBeenCalled();
    });
  });
});

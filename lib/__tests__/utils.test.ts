import { describe, it, expect } from "vitest";
import { cn, ABORTED } from "../utils";

describe("utils", () => {
  describe("cn", () => {
    it("should merge class names correctly", () => {
      expect(cn("foo", "bar")).toBe("foo bar");
    });

    it("should handle conditional classes", () => {
      expect(cn("foo", false && "bar", "baz")).toBe("foo baz");
    });

    it("should merge tailwind classes correctly", () => {
      expect(cn("px-2", "px-4")).toBe("px-4");
      expect(cn("text-red-500", "text-blue-500")).toBe("text-blue-500");
    });

    it("should handle arrays and objects", () => {
      expect(cn(["foo", "bar"], { baz: true, qux: false })).toBe("foo bar baz");
    });

    it("should handle empty input", () => {
      expect(cn()).toBe("");
      expect(cn("")).toBe("");
    });
  });

  describe("ABORTED", () => {
    it('should be "User aborted"', () => {
      expect(ABORTED).toBe("User aborted");
    });
  });
});

import { describe, expect, it } from "vitest";
import { assertNoCircularReporting, collectDescendantIds } from "./hierarchy";
import { AppError } from "../errors/AppError";

describe("assertNoCircularReporting", () => {
  const org = [
    { id: "a", managerId: null },
    { id: "b", managerId: "a" },
    { id: "c", managerId: "b" },
    { id: "d", managerId: "a" },
  ];

  it("allows assigning a valid manager", () => {
    expect(() => assertNoCircularReporting("d", "b", org)).not.toThrow();
  });

  it("rejects self as manager", () => {
    expect(() => assertNoCircularReporting("b", "b", org)).toThrow(AppError);
  });

  it("rejects circular assignment", () => {
    expect(() => assertNoCircularReporting("a", "c", org)).toThrow(/Circular/);
  });

  it("allows clearing manager", () => {
    expect(() => assertNoCircularReporting("c", null, org)).not.toThrow();
  });
});

describe("collectDescendantIds", () => {
  it("returns all nested reports", () => {
    const org = [
      { id: "a", managerId: null },
      { id: "b", managerId: "a" },
      { id: "c", managerId: "b" },
      { id: "d", managerId: "a" },
    ];
    expect(collectDescendantIds("a", org).sort()).toEqual(["b", "c", "d"]);
  });
});

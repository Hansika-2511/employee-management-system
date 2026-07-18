import { describe, expect, it } from "vitest";
import { parseCsv } from "./csv";

describe("parseCsv", () => {
  it("parses header and rows", () => {
    const csv = `firstName,lastName,email,designation,joiningDate
Ada,Lovelace,ada@example.com,Engineer,2024-01-01
Grace,Hopper,grace@example.com,Director,2023-05-01`;
    const rows = parseCsv(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0].firstname).toBe("Ada");
  });

  it("handles quoted commas", () => {
    const csv = `firstName,lastName,email,designation,joiningDate
"Ada","Lovelace, Jr",ada@example.com,Engineer,2024-01-01`;
    expect(parseCsv(csv)[0].lastname).toBe("Lovelace, Jr");
  });
});

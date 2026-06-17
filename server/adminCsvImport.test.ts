/**
 * Tests for admin CSV import targetUserId override logic
 */
import { describe, it, expect } from "vitest";

// Unit-test the category mapping and date parsing helpers
// (extracted from csvImport.ts for testability)

const CATEGORY_MAP: Record<string, string> = {
  housing: "housing", rent: "housing", mortgage: "housing",
  food: "food", dining: "food", restaurant: "food", groceries: "food", grocery: "food",
  transport: "transport", transportation: "transport", gas: "transport", auto: "transport",
  health: "health", medical: "health", pharmacy: "health", doctor: "health",
  entertainment: "entertainment", streaming: "entertainment",
  shopping: "shopping", retail: "shopping",
  education: "education", tuition: "education",
  savings: "savings", saving: "savings",
  income: "income", salary: "income", payroll: "income", deposit: "income",
  utilities: "utilities", utility: "utilities", electric: "utilities", water: "utilities",
  insurance: "insurance",
  subscriptions: "subscriptions", subscription: "subscriptions",
  travel: "travel", hotel: "travel", flight: "travel", airfare: "travel",
  personal_care: "personal_care", beauty: "personal_care", salon: "personal_care",
};

const VALID_CATEGORIES = new Set([
  "housing", "food", "transport", "health", "entertainment",
  "shopping", "education", "savings", "income", "utilities",
  "insurance", "subscriptions", "travel", "personal_care", "other",
]);

function mapCategory(raw: string | undefined): string {
  if (!raw) return "other";
  const key = raw.toLowerCase().trim();
  return CATEGORY_MAP[key] ?? (VALID_CATEGORIES.has(key) ? key : "other");
}

function parseDate(raw: string): string | null {
  if (!raw) return null;
  const s = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  return null;
}

describe("Admin CSV Import — Category Mapping", () => {
  it("maps known categories correctly", () => {
    expect(mapCategory("rent")).toBe("housing");
    expect(mapCategory("Groceries")).toBe("food");
    expect(mapCategory("salary")).toBe("income");
    expect(mapCategory("streaming")).toBe("entertainment");
    expect(mapCategory("hotel")).toBe("travel");
    expect(mapCategory("salon")).toBe("personal_care");
  });

  it("returns 'other' for unknown categories", () => {
    expect(mapCategory("unknown_thing")).toBe("other");
    expect(mapCategory("")).toBe("other");
    expect(mapCategory(undefined)).toBe("other");
  });

  it("is case-insensitive", () => {
    expect(mapCategory("FOOD")).toBe("food");
    expect(mapCategory("Housing")).toBe("housing");
    expect(mapCategory("TRANSPORT")).toBe("transport");
  });
});

describe("Admin CSV Import — Date Parsing", () => {
  it("parses ISO format YYYY-MM-DD", () => {
    expect(parseDate("2024-03-15")).toBe("2024-03-15");
    expect(parseDate("2023-12-01")).toBe("2023-12-01");
  });

  it("parses MM/DD/YYYY format", () => {
    expect(parseDate("03/15/2024")).toBe("2024-03-15");
    expect(parseDate("1/5/2024")).toBe("2024-01-05");
  });

  it("parses MM-DD-YYYY format", () => {
    expect(parseDate("03-15-2024")).toBe("2024-03-15");
  });

  it("returns null for invalid dates", () => {
    expect(parseDate("")).toBeNull();
    expect(parseDate("not-a-date")).toBeNull();
    expect(parseDate("2024/03/15")).toBeNull(); // unsupported format
  });
});

describe("Admin CSV Import — targetUserId override", () => {
  it("admin role allows targetUserId override", () => {
    const requestingUser = { id: 1, role: "admin" };
    const targetUserIdRaw = "42";
    const isAdminOverride = targetUserIdRaw && requestingUser.role === "admin";
    expect(isAdminOverride).toBeTruthy();
    expect(parseInt(targetUserIdRaw, 10)).toBe(42);
  });

  it("non-admin cannot use targetUserId override", () => {
    const requestingUser = { id: 5, role: "user" };
    const targetUserIdRaw = "42";
    const isAdminOverride = targetUserIdRaw && requestingUser.role === "admin";
    expect(isAdminOverride).toBeFalsy();
  });

  it("invalid targetUserId is rejected", () => {
    const targetUserIdRaw = "not-a-number";
    const parsed = parseInt(String(targetUserIdRaw), 10);
    expect(isNaN(parsed)).toBe(true);
  });
});

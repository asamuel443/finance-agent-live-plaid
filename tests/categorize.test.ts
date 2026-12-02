import { describe, expect, it } from "vitest";
import { categoryLabel, classify } from "@/lib/categorize";

describe("classify", () => {
  it("treats transfers and payment apps as ignored, even at a need merchant", () => {
    expect(classify({ name: "Zelle payment to landlord rent" })).toBe("ignore");
    expect(classify({ merchant_name: "Venmo" })).toBe("ignore");
    expect(classify({ name: "Online Transfer to Savings" })).toBe("ignore");
  });

  it("recognizes needs by merchant name", () => {
    expect(classify({ merchant_name: "Whole Foods Market" })).toBe("need");
    expect(classify({ merchant_name: "Shell" })).toBe("need");
    expect(classify({ name: "CVS/PHARMACY #1234" })).toBe("need");
  });

  it("recognizes wants by merchant name", () => {
    expect(classify({ merchant_name: "Starbucks" })).toBe("want");
    expect(classify({ merchant_name: "Netflix" })).toBe("want");
  });

  it("matches whole words only", () => {
    // Substring matching would call these a want ("bar") and a need ("rent").
    expect(classify({ merchant_name: "Barrett Family Dental", personal_finance_category: { primary: "MEDICAL" } })).toBe("need");
    expect(classify({ merchant_name: "Current Bistro" })).toBe("want");
  });

  it("normalizes punctuation in names and Plaid categories", () => {
    expect(classify({ merchant_name: "Hy-Vee" })).toBe("need");
    expect(classify({ merchant_name: "McDonald's" })).toBe("want");
    expect(classify({ name: "Unknown", personal_finance_category: { detailed: "FOOD_AND_DRINK_GROCERIES" } })).toBe("need");
  });

  it("falls back to Plaid's primary category", () => {
    expect(classify({ name: "City of Springfield", personal_finance_category: { primary: "RENT_AND_UTILITIES" } })).toBe("need");
    expect(classify({ name: "AMC Theatres", personal_finance_category: { primary: "ENTERTAINMENT" } })).toBe("want");
    expect(classify({ name: "ACH out", personal_finance_category: { primary: "TRANSFER_OUT" } })).toBe("ignore");
  });

  it("defaults unknown spending to want", () => {
    expect(classify({ name: "Mystery Shop" })).toBe("want");
  });

  it("always honors a manual override", () => {
    expect(classify({ merchant_name: "Starbucks" }, "need")).toBe("need");
    expect(classify({ merchant_name: "Venmo" }, "want")).toBe("want");
  });
});

describe("categoryLabel", () => {
  it("prettifies Plaid's primary category", () => {
    expect(categoryLabel({ personal_finance_category: { primary: "FOOD_AND_DRINK" } })).toBe("Food and drink");
  });

  it("falls back to the legacy category, then to Other", () => {
    expect(categoryLabel({ category: ["Travel", "Airlines"] })).toBe("Travel");
    expect(categoryLabel({})).toBe("Other");
  });
});

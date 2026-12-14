import { describe, expect, it } from "vitest";
import {
  normalizeIndianMobileNumber,
  validCoordinate,
  validProviderDocument,
} from "./validation";

describe("Indian mobile number validation", () => {
  it("normalizes local and +91-prefixed numbers", () => {
    expect(normalizeIndianMobileNumber("98765 43210")).toBe("+919876543210");
    expect(normalizeIndianMobileNumber("+91 98765 43210")).toBe(
      "+919876543210",
    );
  });

  it("keeps valid 10-digit numbers that begin with 91", () => {
    expect(normalizeIndianMobileNumber("9191234567")).toBe("+919191234567");
  });

  it("rejects short, non-Indian and non-mobile numbers", () => {
    expect(normalizeIndianMobileNumber("123")).toBeNull();
    expect(normalizeIndianMobileNumber("1234567890")).toBeNull();
    expect(normalizeIndianMobileNumber("5123456789")).toBeNull();
  });
});

describe("coordinate and provider document validation", () => {
  it("checks latitude and longitude bounds", () => {
    expect(validCoordinate("13.08", "80.27")).toBe(true);
    expect(validCoordinate("91", "80")).toBe(false);
    expect(validCoordinate("13", "181")).toBe(false);
    expect(validCoordinate("", "80")).toBe(false);
  });

  it("accepts only non-empty supported documents up to 10 MB", () => {
    expect(validProviderDocument({ name: "proof.pdf", size: 1024 })).toBe(true);
    expect(validProviderDocument({ name: "proof.exe", size: 1024 })).toBe(
      false,
    );
    expect(
      validProviderDocument({ name: "proof.jpg", size: 10 * 1024 * 1024 + 1 }),
    ).toBe(false);
    expect(validProviderDocument({ name: "empty.png", size: 0 })).toBe(false);
  });
});

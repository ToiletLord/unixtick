import { describe, expect, test } from "vitest";
import {
  MAX_EPOCH_NANOSECONDS,
  MIN_EPOCH_NANOSECONDS,
  civilFromDays,
  convertTimestamp,
  daysFromCivil,
  detectUnit,
  floorDiv,
  formatEpochNanoseconds,
  fromEpochNanoseconds,
  toEpochNanoseconds,
} from "../src/core";

describe("strict integer parsing and unit interpretation", () => {
  test.each([
    ["9999999999", "s"],
    ["10000000000", "ms"],
    ["9999999999999", "ms"],
    ["10000000000000", "us"],
    ["9999999999999999", "us"],
    ["10000000000000000", "ns"],
  ])("detects %s as %s", (input, expected) => {
    expect(detectUnit(input)).toBe(expected);
  });

  test("returns confidence for auto and preserves manual precedence", () => {
    expect(convertTimestamp("1704067200")).toMatchObject({
      ok: true,
      value: { confidence: "high", unitSource: "auto", unit: "s" },
    });
    expect(convertTimestamp("1704067200", "ms")).toMatchObject({
      ok: true,
      value: { confidence: null, unitSource: "manual", unit: "ms" },
    });
    expect(convertTimestamp("1")).toMatchObject({
      ok: true,
      value: { confidence: "low" },
    });
  });

  test("accepts signs and leading zeroes without losing the value", () => {
    const result = convertTimestamp("+0001704067200", "s");
    expect(result).toMatchObject({
      ok: true,
      value: { normalizedInput: "1704067200", iso: "2024-01-01T00:00:00Z" },
    });
  });

  test.each(["", "+", "-", "123abc", "123.45", "1e12", "1,704,067,200"])(
    "rejects invalid input %s",
    (input) => {
      expect(convertTimestamp(input)).toMatchObject({ ok: false, error: { code: input === "" ? "EMPTY_INPUT" : "INVALID_INTEGER" } });
    },
  );
});

describe("BigInt conversion and floor division", () => {
  test("preserves nanosecond precision", () => {
    const result = convertTimestamp("1704067200123456789", "ns");
    expect(result).toMatchObject({
      ok: true,
      value: { iso: "2024-01-01T00:00:00.123456789Z" },
    });
  });

  test("formats negative subsecond instants using floor division", () => {
    expect(convertTimestamp("-1", "s")).toMatchObject({
      ok: true,
      value: { iso: "1969-12-31T23:59:59Z" },
    });
    expect(convertTimestamp("-1", "ns")).toMatchObject({
      ok: true,
      value: { iso: "1969-12-31T23:59:59.999999999Z" },
    });
    expect(formatEpochNanoseconds(-1n, "ns")).toEqual({
      ok: true,
      value: "1969-12-31T23:59:59.999999999Z",
    });
    expect(fromEpochNanoseconds(-1n, "s")).toBe(-1n);
    expect(floorDiv(-1n, 1_000_000n)).toBe(-1n);
  });

  test("converts all units from one instant", () => {
    const instant = 1_704_067_200_123_456_789n;
    expect(toEpochNanoseconds(1_704_067_200n, "s")).toBe(1_704_067_200_000_000_000n);
    expect(fromEpochNanoseconds(instant, "ms")).toBe(1_704_067_200_123n);
    expect(fromEpochNanoseconds(instant, "us")).toBe(1_704_067_200_123_456n);
    expect(fromEpochNanoseconds(instant, "ns")).toBe(instant);
  });
});

describe("Gregorian supported range", () => {
  test.each([
    ["0001-01-01T00:00:00.000000000Z", MIN_EPOCH_NANOSECONDS],
    ["0099-12-31T23:59:59.999999999Z", daysFromCivil(100, 1, 1) * 86_400_000_000_000n - 1n],
    ["1970-01-01T00:00:00.000000000Z", 0n],
    ["9999-12-31T23:59:59.999999999Z", MAX_EPOCH_NANOSECONDS],
  ])("supports %s", (expectedIso, epochNanoseconds) => {
    expect(formatEpochNanoseconds(epochNanoseconds, "ns")).toEqual({ ok: true, value: expectedIso });
  });

  test("civil date conversion round-trips leap and boundary dates", () => {
    for (const [year, month, day] of [[1, 1, 1], [99, 12, 31], [2000, 2, 29], [9999, 12, 31]]) {
      expect(civilFromDays(daysFromCivil(year, month, day))).toEqual({ year: BigInt(year), month: BigInt(month), day: BigInt(day) });
    }
  });

  test("rejects values outside the supported range", () => {
    expect(formatEpochNanoseconds(MIN_EPOCH_NANOSECONDS - 1n, "ns")).toMatchObject({ ok: false, error: { code: "OUT_OF_SUPPORTED_RANGE" } });
    expect(formatEpochNanoseconds(MAX_EPOCH_NANOSECONDS + 1n, "ns")).toMatchObject({ ok: false, error: { code: "OUT_OF_SUPPORTED_RANGE" } });
  });
});

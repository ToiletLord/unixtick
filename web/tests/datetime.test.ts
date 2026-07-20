import { describe, expect, test } from "vitest";
import { fromEpochNanoseconds } from "../src/core";
import {
  dateTimeAdapter,
  type LocalDateTimeInput,
} from "../src/datetime/adapter";
import { buildTimeZoneList } from "../src/datetime/time-zones";

const midnightUtc: LocalDateTimeInput = {
  year: 2024,
  month: 1,
  day: 1,
  hour: 0,
  minute: 0,
  second: 0,
  millisecond: 0,
};

describe("DateTime Adapter", () => {
  test("converts UTC date fields to the expected timestamp", () => {
    const result = dateTimeAdapter.zonedToInstant(midnightUtc, "UTC");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(fromEpochNanoseconds(result.value.epochNanoseconds, "s")).toBe(
      1_704_067_200n,
    );
  });

  test("accepts year 0001", () => {
    const result = dateTimeAdapter.zonedToInstant(
      { ...midnightUtc, year: 1 },
      "UTC",
    );
    expect(result.ok).toBe(true);
  });

  test("accepts year 9999", () => {
    const result = dateTimeAdapter.zonedToInstant(
      { ...midnightUtc, year: 9999 },
      "UTC",
    );
    expect(result.ok).toBe(true);
  });

  test("rejects year 0", () => {
    expect(
      dateTimeAdapter.zonedToInstant({ ...midnightUtc, year: 0 }, "UTC"),
    ).toEqual({ ok: false, error: { code: "INVALID_DATE" } });
  });

  test("rejects year 10000", () => {
    expect(
      dateTimeAdapter.zonedToInstant({ ...midnightUtc, year: 10000 }, "UTC"),
    ).toEqual({ ok: false, error: { code: "INVALID_DATE" } });
  });

  test("converts Asia/Shanghai local time to the same instant", () => {
    const result = dateTimeAdapter.zonedToInstant(
      { ...midnightUtc, hour: 8 },
      "Asia/Shanghai",
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(fromEpochNanoseconds(result.value.epochNanoseconds, "s")).toBe(
      1_704_067_200n,
    );
    expect(result.value.offset).toBe("+08:00");
  });

  test("rejects an invalid calendar date", () => {
    expect(
      dateTimeAdapter.zonedToInstant(
        { ...midnightUtc, year: 2026, month: 2, day: 30 },
        "UTC",
      ),
    ).toEqual({ ok: false, error: { code: "INVALID_DATE" } });
  });

  test("rejects an invalid IANA time zone", () => {
    expect(
      dateTimeAdapter.zonedToInstant(midnightUtc, "Not/A_Time_Zone"),
    ).toEqual({ ok: false, error: { code: "INVALID_TIME_ZONE" } });
  });

  test("detects the New York DST gap", () => {
    expect(
      dateTimeAdapter.zonedToInstant(
        {
          ...midnightUtc,
          month: 3,
          day: 10,
          hour: 2,
          minute: 30,
        },
        "America/New_York",
      ),
    ).toEqual({ ok: false, error: { code: "DST_NONEXISTENT" } });
  });

  test("returns stable New York DST overlap candidates", () => {
    const input = {
      ...midnightUtc,
      month: 11,
      day: 3,
      hour: 1,
      minute: 30,
    };
    const rejected = dateTimeAdapter.zonedToInstant(
      input,
      "America/New_York",
    );
    expect(rejected.ok).toBe(false);
    if (rejected.ok) return;
    expect(rejected.error.code).toBe("DST_AMBIGUOUS");
    expect(rejected.error.candidates?.map((value) => value.offset)).toEqual([
      "-04:00",
      "-05:00",
    ]);

    const earlier = dateTimeAdapter.zonedToInstant(
      input,
      "America/New_York",
      "earlier",
    );
    const later = dateTimeAdapter.zonedToInstant(
      input,
      "America/New_York",
      "later",
    );
    expect(earlier.ok && earlier.value.epochNanoseconds).toBe(
      1_730_611_800_000_000_000n,
    );
    expect(later.ok && later.value.epochNanoseconds).toBe(
      1_730_615_400_000_000_000n,
    );
  });

  test("round-trips an instant through a normal zoned time", () => {
    const epochNanoseconds = 1_704_067_200_123_000_000n;
    const zoned = dateTimeAdapter.instantToZoned(
      epochNanoseconds,
      "Asia/Shanghai",
    );
    expect(zoned.ok).toBe(true);
    if (!zoned.ok) return;
    const roundTrip = dateTimeAdapter.zonedToInstant(zoned.value, "Asia/Shanghai");
    expect(roundTrip.ok && roundTrip.value.epochNanoseconds).toBe(
      epochNanoseconds,
    );
  });
});

describe("time zone list", () => {
  test("keeps UTC, local, and browser-supported zones", () => {
    expect(
      buildTimeZoneList({
        localTimeZone: "Asia/Shanghai",
        supportedTimeZones: ["America/New_York", "Europe/London"],
      }),
    ).toEqual([
      "UTC",
      "Asia/Shanghai",
      "America/New_York",
      "Europe/London",
    ]);
  });

  test("uses a small fallback list when browser enumeration is missing", () => {
    expect(buildTimeZoneList()).toEqual([
      "UTC",
      "Asia/Shanghai",
      "America/New_York",
      "Europe/London",
      "Asia/Tokyo",
    ]);
  });
});

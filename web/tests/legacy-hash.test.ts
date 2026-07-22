import { describe, expect, test } from "vitest";
import { parseLegacyHash } from "../src/legacy-hash";

const validZones = new Set(["UTC", "Asia/Shanghai", "America/New_York"]);
const isValidTimeZone = (timeZone: string) => validZones.has(timeZone);

describe("legacy Hash compatibility", () => {
  test("restores a timestamp but retires unit and display time zone state", () => {
    expect(
      parseLegacyHash(
        "#mode=timestamp&value=1704067200&unit=ms&tz=Asia%2FShanghai",
        isValidTimeZone,
      ),
    ).toEqual({
      mode: "timestamp",
      timestampValue: "1704067200",
      notices: [
        "Legacy unit and display time zone settings were reset to Auto and Local.",
      ],
    });
  });

  test("restores supported date state while forcing milliseconds to zero", () => {
    expect(
      parseLegacyHash(
        "#mode=date&date=2024-11-03&time=01%3A30%3A00&tz=America%2FNew_York&ms=987&dst=later",
        isValidTimeZone,
      ),
    ).toEqual({
      mode: "date",
      date: "2024-11-03",
      time: "01:30:00",
      timeZone: "America/New_York",
      dst: "later",
      notices: ["Legacy milliseconds were reset to 0."],
    });
  });

  test("ignores invalid legacy values and returns visible safe defaults", () => {
    const state = parseLegacyHash(
      "#mode=date&date=2026-02-30&time=25%3A00&tz=Not%2FAZone&ms=abc&dst=unknown",
      isValidTimeZone,
    );
    expect(state).toEqual({
      mode: "date",
      notices: [
        "The legacy date was invalid and was ignored.",
        "The legacy time was invalid and was ignored.",
        "The legacy time zone was invalid; Local was used.",
        "Legacy milliseconds were reset to 0.",
        "The legacy DST choice was invalid and was ignored.",
      ],
    });
  });

  test("rejects an oversized Hash without parsing it", () => {
    const state = parseLegacyHash(`#mode=timestamp&value=${"1".repeat(2100)}`, isValidTimeZone);
    expect(state).toEqual({
      mode: null,
      notices: ["The legacy link was too long and was ignored."],
    });
  });
});

import { Temporal } from "temporal-polyfill/implementation";

export type DateTimeErrorCode =
  | "INVALID_DATE"
  | "INVALID_TIME_ZONE"
  | "DST_NONEXISTENT"
  | "DST_AMBIGUOUS";

export type LocalDateTimeInput = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  millisecond: number;
};

export type DateTimeDisambiguation = "reject" | "earlier" | "later";

export type ZonedDateTimeValue = LocalDateTimeInput & {
  epochNanoseconds: bigint;
  timeZone: string;
  offset: string;
  offsetNanoseconds: number;
  zonedIso: string;
};

export type DateTimeError = {
  code: DateTimeErrorCode;
  candidates?: readonly [ZonedDateTimeValue, ZonedDateTimeValue];
};

export type DateTimeResult =
  | {
      ok: true;
      status: "normal" | "ambiguous";
      value: ZonedDateTimeValue;
    }
  | { ok: false; error: DateTimeError };

export interface DateTimeAdapter {
  instantToZoned(
    epochNanoseconds: bigint,
    timeZone: string,
  ): DateTimeResult;
  zonedToInstant(
    input: LocalDateTimeInput,
    timeZone: string,
    disambiguation?: DateTimeDisambiguation,
  ): DateTimeResult;
}

function candidateFromZoned(
  zoned: Temporal.ZonedDateTime,
): ZonedDateTimeValue {
  return {
    year: zoned.year,
    month: zoned.month,
    day: zoned.day,
    hour: zoned.hour,
    minute: zoned.minute,
    second: zoned.second,
    millisecond: zoned.millisecond,
    epochNanoseconds: zoned.epochNanoseconds,
    timeZone: zoned.timeZoneId,
    offset: zoned.offset,
    offsetNanoseconds: zoned.offsetNanoseconds,
    zonedIso: zoned.toString({ fractionalSecondDigits: 9 }),
  };
}

function isSameLocalDateTime(
  zoned: Temporal.ZonedDateTime,
  plain: Temporal.PlainDateTime,
): boolean {
  return zoned.toPlainDateTime().equals(plain);
}

function isValidTimeZone(timeZone: string): boolean {
  try {
    Temporal.Instant.fromEpochNanoseconds(0n).toZonedDateTimeISO(timeZone);
    return true;
  } catch {
    return false;
  }
}

export const dateTimeAdapter: DateTimeAdapter = {
  instantToZoned(epochNanoseconds, timeZone) {
    if (!isValidTimeZone(timeZone)) {
      return { ok: false, error: { code: "INVALID_TIME_ZONE" } };
    }

    try {
      const zoned = Temporal.Instant.fromEpochNanoseconds(
        epochNanoseconds,
      ).toZonedDateTimeISO(timeZone);
      return { ok: true, status: "normal", value: candidateFromZoned(zoned) };
    } catch {
      return { ok: false, error: { code: "INVALID_DATE" } };
    }
  },

  zonedToInstant(input, timeZone, disambiguation = "reject") {
    if (input.year < 1 || input.year > 9999) {
      return { ok: false, error: { code: "INVALID_DATE" } };
    }

    let plain: Temporal.PlainDateTime;
    try {
      plain = Temporal.PlainDateTime.from(input, { overflow: "reject" });
    } catch {
      return { ok: false, error: { code: "INVALID_DATE" } };
    }

    if (!isValidTimeZone(timeZone)) {
      return { ok: false, error: { code: "INVALID_TIME_ZONE" } };
    }

    const fields = { ...input, timeZone };
    const earlier = Temporal.ZonedDateTime.from(fields, {
      disambiguation: "earlier",
      overflow: "reject",
    });
    const later = Temporal.ZonedDateTime.from(fields, {
      disambiguation: "later",
      overflow: "reject",
    });
    const earlierMatches = isSameLocalDateTime(earlier, plain);
    const laterMatches = isSameLocalDateTime(later, plain);

    if (!earlierMatches || !laterMatches) {
      return { ok: false, error: { code: "DST_NONEXISTENT" } };
    }

    if (earlier.epochNanoseconds !== later.epochNanoseconds) {
      const candidates = [
        candidateFromZoned(earlier),
        candidateFromZoned(later),
      ] as const;
      if (disambiguation === "reject") {
        return {
          ok: false,
          error: { code: "DST_AMBIGUOUS", candidates },
        };
      }
      return {
        ok: true,
        status: "ambiguous",
        value: disambiguation === "earlier" ? candidates[0] : candidates[1],
      };
    }

    return {
      ok: true,
      status: "normal",
      value: candidateFromZoned(earlier),
    };
  },
};

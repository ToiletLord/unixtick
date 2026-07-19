export type ExactTimestampUnit = "s" | "ms" | "us" | "ns";
export type TimestampUnit = ExactTimestampUnit | "auto";
export type UnitConfidence = "high" | "low";

export type CoreErrorCode =
  | "EMPTY_INPUT"
  | "INVALID_INTEGER"
  | "OUT_OF_SUPPORTED_RANGE";

export type CoreError = {
  code: CoreErrorCode;
};

export type CoreResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: CoreError };

export type TimestampInterpretation = {
  input: string;
  normalizedInput: string;
  unit: ExactTimestampUnit;
  unitSource: "auto" | "manual";
  confidence: UnitConfidence | null;
  epochNanoseconds: bigint;
  iso: string;
};

export const NS_PER_MICROSECOND = 1_000n;
export const NS_PER_MILLISECOND = 1_000_000n;
export const NS_PER_SECOND = 1_000_000_000n;
export const NS_PER_MINUTE = NS_PER_SECOND * 60n;
export const NS_PER_HOUR = NS_PER_MINUTE * 60n;
export const NS_PER_DAY = NS_PER_HOUR * 24n;

function floorDiv(value: bigint, divisor: bigint): bigint {
  let quotient = value / divisor;
  if (value % divisor < 0n) quotient -= 1n;
  return quotient;
}

function positiveMod(value: bigint, divisor: bigint): bigint {
  const remainder = value % divisor;
  return remainder < 0n ? remainder + divisor : remainder;
}

type CivilDate = { year: bigint; month: bigint; day: bigint };

function daysFromCivil(year: number, month: number, day: number): bigint {
  const y = BigInt(year) - (month <= 2 ? 1n : 0n);
  const era = floorDiv(y, 400n);
  const yearOfEra = y - era * 400n;
  const monthPrime = BigInt(month) + (month > 2 ? -3n : 9n);
  const dayOfYear = (153n * monthPrime + 2n) / 5n + BigInt(day) - 1n;
  const dayOfEra =
    yearOfEra * 365n + yearOfEra / 4n - yearOfEra / 100n + dayOfYear;
  return era * 146097n + dayOfEra - 719468n;
}

function civilFromDays(days: bigint): CivilDate {
  const shifted = days + 719468n;
  const era = floorDiv(shifted, 146097n);
  const dayOfEra = shifted - era * 146097n;
  const yearOfEra =
    (dayOfEra - dayOfEra / 1460n + dayOfEra / 36524n - dayOfEra / 146096n) /
    365n;
  let year = yearOfEra + era * 400n;
  const dayOfYear =
    dayOfEra - (365n * yearOfEra + yearOfEra / 4n - yearOfEra / 100n);
  const monthPrime = (5n * dayOfYear + 2n) / 153n;
  const day = dayOfYear - (153n * monthPrime + 2n) / 5n + 1n;
  const month = monthPrime + (monthPrime < 10n ? 3n : -9n);
  year += month <= 2n ? 1n : 0n;
  return { year, month, day };
}

export const MIN_EPOCH_NANOSECONDS = daysFromCivil(1, 1, 1) * NS_PER_DAY;
export const MAX_EPOCH_NANOSECONDS =
  daysFromCivil(10000, 1, 1) * NS_PER_DAY - 1n;

function pad(value: bigint, width: number): string {
  return value.toString().padStart(width, "0");
}

function yearFromEpochNanoseconds(epochNanoseconds: bigint): bigint {
  return civilFromDays(floorDiv(epochNanoseconds, NS_PER_DAY)).year;
}

export function parseInteger(input: string): CoreResult<bigint> {
  const trimmed = input.trim();
  if (trimmed.length === 0) return { ok: false, error: { code: "EMPTY_INPUT" } };
  if (!/^[+-]?\d+$/.test(trimmed)) {
    return { ok: false, error: { code: "INVALID_INTEGER" } };
  }
  return { ok: true, value: BigInt(trimmed) };
}

export function detectUnit(input: string): ExactTimestampUnit {
  const unsigned = input.trim().replace(/^[+-]/, "").replace(/^0+(?=\d)/, "");
  const digits = unsigned.length;
  if (digits <= 10) return "s";
  if (digits <= 13) return "ms";
  if (digits <= 16) return "us";
  return "ns";
}

export function toEpochNanoseconds(
  value: bigint,
  unit: ExactTimestampUnit,
): bigint {
  if (unit === "s") return value * NS_PER_SECOND;
  if (unit === "ms") return value * NS_PER_MILLISECOND;
  if (unit === "us") return value * NS_PER_MICROSECOND;
  return value;
}

export function fromEpochNanoseconds(
  epochNanoseconds: bigint,
  unit: ExactTimestampUnit,
): bigint {
  if (unit === "s") return floorDiv(epochNanoseconds, NS_PER_SECOND);
  if (unit === "ms") return floorDiv(epochNanoseconds, NS_PER_MILLISECOND);
  if (unit === "us") return floorDiv(epochNanoseconds, NS_PER_MICROSECOND);
  return epochNanoseconds;
}

export function formatEpochNanoseconds(
  epochNanoseconds: bigint,
  precision: ExactTimestampUnit,
): CoreResult<string> {
  if (
    epochNanoseconds < MIN_EPOCH_NANOSECONDS ||
    epochNanoseconds > MAX_EPOCH_NANOSECONDS
  ) {
    return { ok: false, error: { code: "OUT_OF_SUPPORTED_RANGE" } };
  }

  const days = floorDiv(epochNanoseconds, NS_PER_DAY);
  let remainder = positiveMod(epochNanoseconds, NS_PER_DAY);
  const civil = civilFromDays(days);
  const hours = remainder / NS_PER_HOUR;
  remainder %= NS_PER_HOUR;
  const minutes = remainder / NS_PER_MINUTE;
  remainder %= NS_PER_MINUTE;
  const seconds = remainder / NS_PER_SECOND;
  const nanoseconds = positiveMod(epochNanoseconds, NS_PER_SECOND);
  const base = `${pad(civil.year, 4)}-${pad(civil.month, 2)}-${pad(civil.day, 2)}T${pad(hours, 2)}:${pad(minutes, 2)}:${pad(seconds, 2)}`;
  if (precision === "s") return { ok: true, value: `${base}Z` };
  const digits = precision === "ms" ? 3 : precision === "us" ? 6 : 9;
  return {
    ok: true,
    value: `${base}.${nanoseconds.toString().padStart(9, "0").slice(0, digits)}Z`,
  };
}

export function convertTimestamp(
  input: string,
  requestedUnit: TimestampUnit = "auto",
): CoreResult<TimestampInterpretation> {
  const parsed = parseInteger(input);
  if (!parsed.ok) return parsed;
  const unit = requestedUnit === "auto" ? detectUnit(input) : requestedUnit;
  const epochNanoseconds = toEpochNanoseconds(parsed.value, unit);
  const formatted = formatEpochNanoseconds(epochNanoseconds, unit);
  if (!formatted.ok) return formatted;
  const year = yearFromEpochNanoseconds(epochNanoseconds);
  return {
    ok: true,
    value: {
      input,
      normalizedInput: parsed.value.toString(),
      unit,
      unitSource: requestedUnit === "auto" ? "auto" : "manual",
      confidence:
        requestedUnit === "auto"
          ? year >= 2000n && year <= 2100n
            ? "high"
            : "low"
          : null,
      epochNanoseconds,
      iso: formatted.value,
    },
  };
}

export { floorDiv, positiveMod, daysFromCivil, civilFromDays };

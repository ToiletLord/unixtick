const FALLBACK_TIME_ZONES = [
  "UTC",
  "Asia/Shanghai",
  "America/New_York",
  "Europe/London",
  "Asia/Tokyo",
] as const;

export type TimeZoneListOptions = {
  localTimeZone?: string;
  supportedTimeZones?: readonly string[];
};

export function buildTimeZoneList({
  localTimeZone,
  supportedTimeZones,
}: TimeZoneListOptions = {}): string[] {
  const source = supportedTimeZones?.length
    ? supportedTimeZones
    : FALLBACK_TIME_ZONES;
  return [...new Set(["UTC", localTimeZone, ...source].filter(Boolean))] as string[];
}

export function getBrowserTimeZoneList(): string[] {
  const browserIntl = Intl as typeof Intl & {
    supportedValuesOf?: (key: "timeZone") => string[];
  };
  let localTimeZone: string | undefined;
  let supportedTimeZones: string[] | undefined;

  try {
    localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    localTimeZone = undefined;
  }

  try {
    supportedTimeZones =
      typeof browserIntl.supportedValuesOf === "function"
        ? browserIntl.supportedValuesOf("timeZone")
        : undefined;
  } catch {
    supportedTimeZones = undefined;
  }

  return buildTimeZoneList({ localTimeZone, supportedTimeZones });
}

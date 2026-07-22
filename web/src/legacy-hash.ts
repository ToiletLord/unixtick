export type LegacyDstChoice = "earlier" | "later";

export type LegacyHashState = {
  mode: "timestamp" | "date" | null;
  timestampValue?: string;
  date?: string;
  time?: string;
  timeZone?: string;
  dst?: LegacyDstChoice;
  notices: string[];
};

const MAX_HASH_LENGTH = 2048;
const MAX_TIMESTAMP_LENGTH = 120;
const MAX_TIME_ZONE_LENGTH = 80;

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1) {
    return false;
  }
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= days[month - 1];
}

function normalizeTime(value: string): string | null {
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = Number(match[3] ?? "0");
  if (hour > 23 || minute > 59 || second > 59) return null;
  return `${match[1]}:${match[2]}:${String(second).padStart(2, "0")}`;
}

export function parseLegacyHash(
  hash: string,
  isValidTimeZone: (timeZone: string) => boolean,
): LegacyHashState {
  const state: LegacyHashState = { mode: null, notices: [] };
  if (!hash || hash === "#") return state;
  if (hash.length > MAX_HASH_LENGTH) {
    state.notices.push("The legacy link was too long and was ignored.");
    return state;
  }

  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const requestedMode = params.get("mode");
  if (requestedMode === "date" || (!requestedMode && (params.has("date") || params.has("time")))) {
    state.mode = "date";
  } else {
    state.mode = "timestamp";
    if (requestedMode && requestedMode !== "timestamp") {
      state.notices.push("The legacy mode was invalid; Timestamp mode was used.");
    }
  }

  if (state.mode === "timestamp") {
    const value = params.get("value");
    if (value !== null && value.length <= MAX_TIMESTAMP_LENGTH && /^[+-]?\d+$/.test(value)) {
      state.timestampValue = value;
    } else if (value !== null) {
      state.notices.push("The legacy timestamp was invalid and was ignored.");
    }
    if (params.has("unit") || params.has("tz")) {
      state.notices.push("Legacy unit and display time zone settings were reset to Auto and Local.");
    }
    return state;
  }

  const date = params.get("date");
  if (date && isValidDate(date)) {
    state.date = date;
  } else if (date !== null) {
    state.notices.push("The legacy date was invalid and was ignored.");
  }

  const time = params.get("time");
  const normalizedTime = time ? normalizeTime(time) : null;
  if (normalizedTime) {
    state.time = normalizedTime;
  } else if (time !== null) {
    state.notices.push("The legacy time was invalid and was ignored.");
  }

  const timeZone = params.get("tz");
  if (
    timeZone &&
    timeZone.length <= MAX_TIME_ZONE_LENGTH &&
    isValidTimeZone(timeZone)
  ) {
    state.timeZone = timeZone;
  } else if (timeZone !== null) {
    state.notices.push("The legacy time zone was invalid; Local was used.");
  }

  if (params.has("ms")) {
    state.notices.push("Legacy milliseconds were reset to 0.");
  }

  const dst = params.get("dst");
  if (dst === "earlier" || dst === "later") {
    state.dst = dst;
  } else if (dst !== null) {
    state.notices.push("The legacy DST choice was invalid and was ignored.");
  }

  return state;
}

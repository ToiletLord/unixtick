import "./styles.css";
import {
  convertTimestamp,
  formatEpochNanoseconds,
  fromEpochNanoseconds,
  positiveMod,
  type ExactTimestampUnit,
} from "./core";
import {
  dateTimeAdapter,
  type DateTimeError,
  type LocalDateTimeInput,
  type ZonedDateTimeValue,
} from "./datetime/adapter";
import { getBrowserTimeZoneList } from "./datetime/time-zones";
import {
  parseLegacyHash,
  type LegacyDstChoice,
} from "./legacy-hash";

const UNIT_LABELS: Record<ExactTimestampUnit, string> = {
  s: "seconds",
  ms: "milliseconds",
  us: "microseconds",
  ns: "nanoseconds",
};

const copyTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();
const localTimeZone = resolveLocalTimeZone();
const zones = getBrowserTimeZoneList().filter(isValidTimeZone);
if (!zones.includes(localTimeZone)) zones.splice(1, 0, localTimeZone);

let timestampTimer: ReturnType<typeof setTimeout> | undefined;
let dateTimer: ReturnType<typeof setTimeout> | undefined;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
let selectedDstChoice: LegacyDstChoice | null = null;
let zoneMatches = zones.slice(0, 80);
let activeZoneIndex = -1;

function elementById<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing required element: ${id}`);
  return element as T;
}

const timestampInput = elementById<HTMLInputElement>("timestamp-input");
const timestampFeedback = elementById<HTMLElement>("timestamp-feedback");
const timestampResults = elementById<HTMLElement>("timestamp-results");
const clearTimestampButton = elementById<HTMLButtonElement>("clear-timestamp");
const dateInput = elementById<HTMLInputElement>("date-input");
const timeInput = elementById<HTMLInputElement>("time-input");
const dateFeedback = elementById<HTMLElement>("date-feedback");
const dateResults = elementById<HTMLElement>("date-results");
const dateZoneInput = elementById<HTMLInputElement>("date-zone");
const dateZoneTrigger = elementById<HTMLButtonElement>("date-zone-trigger");
const dateZoneValue = elementById<HTMLElement>("date-zone-value");
const dateZonePopover = elementById<HTMLElement>("date-zone-popover");
const dateZoneSearch = elementById<HTMLInputElement>("date-zone-search");
const dateZoneOptions = elementById<HTMLElement>("date-zone-options");
const dateZoneEmpty = elementById<HTMLElement>("date-zone-empty");
const liveRegion = elementById<HTMLElement>("live-region");
const toast = elementById<HTMLElement>("toast");

function resolveLocalTimeZone(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return resolved && isValidTimeZone(resolved) ? resolved : "UTC";
  } catch {
    return "UTC";
  }
}

function isValidTimeZone(timeZone: string): boolean {
  return (
    timeZone.length > 0 &&
    timeZone.length <= 80 &&
    dateTimeAdapter.instantToZoned(0n, timeZone).ok
  );
}

function pad(value: number, width = 2): string {
  return String(value).padStart(width, "0");
}

function fractionalDigits(unit: ExactTimestampUnit): number {
  if (unit === "ms") return 3;
  if (unit === "us") return 6;
  if (unit === "ns") return 9;
  return 0;
}

function formatZoned(
  value: ZonedDateTimeValue,
  epochNanoseconds: bigint,
  unit: ExactTimestampUnit,
): string {
  const digits = fractionalDigits(unit);
  const fraction = positiveMod(epochNanoseconds, 1_000_000_000n)
    .toString()
    .padStart(9, "0")
    .slice(0, digits);
  const base = `${pad(value.year, 4)}-${pad(value.month)}-${pad(value.day)} ${pad(value.hour)}:${pad(value.minute)}:${pad(value.second)}`;
  return `${base}${digits ? `.${fraction}` : ""} ${value.offset} (${value.timeZone})`;
}

function formatUtc(iso: string): string {
  return iso.replace("T", " ").replace(/Z$/, " UTC");
}

function formatOffset(timeZone: string): string {
  const result = dateTimeAdapter.instantToZoned(
    BigInt(Date.now()) * 1_000_000n,
    timeZone,
  );
  if (!result.ok) return "UTC offset unavailable";
  return result.value.offset === "+00:00" ? "UTC" : `UTC${result.value.offset}`;
}

function formatRelative(epochNanoseconds: bigint): string {
  const epochMilliseconds = Number(fromEpochNanoseconds(epochNanoseconds, "ms"));
  const seconds = Math.round((epochMilliseconds - Date.now()) / 1000);
  const absolute = Math.abs(seconds);
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (absolute < 60) return formatter.format(seconds, "second");
  if (absolute < 3_600) return formatter.format(Math.round(seconds / 60), "minute");
  if (absolute < 86_400) return formatter.format(Math.round(seconds / 3_600), "hour");
  if (absolute < 2_592_000) return formatter.format(Math.round(seconds / 86_400), "day");
  if (absolute < 31_536_000) {
    return formatter.format(Math.round(seconds / 2_592_000), "month");
  }
  return formatter.format(Math.round(seconds / 31_536_000), "year");
}

function groupedInteger(value: string): string {
  const sign = value.startsWith("-") ? "−" : "";
  const digits = value.replace(/^[+-]/, "");
  return `${sign}${digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

function setInvalid(control: HTMLElement, invalid: boolean): void {
  control.setAttribute("aria-invalid", String(invalid));
}

function showAlert(
  host: HTMLElement,
  title: string,
  message: string,
  kind: "error" | "waiting" = "error",
): void {
  const alert = document.createElement("div");
  alert.className = `alert ${kind}`;
  alert.setAttribute("role", kind === "error" ? "alert" : "status");
  const strong = document.createElement("strong");
  strong.textContent = title;
  const detail = document.createElement("span");
  detail.textContent = message;
  alert.append(strong, detail);
  host.replaceChildren(alert);
}

function showDetection(unit: ExactTimestampUnit, confidence: "high" | "low"): void {
  const detection = document.createElement("div");
  detection.className = `detection${confidence === "low" ? " warning" : ""}`;
  const dot = document.createElement("span");
  dot.className = "status-dot";
  dot.setAttribute("aria-hidden", "true");
  detection.append(dot, `Detected: ${UNIT_LABELS[unit]} · ${confidence === "high" ? "High" : "Low"} confidence`);
  if (confidence === "low") {
    const warning = document.createElement("p");
    warning.textContent =
      "This timestamp may use a different unit. Check the detected unit.";
    detection.append(warning);
  }
  timestampFeedback.replaceChildren(detection);
}

function createCopyButton(targetId: string, label: string, value: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.className = "icon-button";
  button.type = "button";
  button.dataset.copyTarget = targetId;
  button.dataset.copyValue = value;
  button.setAttribute("aria-label", `Copy ${label}`);
  button.title = `Copy ${label}`;
  const icon = document.createElement("i");
  icon.className = "copy-glyph";
  icon.setAttribute("aria-hidden", "true");
  button.append(icon);
  return button;
}

function appendResultRow(
  host: HTMLElement,
  id: string,
  label: string,
  value: string,
  copyValue = value,
  primary = false,
): void {
  const row = document.createElement("div");
  row.className = `result-row${primary ? " primary-result" : ""}`;
  const labelElement = document.createElement("span");
  labelElement.className = "result-label";
  labelElement.textContent = label;
  const valueElement = document.createElement("div");
  valueElement.className = "result-value";
  valueElement.id = id;
  valueElement.tabIndex = 0;
  valueElement.textContent = value;
  row.append(labelElement, valueElement, createCopyButton(id, label, copyValue));
  host.append(row);
}

function beginResults(host: HTMLElement): void {
  const heading = document.createElement("div");
  heading.className = "results-heading";
  const title = document.createElement("h3");
  title.textContent = "Result";
  heading.append(title);
  host.replaceChildren(heading);
}

function renderTimestamp(): void {
  const raw = timestampInput.value.trim();
  clearTimestampButton.hidden = raw.length === 0;
  timestampFeedback.replaceChildren();
  timestampResults.replaceChildren();
  setInvalid(timestampInput, false);
  if (!raw) return;

  const result = convertTimestamp(raw, "auto");
  if (!result.ok) {
    setInvalid(timestampInput, true);
    if (result.error.code === "INVALID_INTEGER") {
      showAlert(
        timestampFeedback,
        "Enter a whole number.",
        "Decimals, commas, scientific notation and letters are not supported.",
      );
    } else {
      showAlert(
        timestampFeedback,
        "This timestamp is outside the supported range.",
        "Check the detected unit or input range. Supported years are 0001–9999.",
      );
    }
    return;
  }

  const local = dateTimeAdapter.instantToZoned(
    result.value.epochNanoseconds,
    localTimeZone,
  );
  if (!local.ok) {
    setInvalid(timestampInput, true);
    showAlert(
      timestampFeedback,
      "Unable to display this timestamp.",
      "Check the input range and try again.",
    );
    return;
  }

  showDetection(result.value.unit, result.value.confidence ?? "low");
  beginResults(timestampResults);
  appendResultRow(
    timestampResults,
    "result-utc",
    "UTC",
    formatUtc(result.value.iso),
    result.value.iso,
    true,
  );
  appendResultRow(
    timestampResults,
    "result-local",
    `Local · ${localTimeZone}`,
    formatZoned(local.value, result.value.epochNanoseconds, result.value.unit),
    formatZoned(local.value, result.value.epochNanoseconds, result.value.unit),
    true,
  );
  appendResultRow(
    timestampResults,
    "result-iso",
    "ISO 8601",
    result.value.iso,
  );

  const context = document.createElement("div");
  context.className = "result-context";
  const relative = document.createElement("span");
  relative.append("Relative ");
  const relativeValue = document.createElement("strong");
  relativeValue.textContent = formatRelative(result.value.epochNanoseconds);
  relative.append(relativeValue);
  const interpretation = document.createElement("span");
  interpretation.append("Interpreted as ");
  const interpretationValue = document.createElement("strong");
  interpretationValue.textContent = groupedInteger(result.value.normalizedInput);
  interpretation.append(
    interpretationValue,
    ` ${UNIT_LABELS[result.value.unit]}`,
  );
  context.append(relative, interpretation);
  timestampResults.append(context);

  const actions = document.createElement("div");
  actions.className = "result-actions";
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "text-button";
  clear.textContent = "Clear";
  clear.addEventListener("click", clearTimestamp);
  actions.append(clear);
  timestampResults.append(actions);
  liveRegion.textContent = "Timestamp conversion updated";
}

function clearTimestamp(): void {
  timestampInput.value = "";
  renderTimestamp();
  timestampInput.focus();
}

function parseDateTimeFields(): LocalDateTimeInput | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateInput.value);
  const timeMatch = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(timeInput.value);
  if (!dateMatch || !timeMatch) return null;
  return {
    year: Number(dateMatch[1]),
    month: Number(dateMatch[2]),
    day: Number(dateMatch[3]),
    hour: Number(timeMatch[1]),
    minute: Number(timeMatch[2]),
    second: Number(timeMatch[3] ?? "0"),
    millisecond: 0,
  };
}

function renderAmbiguity(error: DateTimeError): LegacyDstChoice {
  const choice = selectedDstChoice ?? "earlier";
  selectedDstChoice = choice;
  const fieldset = document.createElement("fieldset");
  fieldset.className = "ambiguity-panel";
  const legend = document.createElement("legend");
  legend.textContent = "This time occurs twice";
  const guidance = document.createElement("p");
  guidance.textContent = "Choose the intended offset and instant.";
  fieldset.append(legend, guidance);
  const candidates = error.candidates ?? [];
  (["earlier", "later"] as const).forEach((value, index) => {
    const candidate = candidates[index];
    if (!candidate) return;
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "dst-candidate";
    input.value = value;
    input.checked = value === choice;
    input.addEventListener("change", () => {
      selectedDstChoice = value;
      renderDate();
    });
    const copy = document.createElement("span");
    copy.append(value === "earlier" ? "Earlier occurrence" : "Later occurrence");
    const detail = document.createElement("small");
    detail.textContent = `${candidate.offset} · ${candidate.zonedIso}`;
    copy.append(detail);
    label.append(input, copy);
    fieldset.append(label);
  });
  dateFeedback.replaceChildren(fieldset);
  return choice;
}

function showDateError(error: DateTimeError): void {
  if (error.code === "DST_NONEXISTENT") {
    showAlert(
      dateFeedback,
      "This local time does not exist.",
      "A daylight-saving transition skipped this time. Choose another local time.",
    );
  } else if (error.code === "INVALID_TIME_ZONE") {
    showAlert(
      dateFeedback,
      "Choose a valid IANA time zone.",
      "Search by region or city, such as Europe/Paris.",
    );
  } else {
    showAlert(
      dateFeedback,
      "Check the date and time.",
      "Enter a real date from year 0001 through 9999 and a valid time.",
    );
  }
}

function renderDate(): void {
  const fields = parseDateTimeFields();
  const timeZone = dateZoneInput.value;
  dateFeedback.replaceChildren();
  dateResults.replaceChildren();
  setInvalid(dateInput, false);
  setInvalid(timeInput, false);
  setInvalid(dateZoneTrigger, false);

  if (!fields) {
    setInvalid(dateInput, true);
    setInvalid(timeInput, true);
    showAlert(
      dateFeedback,
      "Check the date and time.",
      "Complete both fields using a real date and a time with seconds.",
    );
    return;
  }
  if (!isValidTimeZone(timeZone)) {
    setInvalid(dateZoneTrigger, true);
    showDateError({ code: "INVALID_TIME_ZONE" });
    return;
  }

  let result = dateTimeAdapter.zonedToInstant(fields, timeZone, "reject");
  if (!result.ok && result.error.code === "DST_AMBIGUOUS") {
    const choice = renderAmbiguity(result.error);
    result = dateTimeAdapter.zonedToInstant(fields, timeZone, choice);
  }
  if (!result.ok) {
    setInvalid(dateInput, result.error.code === "INVALID_DATE");
    setInvalid(timeInput, result.error.code === "INVALID_DATE");
    showDateError(result.error);
    return;
  }

  const seconds = fromEpochNanoseconds(
    result.value.epochNanoseconds,
    "s",
  ).toString();
  const milliseconds = fromEpochNanoseconds(
    result.value.epochNanoseconds,
    "ms",
  ).toString();
  beginResults(dateResults);
  appendResultRow(dateResults, "date-result-s", "Seconds", seconds, seconds, true);
  appendResultRow(
    dateResults,
    "date-result-ms",
    "Milliseconds",
    milliseconds,
    milliseconds,
    true,
  );
  const instant = formatEpochNanoseconds(result.value.epochNanoseconds, "s");
  const note = document.createElement("p");
  note.className = "precision-note";
  note.textContent = instant.ok
    ? `Selected instant: ${instant.value} · ${timeZone} ${result.value.offset}`
    : `Selected time zone: ${timeZone} ${result.value.offset}`;
  dateResults.append(note);
  liveRegion.textContent = "Date conversion updated";
}

function fillCurrentDate(): void {
  const timeZone = isValidTimeZone(dateZoneInput.value)
    ? dateZoneInput.value
    : localTimeZone;
  dateZoneInput.value = timeZone;
  const now = dateTimeAdapter.instantToZoned(
    BigInt(Date.now()) * 1_000_000n,
    timeZone,
  );
  if (!now.ok) return;
  dateInput.value = `${pad(now.value.year, 4)}-${pad(now.value.month)}-${pad(now.value.day)}`;
  timeInput.value = `${pad(now.value.hour)}:${pad(now.value.minute)}:${pad(now.value.second)}`;
  selectedDstChoice = null;
  refreshZoneTrigger();
  renderDate();
}

function updateClock(): void {
  if (document.hidden) return;
  const now = Date.now();
  const instant = BigInt(now) * 1_000_000n;
  const local = dateTimeAdapter.instantToZoned(instant, localTimeZone);
  elementById<HTMLElement>("clock-s").textContent = String(Math.floor(now / 1000));
  const dateTime = elementById<HTMLTimeElement>("clock-datetime");
  dateTime.textContent = local.ok
    ? formatZoned(local.value, instant, "s")
    : new Date(now).toLocaleString();
  dateTime.dateTime = new Date(now).toISOString();
}

function normalizeZoneSearch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[/_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesZone(timeZone: string, query: string): boolean {
  const haystack = normalizeZoneSearch(timeZone);
  return normalizeZoneSearch(query)
    .split(" ")
    .filter(Boolean)
    .every((token) => haystack.includes(token));
}

function zoneDisplayLabel(timeZone: string): string {
  return timeZone === localTimeZone ? `Local · ${timeZone}` : timeZone;
}

function refreshZoneTrigger(): void {
  const timeZone = dateZoneInput.value || localTimeZone;
  dateZoneValue.textContent = zoneDisplayLabel(timeZone);
  dateZoneTrigger.title = `${timeZone} · Current offset ${formatOffset(timeZone)}`;
}

function renderZoneOptions(query: string): void {
  zoneMatches = zones.filter((zone) => !query || matchesZone(zone, query)).slice(0, 80);
  if (activeZoneIndex >= zoneMatches.length) {
    activeZoneIndex = zoneMatches.length ? zoneMatches.length - 1 : -1;
  }
  const fragment = document.createDocumentFragment();
  zoneMatches.forEach((timeZone, index) => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = `zone-option${index === activeZoneIndex ? " is-active" : ""}`;
    option.id = `date-zone-option-${index}`;
    option.dataset.zone = timeZone;
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(timeZone === dateZoneInput.value));
    const name = document.createElement("span");
    name.textContent = zoneDisplayLabel(timeZone);
    const offset = document.createElement("small");
    offset.textContent = formatOffset(timeZone);
    option.append(name, offset);
    fragment.append(option);
  });
  dateZoneOptions.replaceChildren(fragment);
  dateZoneEmpty.hidden = zoneMatches.length !== 0;
  if (activeZoneIndex >= 0) {
    dateZoneSearch.setAttribute(
      "aria-activedescendant",
      `date-zone-option-${activeZoneIndex}`,
    );
  } else {
    dateZoneSearch.removeAttribute("aria-activedescendant");
  }
}

function closeZonePicker(returnFocus = false): void {
  dateZonePopover.hidden = true;
  dateZoneTrigger.setAttribute("aria-expanded", "false");
  activeZoneIndex = -1;
  if (returnFocus) dateZoneTrigger.focus();
}

function activeZoneOption(): HTMLElement | null {
  return dateZoneOptions.querySelector<HTMLElement>(".zone-option.is-active");
}

function openZonePicker(): void {
  activeZoneIndex = Math.max(0, zones.indexOf(dateZoneInput.value));
  dateZonePopover.hidden = false;
  dateZoneTrigger.setAttribute("aria-expanded", "true");
  dateZoneSearch.value = "";
  renderZoneOptions("");
  dateZoneSearch.focus();
  requestAnimationFrame(() => activeZoneOption()?.scrollIntoView({ block: "nearest" }));
}

function moveActiveZone(direction: number): void {
  if (!zoneMatches.length) return;
  activeZoneIndex =
    (activeZoneIndex + direction + zoneMatches.length) % zoneMatches.length;
  renderZoneOptions(dateZoneSearch.value);
  activeZoneOption()?.scrollIntoView({ block: "nearest" });
}

function commitZone(timeZone: string): void {
  if (!isValidTimeZone(timeZone)) return;
  if (!zones.includes(timeZone)) zones.push(timeZone);
  dateZoneInput.value = timeZone;
  selectedDstChoice = null;
  setInvalid(dateZoneTrigger, false);
  refreshZoneTrigger();
  closeZonePicker();
  renderDate();
  liveRegion.textContent = `Time zone changed to ${timeZone}`;
}

function showLegacyNotices(notices: string[]): void {
  const notice = elementById<HTMLElement>("legacy-notice");
  notice.hidden = notices.length === 0;
  notice.textContent = notices.join(" ");
}

function restoreLegacyHash(): void {
  const state = parseLegacyHash(window.location.hash, isValidTimeZone);
  if (state.timestampValue !== undefined) {
    timestampInput.value = state.timestampValue;
  }
  if (state.mode === "date") {
    if (state.date) dateInput.value = state.date;
    if (state.time) timeInput.value = state.time;
    if (state.timeZone) {
      dateZoneInput.value = state.timeZone;
      if (!zones.includes(state.timeZone)) zones.push(state.timeZone);
    }
    selectedDstChoice = state.dst ?? null;
  }
  showLegacyNotices(state.notices);
}

function showToast(message: string): void {
  toast.textContent = message;
  toast.hidden = false;
  liveRegion.textContent = message;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 1800);
}

function selectValue(target: HTMLElement): void {
  target.focus();
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(target);
  selection.removeAllRanges();
  selection.addRange(range);
}

function showCopyRecovery(button: HTMLElement, targetId: string): void {
  const host =
    button.closest<HTMLElement>(".result-row") ??
    button.closest<HTMLElement>(".hero-current") ??
    button.parentElement;
  if (!host) return;
  host.querySelector(".copy-recovery")?.remove();
  const recovery = document.createElement("p");
  recovery.className = "copy-recovery";
  recovery.append("Could not copy. ");
  const target = document.getElementById(targetId);
  if (target) {
    const selectButton = document.createElement("button");
    selectButton.type = "button";
    selectButton.textContent = "Select the value";
    selectButton.addEventListener("click", () => selectValue(target));
    recovery.append(selectButton, " and copy manually.");
  } else {
    recovery.append("Select the value and copy manually.");
  }
  host.append(recovery);
}

async function copyText(
  text: string,
  button: HTMLElement,
  targetId: string,
): Promise<void> {
  let copied = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch {
    copied = false;
  }
  if (!copied) {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    area.remove();
  }

  const existingTimer = copyTimers.get(button);
  if (existingTimer) clearTimeout(existingTimer);
  if (!copied) {
    showCopyRecovery(button, targetId);
    showToast("Could not copy");
    return;
  }

  const originalContent = button.dataset.originalContent ?? button.innerHTML;
  button.dataset.originalContent = originalContent;
  button.classList.add("is-copied");
  button.textContent = "Copied";
  (button.closest(".result-row") ?? button.closest(".hero-current"))
    ?.querySelector(".copy-recovery")
    ?.remove();
  showToast("Copied to clipboard");
  copyTimers.set(
    button,
    setTimeout(() => {
      button.classList.remove("is-copied");
      button.innerHTML = originalContent;
    }, 1400),
  );
}

function scheduleTimestampRender(): void {
  if (timestampTimer) clearTimeout(timestampTimer);
  const raw = timestampInput.value.trim();
  clearTimestampButton.hidden = raw.length === 0;
  setInvalid(timestampInput, false);
  if (raw === "+" || raw === "-") {
    showAlert(
      timestampFeedback,
      "Waiting for a complete number…",
      "Add at least one digit.",
      "waiting",
    );
    return;
  }
  timestampTimer = setTimeout(renderTimestamp, 200);
}

function scheduleDateRender(): void {
  if (dateTimer) clearTimeout(dateTimer);
  selectedDstChoice = null;
  dateTimer = setTimeout(renderDate, 200);
}

dateZoneInput.value = localTimeZone;
fillCurrentDate();
restoreLegacyHash();
refreshZoneTrigger();
renderTimestamp();
renderDate();
updateClock();
setInterval(updateClock, 1000);

timestampInput.addEventListener("input", scheduleTimestampRender);
timestampInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    if (timestampTimer) clearTimeout(timestampTimer);
    renderTimestamp();
  }
});
clearTimestampButton.addEventListener("click", clearTimestamp);
elementById<HTMLButtonElement>("use-current-timestamp").addEventListener(
  "click",
  () => {
    timestampInput.value = String(Math.floor(Date.now() / 1000));
    renderTimestamp();
  },
);
[dateInput, timeInput].forEach((input) =>
  input.addEventListener("input", scheduleDateRender),
);
elementById<HTMLButtonElement>("use-current-date").addEventListener(
  "click",
  fillCurrentDate,
);

dateZoneTrigger.addEventListener("click", () => {
  if (dateZonePopover.hidden) openZonePicker();
  else closeZonePicker();
});
dateZoneTrigger.addEventListener("keydown", (event) => {
  if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(event.key)) {
    event.preventDefault();
    openZonePicker();
    if (event.key === "ArrowUp") moveActiveZone(-1);
  }
});
dateZoneSearch.addEventListener("input", () => {
  activeZoneIndex = 0;
  renderZoneOptions(dateZoneSearch.value);
});
dateZoneSearch.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    moveActiveZone(event.key === "ArrowDown" ? 1 : -1);
  } else if (event.key === "Home" || event.key === "End") {
    event.preventDefault();
    activeZoneIndex = event.key === "Home" ? 0 : zoneMatches.length - 1;
    renderZoneOptions(dateZoneSearch.value);
    activeZoneOption()?.scrollIntoView({ block: "nearest" });
  } else if (event.key === "Enter" && activeZoneIndex >= 0) {
    event.preventDefault();
    const timeZone = zoneMatches[activeZoneIndex];
    if (timeZone) commitZone(timeZone);
    dateZoneTrigger.focus();
  } else if (event.key === "Escape") {
    event.preventDefault();
    closeZonePicker(true);
  }
});
dateZoneOptions.addEventListener("pointerdown", (event) => {
  const target = event.target as HTMLElement;
  const option = target.closest<HTMLElement>(".zone-option");
  const timeZone = option?.dataset.zone;
  if (!timeZone) return;
  event.preventDefault();
  commitZone(timeZone);
  dateZoneTrigger.focus();
});

document.addEventListener("visibilitychange", updateClock);
document.addEventListener("click", (event) => {
  const target = event.target as HTMLElement;
  if (!target.closest("#date-zone-picker")) closeZonePicker();

  const scrollButton = target.closest<HTMLElement>("[data-scroll]");
  const scrollTarget = scrollButton?.dataset.scroll;
  if (scrollTarget) {
    document.getElementById(scrollTarget)?.scrollIntoView({ behavior: "smooth" });
  }

  const copyButton = target.closest<HTMLElement>("[data-copy-target]");
  const targetId = copyButton?.dataset.copyTarget;
  if (!copyButton || !targetId) return;
  const value =
    targetId === "clock-s"
      ? String(Math.floor(Date.now() / 1000))
      : copyButton.dataset.copyValue ?? document.getElementById(targetId)?.textContent;
  if (value !== undefined && value !== null) {
    void copyText(value, copyButton, targetId);
  }
});

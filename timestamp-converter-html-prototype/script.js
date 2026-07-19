(function () {
  "use strict";

  const fallbackZones = ["UTC", "Asia/Shanghai", "Asia/Kolkata", "America/New_York", "America/Los_Angeles", "Europe/London", "Europe/Paris", "Asia/Tokyo", "Asia/Kathmandu", "Australia/Sydney", "Australia/Lord_Howe", "Pacific/Apia"];
  const unitLabels = { s: "seconds", ms: "milliseconds", us: "microseconds", ns: "nanoseconds" };
  const units = ["auto", "s", "ms", "us", "ns"];
  const $ = (id) => globalThis.document?.getElementById(id);
  const copyTimers = new WeakMap();
  const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  let zones = [];
  let mode = "timestamp";
  let paused = false;
  let clockValue = Date.now();
  let candidateIndex = 0;
  let requestedCandidate = null;
  let timestampTimer;
  let dateTimer;
  let toastTimer;
  const zonePickerState = new Map();

  function floorDiv(value, divisor) {
    let result = value / divisor;
    if (value % divisor < 0n) result -= 1n;
    return result;
  }

  function positiveMod(value, divisor) {
    const result = value % divisor;
    return result < 0n ? result + divisor : result;
  }

  function detectUnit(value) {
    const digits = value.replace(/^[+-]/, "").replace(/^0+(?=\d)/, "").length;
    if (digits <= 10) return "s";
    if (digits <= 13) return "ms";
    if (digits <= 16) return "us";
    return "ns";
  }

  function toNanoseconds(value, unit) {
    if (unit === "s") return value * 1000000000n;
    if (unit === "ms") return value * 1000000n;
    if (unit === "us") return value * 1000n;
    return value;
  }

  function isoFromNanoseconds(epochNanoseconds, precision) {
    const epochMilliseconds = floorDiv(epochNanoseconds, 1000000n);
    const numericMs = Number(epochMilliseconds);
    const date = new Date(numericMs);
    if (!Number.isFinite(numericMs) || Number.isNaN(date.getTime())) return null;
    const iso = date.toISOString();
    const base = iso.slice(0, 19);
    if (precision === "s") return base + "Z";
    const fraction = positiveMod(epochNanoseconds, 1000000000n).toString().padStart(9, "0");
    const digits = precision === "ms" ? 3 : precision === "us" ? 6 : 9;
    return base + "." + fraction.slice(0, digits) + "Z";
  }

  function isValidTimeZone(timeZone) {
    if (!timeZone || timeZone.length > 80) return false;
    try {
      new Intl.DateTimeFormat("en", { timeZone }).format(0);
      return true;
    } catch (_) {
      return false;
    }
  }

  function partsAt(epochMs, timeZone) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date(epochMs));
    const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return {
      year: String(map.year).padStart(4, "0"),
      month: map.month,
      day: map.day,
      hour: map.hour === "24" ? "00" : map.hour,
      minute: map.minute,
      second: map.second
    };
  }

  function partsIso(parts) {
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`;
  }

  function parseUtcWall(date, time) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}:\d{2}$/.test(time)) return null;
    const value = Date.parse(`${date}T${time}Z`);
    if (!Number.isFinite(value)) return null;
    const seen = new Date(value).toISOString().slice(0, 19);
    return seen === `${date}T${time}` ? value : null;
  }

  function offsetMilliseconds(epochMs, timeZone) {
    const wholeSecond = Math.floor(epochMs / 1000) * 1000;
    const observedAsUtc = Date.parse(partsIso(partsAt(wholeSecond, timeZone)) + "Z");
    return observedAsUtc - wholeSecond;
  }

  function offsetLabel(epochMs, timeZone) {
    const minutes = Math.round(offsetMilliseconds(epochMs, timeZone) / 60000);
    const sign = minutes < 0 ? "−" : "+";
    const absolute = Math.abs(minutes);
    return `UTC${sign}${String(Math.floor(absolute / 60)).padStart(2, "0")}:${String(absolute % 60).padStart(2, "0")}`;
  }

  function formatInZone(epochMs, timeZone) {
    const readable = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h12"
    }).format(new Date(epochMs));
    return `${readable} · ${offsetLabel(epochMs, timeZone)}`;
  }

  function findWithTemporal(date, time, timeZone) {
    const TemporalApi = globalThis.Temporal;
    if (!TemporalApi || !TemporalApi.ZonedDateTime) return null;
    const [year, month, day] = date.split("-").map(Number);
    const [hour, minute, second] = time.split(":").map(Number);
    const fields = { timeZone, year, month, day, hour, minute, second, millisecond: 0 };
    const candidates = [];
    for (const disambiguation of ["earlier", "later"]) {
      try {
        const zoned = TemporalApi.ZonedDateTime.from(fields, { disambiguation });
        const plain = zoned.toPlainDateTime();
        if (plain.year === year && plain.month === month && plain.day === day && plain.hour === hour && plain.minute === minute && plain.second === second) {
          candidates.push(Number(zoned.epochMilliseconds));
        }
      } catch (_) {}
    }
    return [...new Set(candidates)].sort((a, b) => a - b);
  }

  function findWithIntl(date, time, timeZone) {
    const targetAsUtc = parseUtcWall(date, time);
    if (targetAsUtc === null) return [];
    if (timeZone === "UTC") return [targetAsUtc];
    const offsets = new Set();
    for (let hours = -72; hours <= 72; hours += 6) {
      offsets.add(offsetMilliseconds(targetAsUtc + hours * 3600000, timeZone));
    }
    return [...new Set([...offsets].map((offset) => targetAsUtc - offset))]
      .filter((candidate) => partsIso(partsAt(candidate, timeZone)) === `${date}T${time}`)
      .sort((a, b) => a - b);
  }

  const dateTimeEngine = {
    zonedToCandidates(date, time, timeZone) {
      const temporalResult = findWithTemporal(date, time, timeZone);
      return temporalResult === null ? findWithIntl(date, time, timeZone) : temporalResult;
    }
  };

  function relativeFromNow(epochMs) {
    const seconds = Math.round((epochMs - Date.now()) / 1000);
    const absolute = Math.abs(seconds);
    const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
    if (absolute < 60) return formatter.format(seconds, "second");
    if (absolute < 3600) return formatter.format(Math.round(seconds / 60), "minute");
    if (absolute < 86400) return formatter.format(Math.round(seconds / 3600), "hour");
    if (absolute < 2592000) return formatter.format(Math.round(seconds / 86400), "day");
    if (absolute < 31536000) return formatter.format(Math.round(seconds / 2592000), "month");
    return formatter.format(Math.round(seconds / 31536000), "year");
  }

  function currentFields(epochMs, timeZone) {
    const parts = partsAt(epochMs, timeZone);
    return {
      date: `${parts.year}-${parts.month}-${parts.day}`,
      time: `${parts.hour}:${parts.minute}:${parts.second}`,
      milliseconds: String(((epochMs % 1000) + 1000) % 1000)
    };
  }

  function escapeAttribute(value) {
    return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }

  function copyButton(target, label, copyValue) {
    const value = copyValue === undefined ? "" : ` data-copy-value="${escapeAttribute(copyValue)}"`;
    return `<button class="icon-button" type="button" data-copy-target="${target}"${value} aria-label="Copy ${label}" title="Copy ${label}"><i class="copy-glyph" aria-hidden="true"></i></button>`;
  }

  function resultRow(id, label, value, primary, copyValue) {
    return `<div class="result-row${primary ? " primary-result" : ""}"><div class="result-copy"><span class="result-label">${label}</span>${copyButton(id, label, copyValue === undefined ? value : copyValue)}</div><div class="result-value" id="${id}" tabindex="0">${value}</div></div>`;
  }

  function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.hidden = false;
    $("live-region").textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 1800);
  }

  function selectValue(target) {
    target.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(target);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function showCopyRecovery(button, targetId) {
    const host = button.closest(".result-row, .current-value") || button.parentElement;
    host.querySelector(".copy-recovery")?.remove();
    const recovery = document.createElement("p");
    recovery.className = "copy-recovery";
    recovery.textContent = "Could not copy. ";
    if (targetId && $(targetId)) {
      const selectButton = document.createElement("button");
      selectButton.type = "button";
      selectButton.textContent = "Select value";
      selectButton.addEventListener("click", () => selectValue($(targetId)));
      recovery.appendChild(selectButton);
    } else {
      recovery.append("Select the value and copy it manually.");
    }
    host.appendChild(recovery);
  }

  async function copyText(text, button, targetId, successMessage) {
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch (_) {}
    if (!copied) {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      copied = document.execCommand("copy");
      area.remove();
    }
    clearTimeout(copyTimers.get(button));
    if (copied) {
      const originalContent = button.dataset.originalContent || button.innerHTML;
      button.dataset.originalContent = originalContent;
      button.classList.add("is-copied");
      button.innerHTML = '<span aria-hidden="true">✓</span>';
      button.closest(".result-row, .current-value")?.querySelector(".copy-recovery")?.remove();
      showToast(successMessage || "Copied to clipboard");
      copyTimers.set(button, setTimeout(() => {
        button.classList.remove("is-copied");
        button.innerHTML = originalContent;
      }, 1400));
    } else {
      showCopyRecovery(button, targetId);
      showToast("Could not copy");
    }
  }

  function selectedUnit() {
    return $("unit-select").value;
  }

  function validZoneFrom(input) {
    return isValidTimeZone(input.value.trim()) ? input.value.trim() : null;
  }

  function setInvalid(input, invalid) {
    input.setAttribute("aria-invalid", String(invalid));
  }

  function setZoneInvalid(id, invalid) {
    $(id + "-trigger").setAttribute("aria-invalid", String(invalid));
  }

  function normalizeZoneSearch(value) {
    return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\/_-]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function zoneMatches(zone, query) {
    const normalized = normalizeZoneSearch(zone);
    const aliases = {
      "america/new_york": "nyc eastern",
      "america/los_angeles": "la pacific",
      "asia/shanghai": "beijing china",
      "europe/london": "uk britain"
    };
    const haystack = `${normalized} ${aliases[zone.toLowerCase()] || ""}`;
    return normalizeZoneSearch(query).split(" ").every((token) => haystack.includes(token));
  }

  function zoneDisplayLabel(zone) {
    return `${zone === localZone ? "Local · " : ""}${zone}`;
  }

  function refreshZoneTriggers() {
    for (const id of ["display-zone", "date-zone"]) {
      const zone = $(id).value || localZone;
      $(id + "-value").textContent = zoneDisplayLabel(zone);
      $(id + "-trigger").title = `${zone} · Current offset ${offsetLabel(Date.now(), zone)}`;
    }
  }

  function renderZoneOptions(id, query) {
    const state = zonePickerState.get(id);
    const selected = $(id).value;
    const matches = zones.filter((zone) => !query || zoneMatches(zone, query)).slice(0, 80);
    state.matches = matches;
    if (state.activeIndex >= matches.length) state.activeIndex = matches.length ? matches.length - 1 : -1;
    const container = $(id + "-options");
    const fragment = document.createDocumentFragment();
    matches.forEach((zone, index) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "zone-option" + (index === state.activeIndex ? " is-active" : "");
      option.id = `${id}-option-${index}`;
      option.dataset.zone = zone;
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", String(zone === selected));
      const name = document.createElement("span");
      name.textContent = zoneDisplayLabel(zone);
      const offset = document.createElement("small");
      offset.textContent = offsetLabel(Date.now(), zone);
      option.append(name, offset);
      fragment.appendChild(option);
    });
    container.replaceChildren(fragment);
    $(id + "-empty").hidden = matches.length !== 0;
    const search = $(id + "-search");
    if (state.activeIndex >= 0) search.setAttribute("aria-activedescendant", `${id}-option-${state.activeIndex}`);
    else search.removeAttribute("aria-activedescendant");
  }

  function closeZonePicker(id, returnFocus = false) {
    const state = zonePickerState.get(id);
    if (!state) return;
    $(id + "-popover").hidden = true;
    $(id + "-trigger").setAttribute("aria-expanded", "false");
    state.open = false;
    state.activeIndex = -1;
    if (returnFocus) $(id + "-trigger").focus();
  }

  function closeOtherZonePickers(exceptId) {
    for (const id of zonePickerState.keys()) if (id !== exceptId) closeZonePicker(id);
  }

  function openZonePicker(id) {
    const state = zonePickerState.get(id);
    closeOtherZonePickers(id);
    state.open = true;
    state.activeIndex = Math.max(0, zones.indexOf($(id).value));
    $(id + "-popover").hidden = false;
    $(id + "-trigger").setAttribute("aria-expanded", "true");
    const search = $(id + "-search");
    search.value = "";
    renderZoneOptions(id, "");
    search.focus();
    requestAnimationFrame(() => containerActiveOption(id)?.scrollIntoView({ block: "nearest" }));
  }

  function containerActiveOption(id) {
    return $(id + "-options").querySelector(".zone-option.is-active");
  }

  function moveZoneActive(id, direction) {
    const state = zonePickerState.get(id);
    if (!state.matches.length) return;
    state.activeIndex = (state.activeIndex + direction + state.matches.length) % state.matches.length;
    renderZoneOptions(id, $(id + "-search").value);
    containerActiveOption(id)?.scrollIntoView({ block: "nearest" });
  }

  function commitZone(zone, sourceId) {
    if (!isValidTimeZone(zone)) return false;
    if (!zones.includes(zone)) zones.push(zone);
    for (const id of ["display-zone", "date-zone"]) {
      $(id).value = zone;
      setZoneInvalid(id, false);
    }
    refreshZoneTriggers();
    closeZonePicker(sourceId);
    candidateIndex = 0;
    renderTimestamp();
    renderDate();
    $("live-region").textContent = `Time zone changed to ${zone}`;
    return true;
  }

  function initializeZonePicker(id) {
    zonePickerState.set(id, { open: false, activeIndex: -1, matches: [] });
    const trigger = $(id + "-trigger");
    const search = $(id + "-search");
    trigger.addEventListener("click", () => zonePickerState.get(id).open ? closeZonePicker(id) : openZonePicker(id));
    trigger.addEventListener("keydown", (event) => {
      if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(event.key)) {
        event.preventDefault();
        openZonePicker(id);
        if (event.key === "ArrowUp") moveZoneActive(id, -1);
      }
    });
    search.addEventListener("input", () => {
      const state = zonePickerState.get(id);
      state.activeIndex = 0;
      renderZoneOptions(id, search.value);
    });
    search.addEventListener("keydown", (event) => {
      const state = zonePickerState.get(id);
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        moveZoneActive(id, event.key === "ArrowDown" ? 1 : -1);
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        state.activeIndex = event.key === "Home" ? 0 : state.matches.length - 1;
        renderZoneOptions(id, search.value);
        containerActiveOption(id)?.scrollIntoView({ block: "nearest" });
      } else if (event.key === "Enter" && state.activeIndex >= 0) {
        event.preventDefault();
        commitZone(state.matches[state.activeIndex], id);
        trigger.focus();
      } else if (event.key === "Escape") {
        event.preventDefault();
        closeZonePicker(id, true);
      }
    });
    $(id + "-options").addEventListener("pointerdown", (event) => {
      const option = event.target.closest(".zone-option");
      if (!option) return;
      event.preventDefault();
      commitZone(option.dataset.zone, id);
      trigger.focus();
    });
  }

  function groupedInteger(value) {
    const normalized = BigInt(value).toString();
    const sign = normalized.startsWith("-") ? "−" : normalized.startsWith("+") ? "+" : "";
    const digits = normalized.replace(/^[+-]/, "");
    return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function renderTimestamp() {
    const raw = $("timestamp-input").value.trim();
    const feedback = $("timestamp-feedback");
    const results = $("timestamp-results");
    $("clear-timestamp").hidden = !raw;
    feedback.innerHTML = "";
    setInvalid($("timestamp-input"), false);
    setZoneInvalid("display-zone", false);
    if (!raw) {
      results.innerHTML = "";
      return;
    }
    if (!/^[+-]?\d+$/.test(raw)) {
      setInvalid($("timestamp-input"), true);
      feedback.innerHTML = '<div class="alert error" role="alert"><strong>Enter a whole number.</strong><span>Decimals, commas and letters are not supported.</span></div>';
      results.innerHTML = "";
      return;
    }
    const zone = validZoneFrom($("display-zone"));
    if (!zone) {
      setZoneInvalid("display-zone", true);
      feedback.innerHTML = '<div class="alert error" role="alert"><strong>Choose a valid IANA time zone.</strong><span>Search by region or city, such as Europe/Paris.</span></div>';
      results.innerHTML = "";
      return;
    }
    try {
      const unitChoice = selectedUnit();
      const unit = unitChoice === "auto" ? detectUnit(raw) : unitChoice;
      const nanoseconds = toNanoseconds(BigInt(raw), unit);
      const epochMs = Number(floorDiv(nanoseconds, 1000000n));
      const iso = isoFromNanoseconds(nanoseconds, unit);
      const year = new Date(epochMs).getUTCFullYear();
      if (!iso || !Number.isFinite(epochMs) || year < 1 || year > 9999) throw new Error("range");
      if (unitChoice === "auto") {
        const confidence = year >= 2000 && year <= 2100 ? "High confidence" : "Low confidence";
        feedback.innerHTML = `<div class="detection${confidence === "Low confidence" ? " warning" : ""}"><span class="status-dot" aria-hidden="true"></span>Detected: ${unitLabels[unit]} · ${confidence}${confidence === "Low confidence" ? "<p>This timestamp may use a different unit. Check the detected unit.</p>" : ""}</div>`;
      } else {
        feedback.innerHTML = `<div class="detection"><span class="status-dot" aria-hidden="true"></span>Interpreted as: ${unitLabels[unit]} · Manually selected</div>`;
      }
      const utcReadable = iso.replace("T", " ").replace("Z", " UTC");
      results.innerHTML = '<div class="results-heading"><h2>Conversion result</h2><span>One instant, multiple representations</span></div>' +
        `<p class="interpretation-row">Unit interpretation: <strong>${groupedInteger(raw)}</strong> ${unitLabels[unit]}</p>` +
        resultRow("result-utc", "UTC", utcReadable, true, iso) +
        resultRow("result-zone", `${zone} · ${offsetLabel(epochMs, zone)}`, formatInZone(epochMs, zone), true, `${iso}[${zone}]`) +
        resultRow("result-iso", "ISO 8601", iso, false, iso) +
        `<div class="relative-row"><span>Relative time</span><strong>${relativeFromNow(epochMs)}</strong></div>` +
        '<div class="result-actions"><button type="button" class="primary-button" id="share-result">Share result</button><button type="button" class="text-button" id="clear-results">Clear</button></div>' +
        '<p class="share-explainer">The link contains the current timestamp, unit and time zone.</p>';
      $("clear-results").addEventListener("click", clearTimestamp);
      $("share-result").addEventListener("click", (event) => shareTimestamp(event.currentTarget, raw, unitChoice, zone));
      $("live-region").textContent = "Conversion updated";
    } catch (_) {
      setInvalid($("timestamp-input"), true);
      feedback.innerHTML = '<div class="alert error" role="alert"><strong>This timestamp is outside the supported range.</strong><span>Check the value or choose a different unit. Supported years are 0001–9999.</span></div>';
      results.innerHTML = "";
    }
  }

  function clearTimestamp() {
    $("timestamp-input").value = "";
    renderTimestamp();
    $("timestamp-input").focus();
  }

  function validateDateFields() {
    const date = $("date-input").value;
    const time = $("time-input").value;
    const msText = $("ms-input").value;
    const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(date) && parseUtcWall(date, "00:00:00") !== null;
    const timeValid = /^\d{2}:\d{2}:\d{2}$/.test(time) && parseUtcWall("2000-01-01", time) !== null;
    const msValid = /^\d{1,3}$/.test(msText) && Number(msText) >= 0 && Number(msText) <= 999;
    setInvalid($("date-input"), !dateValid);
    setInvalid($("time-input"), !timeValid);
    setInvalid($("ms-input"), !msValid);
    return { date, time, msText, dateValid, timeValid, msValid };
  }

  function renderDate() {
    const values = validateDateFields();
    const zone = validZoneFrom($("date-zone"));
    const feedback = $("date-feedback");
    const results = $("date-results");
    feedback.innerHTML = "";
    setZoneInvalid("date-zone", !zone);
    if (!values.dateValid || !values.timeValid || !values.msValid || !zone) {
      const field = !values.dateValid ? "date" : !values.timeValid ? "time" : !values.msValid ? "milliseconds" : "time zone";
      feedback.innerHTML = `<div class="alert error" role="alert"><strong>Check the ${field} field.</strong><span>Enter a real date and time, milliseconds from 0 to 999, and a valid IANA time zone.</span></div>`;
      results.innerHTML = "";
      return;
    }
    try {
      const candidates = dateTimeEngine.zonedToCandidates(values.date, values.time, zone).map((value) => value + Number(values.msText));
      if (!candidates.length) {
        feedback.innerHTML = '<div class="alert error" role="alert"><strong>This local time does not exist.</strong><span>A daylight-saving transition may have skipped this time. Choose another local time.</span></div>';
        results.innerHTML = "";
        return;
      }
      if (requestedCandidate && candidates.length > 1) candidateIndex = requestedCandidate === "later" ? 1 : 0;
      requestedCandidate = null;
      candidateIndex = Math.min(candidateIndex, candidates.length - 1);
      if (candidates.length > 1) {
        feedback.innerHTML = '<fieldset class="ambiguity-panel"><legend>This time occurs twice</legend><p>Choose the intended offset and instant.</p>' + candidates.map((value, index) => `<label><input type="radio" name="candidate" value="${index}" ${index === candidateIndex ? "checked" : ""}><span>${index === 0 ? "Earlier occurrence" : "Later occurrence"}<small>${offsetLabel(value, zone)} · ${new Date(value).toISOString()}</small></span></label>`).join("") + "</fieldset>";
        feedback.querySelectorAll('input[name="candidate"]').forEach((input) => input.addEventListener("change", () => { candidateIndex = Number(input.value); renderDate(); }));
      }
      const epochMs = candidates[candidateIndex];
      const milliseconds = BigInt(epochMs);
      const seconds = floorDiv(milliseconds, 1000n).toString();
      const ms = milliseconds.toString();
      const microseconds = (milliseconds * 1000n).toString();
      const nanoseconds = (milliseconds * 1000000n).toString();
      results.innerHTML = '<div class="results-heading"><h2>Conversion result</h2><span>Input precision: milliseconds</span></div>' +
        resultRow("date-result-s", "Seconds", seconds, true, seconds) +
        resultRow("date-result-ms", "Milliseconds", ms, true, ms) +
        resultRow("date-result-us", "Microseconds · zero-padded", microseconds, false, microseconds) +
        resultRow("date-result-ns", "Nanoseconds · zero-padded", nanoseconds, false, nanoseconds) +
        `<p class="precision-note">Selected instant: ${new Date(epochMs).toISOString()} · ${zone} ${offsetLabel(epochMs, zone)}. µs and ns are derived from millisecond input.</p>` +
        '<div class="result-actions"><button type="button" class="primary-button" id="share-date-result">Share result</button></div>' +
        '<p class="share-explainer">The link contains the current date, time, milliseconds and time zone.</p>';
      $("share-date-result").addEventListener("click", (event) => shareDate(event.currentTarget, values, zone, candidates.length));
      $("live-region").textContent = "Conversion updated";
    } catch (_) {
      feedback.innerHTML = '<div class="alert error" role="alert"><strong>Unable to convert this date.</strong><span>Check the date, time and selected time zone.</span></div>';
      results.innerHTML = "";
    }
  }

  function buildShareUrl(params) {
    return window.location.href.split("#")[0] + "#" + new URLSearchParams(params).toString();
  }

  function shareTimestamp(button, raw, unit, zone) {
    copyText(buildShareUrl({ mode: "timestamp", value: raw, unit, tz: zone }), button, null, "Share link copied");
  }

  function shareDate(button, values, zone, candidateCount) {
    const params = { mode: "date", date: values.date, time: values.time, ms: values.msText, tz: zone };
    if (candidateCount > 1) params.dst = candidateIndex === 0 ? "earlier" : "later";
    copyText(buildShareUrl(params), button, null, "Share link copied");
  }

  function setMode(nextMode, moveFocus) {
    mode = nextMode === "date" ? "date" : "timestamp";
    const timestampActive = mode === "timestamp";
    $("timestamp-panel").hidden = !timestampActive;
    $("date-panel").hidden = timestampActive;
    for (const [tab, active] of [[$("timestamp-tab"), timestampActive], [$("date-tab"), !timestampActive]]) {
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    if (moveFocus) (timestampActive ? $("timestamp-input") : $("date-input")).focus();
  }

  function fillCurrentDate() {
    const now = Date.now();
    const zone = validZoneFrom($("date-zone")) || localZone;
    $("date-zone").value = zone;
    const values = currentFields(now, zone);
    $("date-input").value = values.date;
    $("time-input").value = values.time;
    $("ms-input").value = values.milliseconds;
    const candidates = dateTimeEngine.zonedToCandidates(values.date, values.time, zone).map((value) => value + Number(values.milliseconds));
    candidateIndex = Math.max(0, candidates.findIndex((value) => Math.abs(value - now) < 2));
    renderDate();
  }

  function currentValue(unit, epochMs) {
    if (unit === "s") return String(Math.floor(epochMs / 1000));
    if (unit === "ms") return String(epochMs);
    if (unit === "us") return String(epochMs) + "000";
    return String(epochMs) + "000000";
  }

  function updateClock() {
    if (document.hidden) return;
    if (!paused) clockValue = Date.now();
    for (const unit of ["s", "ms", "us", "ns"]) $("clock-" + unit).textContent = currentValue(unit, clockValue);
  }

  function populateZones() {
    let supported = [];
    try {
      supported = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
    } catch (_) {}
    zones = [...new Set(["UTC", localZone, ...supported, ...fallbackZones].filter(isValidTimeZone))];
    zones.sort((a, b) => {
      const rank = (zone) => zone === "UTC" ? 0 : zone === localZone ? 1 : 2;
      return rank(a) - rank(b) || a.localeCompare(b);
    });
    $("display-zone").value = localZone;
    $("date-zone").value = localZone;
  }

  function showShareNotice(messages) {
    const notice = $("share-notice");
    if (!messages.length) {
      notice.hidden = true;
      notice.textContent = "";
      return;
    }
    notice.textContent = messages.join(" ");
    notice.hidden = false;
  }

  function restoreHash() {
    const messages = [];
    if (!window.location.hash) return "timestamp";
    const params = new URLSearchParams(window.location.hash.slice(1));
    const hashMode = params.get("mode");
    const restoredMode = hashMode === "date" ? "date" : "timestamp";
    if (hashMode && !["timestamp", "date"].includes(hashMode)) messages.push("The shared mode was invalid; Timestamp mode was used.");
    const zone = params.get("tz");
    const safeZone = isValidTimeZone(zone) ? zone : localZone;
    if (zone && zone !== safeZone) messages.push("The shared time zone was invalid; your local zone was used.");
    if (!zones.includes(safeZone)) zones.push(safeZone);
    if (restoredMode === "timestamp") {
      const value = params.get("value");
      const unit = params.get("unit");
      if (value !== null && value.length <= 120 && /^[+-]?\d+$/.test(value)) $("timestamp-input").value = value;
      else if (value !== null) messages.push("The shared timestamp was invalid and was ignored.");
      if (units.includes(unit)) $("unit-select").value = unit;
      else if (unit) messages.push("The shared unit was invalid; Auto was used.");
    } else {
      const date = params.get("date");
      const time = params.get("time");
      const ms = params.get("ms");
      if (date && parseUtcWall(date, "00:00:00") !== null) $("date-input").value = date; else messages.push("The shared date was invalid; the current date was used.");
      if (time && parseUtcWall("2000-01-01", time) !== null) $("time-input").value = time; else messages.push("The shared time was invalid; the current time was used.");
      if (ms && /^\d{1,3}$/.test(ms) && Number(ms) <= 999) $("ms-input").value = ms; else if (ms !== null) messages.push("The shared milliseconds were invalid; the current value was used.");
      if (["earlier", "later"].includes(params.get("dst"))) requestedCandidate = params.get("dst");
    }
    $("display-zone").value = safeZone;
    $("date-zone").value = safeZone;
    showShareNotice(messages);
    return restoredMode;
  }

  function scheduleTimestampRender() {
    clearTimeout(timestampTimer);
    const raw = $("timestamp-input").value.trim();
    $("clear-timestamp").hidden = !raw;
    setInvalid($("timestamp-input"), false);
    if (raw === "+" || raw === "-") {
      $("timestamp-feedback").innerHTML = '<div class="alert waiting" role="status">Waiting for a complete number…</div>';
      return;
    }
    $("timestamp-feedback").innerHTML = '<div class="alert waiting" role="status">Updating…</div>';
    timestampTimer = setTimeout(renderTimestamp, 200);
  }

  function scheduleDateRender() {
    clearTimeout(dateTimer);
    dateTimer = setTimeout(renderDate, 200);
  }

  function handleTabKey(event) {
    const tabs = [$("timestamp-tab"), $("date-tab")];
    const index = tabs.indexOf(event.currentTarget);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    setMode(next === 0 ? "timestamp" : "date", false);
    tabs[next].focus();
  }

  globalThis.TimestampConverterCore = { floorDiv, positiveMod, detectUnit, toNanoseconds, isoFromNanoseconds, normalizeZoneSearch, zoneMatches, findZonedCandidates: dateTimeEngine.zonedToCandidates };
  if (!globalThis.document) return;

  populateZones();
  initializeZonePicker("display-zone");
  initializeZonePicker("date-zone");
  const initial = currentFields(Date.now(), localZone);
  $("date-input").value = initial.date;
  $("time-input").value = initial.time;
  $("ms-input").value = initial.milliseconds;
  const restoredMode = restoreHash();
  refreshZoneTriggers();
  renderTimestamp();
  renderDate();
  setMode(restoredMode, false);
  updateClock();
  setInterval(updateClock, 200);

  $("timestamp-tab").addEventListener("click", () => setMode("timestamp", false));
  $("date-tab").addEventListener("click", () => setMode("date", false));
  $("timestamp-tab").addEventListener("keydown", handleTabKey);
  $("date-tab").addEventListener("keydown", handleTabKey);
  $("timestamp-input").addEventListener("input", scheduleTimestampRender);
  $("timestamp-input").addEventListener("keydown", (event) => { if (event.key === "Enter") { clearTimeout(timestampTimer); renderTimestamp(); } });
  $("clear-timestamp").addEventListener("click", clearTimestamp);
  $("use-current-timestamp").addEventListener("click", () => { $("timestamp-input").value = String(Math.floor(Date.now() / 1000)); $("unit-select").value = "auto"; renderTimestamp(); });
  $("unit-select").addEventListener("change", renderTimestamp);
  [$("date-input"), $("time-input"), $("ms-input")].forEach((input) => input.addEventListener("input", () => { candidateIndex = 0; scheduleDateRender(); }));
  $("use-current-date").addEventListener("click", fillCurrentDate);
  $("pause-clock").addEventListener("click", () => {
    paused = !paused;
    $("pause-clock").innerHTML = paused ? '<span class="play-glyph" aria-hidden="true"></span><span>Resume</span>' : '<span class="pause-glyph" aria-hidden="true"></span><span>Pause</span>';
    $("pause-clock").setAttribute("aria-pressed", String(paused));
    $("clock-status").classList.toggle("paused", paused);
    $("clock-status").innerHTML = `<span></span>${paused ? "Paused" : "Live"}`;
    $("live-region").textContent = paused ? "Current timestamp paused" : "Current timestamp resumed";
  });
  document.addEventListener("visibilitychange", updateClock);
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".zone-picker")) closeOtherZonePickers(null);
    const scrollButton = event.target.closest("[data-scroll]");
    if (scrollButton) $(scrollButton.dataset.scroll).scrollIntoView({ behavior: "smooth" });
    const copy = event.target.closest("[data-copy-target]");
    if (copy) {
      const targetId = copy.dataset.copyTarget;
      let value = copy.dataset.copyValue || $(targetId).textContent;
      if (/^clock-(s|ms|us|ns)$/.test(targetId)) {
        const unit = targetId.slice(6);
        const snapshot = paused ? clockValue : Date.now();
        value = currentValue(unit, snapshot);
      }
      copyText(value, copy, targetId);
    }
  });

})();

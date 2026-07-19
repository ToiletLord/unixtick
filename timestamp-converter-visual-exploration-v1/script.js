(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const zones = {
    "UTC": "UTC",
    "Asia/Shanghai": "Asia/Shanghai",
    "America/New_York": "America/New_York",
    "Europe/London": "Europe/London",
    "Asia/Tokyo": "Asia/Tokyo"
  };
  const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  zones[localZone] = localZone;
  $("local-zone-option").value = localZone;
  $("local-zone-option").textContent = `Local · ${localZone}`;
  $("zone-select").value = localZone;
  $("coordinate").textContent = `LOCAL / ${localZone.split("/")[0].toUpperCase()}`;

  function offsetLabel(date, zone) {
    if (zone === "UTC") return "UTC+00:00";
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(date);
    const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const observed = Date.parse(`${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}:${map.second}Z`);
    const minutes = Math.round((observed - Math.floor(date.getTime() / 1000) * 1000) / 60000);
    const sign = minutes < 0 ? "−" : "+";
    const absolute = Math.abs(minutes);
    return `UTC${sign}${String(Math.floor(absolute / 60)).padStart(2, "0")}:${String(absolute % 60).padStart(2, "0")}`;
  }

  function render() {
    const raw = $("timestamp-input").value.trim();
    if (!/^\d+$/.test(raw)) return;
    const choice = $("unit-select").value;
    const unit = choice === "auto" ? (raw.length > 10 ? "ms" : "s") : choice;
    const epochMs = unit === "ms" ? Number(raw) : Number(raw) * 1000;
    const date = new Date(epochMs);
    if (Number.isNaN(date.getTime())) return;
    const zone = zones[$("zone-select").value] || "UTC";
    $("result-primary").textContent = new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit" }).format(date);
    $("result-zone-label").textContent = zone;
    $("result-offset").textContent = offsetLabel(date, zone);
    $("result-utc").textContent = date.toISOString().replace("T", " ").replace(".000Z", " UTC");
    $("result-iso").textContent = date.toISOString();
    document.querySelector(".result-id").textContent = `# ${raw}`;
  }

  function updateClock() {
    const now = new Date();
    $("clock-s").textContent = String(Math.floor(now.getTime() / 1000));
    $("clock-ms").textContent = String(now.getTime());
    $("clock-local").textContent = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(now);
  }

  function setMode(mode) {
    const timestamp = mode === "timestamp";
    $("timestamp-panel").hidden = !timestamp;
    $("date-panel").hidden = timestamp;
    $("timestamp-tab").classList.toggle("active", timestamp);
    $("date-tab").classList.toggle("active", !timestamp);
    $("timestamp-tab").setAttribute("aria-selected", String(timestamp));
    $("date-tab").setAttribute("aria-selected", String(!timestamp));
  }

  $("timestamp-input").addEventListener("input", render);
  $("unit-select").addEventListener("change", render);
  $("zone-select").addEventListener("change", render);
  $("use-current").addEventListener("click", () => { $("timestamp-input").value = String(Math.floor(Date.now() / 1000)); $("unit-select").value = "auto"; render(); });
  $("timestamp-tab").addEventListener("click", () => setMode("timestamp"));
  $("date-tab").addEventListener("click", () => setMode("date"));
  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-copy]");
    if (!button) return;
    const text = $(button.dataset.copy).textContent;
    try { await navigator.clipboard.writeText(text); } catch (_) {}
    $("toast").hidden = false;
    setTimeout(() => { $("toast").hidden = true; }, 1000);
  });
  render();
  updateClock();
  setInterval(updateClock, 1000);
})();

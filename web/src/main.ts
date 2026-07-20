import "./styles.css";
import { convertTimestamp } from "./core";
import { dateTimeAdapter } from "./datetime/adapter";

const status = document.querySelector<HTMLElement>("#core-status");
const result = convertTimestamp("0", "s");
const dateResult = dateTimeAdapter.zonedToInstant(
  {
    year: 2024,
    month: 1,
    day: 1,
    hour: 0,
    minute: 0,
    second: 0,
    millisecond: 0,
  },
  "UTC",
);

if (status) {
  status.textContent =
    result.ok && dateResult.ok
      ? `Core check: ${result.value.iso}; timezone check: ${dateResult.value.epochNanoseconds}`
      : "Core check failed";
}

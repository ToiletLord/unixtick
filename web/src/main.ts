import "./styles.css";
import { convertTimestamp } from "./core";

const status = document.querySelector<HTMLElement>("#core-status");
const result = convertTimestamp("0", "s");

if (status) {
  status.textContent = result.ok
    ? `Core check: ${result.value.iso}`
    : `Core check failed: ${result.error.code}`;
}

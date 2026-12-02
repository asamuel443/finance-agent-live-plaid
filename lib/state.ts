import fs from "node:fs";
import path from "node:path";
import type { AppState } from "./types";

const dir = path.join(process.cwd(), "data");
const file = path.join(dir, "state.json");

function defaults(): AppState {
  return {
    accessToken: null,
    itemId: null,
    institutionName: null,
    cursor: null,
    transactions: {},
    overrides: {},
    connectedAt: null
  };
}

export function readState(): AppState {
  if (!fs.existsSync(file)) return defaults();
  try {
    return { ...defaults(), ...JSON.parse(fs.readFileSync(file, "utf8")) };
  } catch {
    return defaults();
  }
}

/** Writes atomically (temp file + rename) so a crash mid-write can't corrupt the saved access token. */
export function writeState(state: AppState): void {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, file);
}

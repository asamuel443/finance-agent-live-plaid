import fs from "fs";
import path from "path";

const dir = path.join(process.cwd(), "data");
const file = path.join(dir, "state.json");

function defaults() {
  return {
    accessToken: null,
    itemId: null,
    institutionName: null,
    accountId: null,
    accountName: null,
    cursor: null,
    transactions: {},
    overrides: {},
    connectedAt: null
  };
}

export function readState() {
  if (!fs.existsSync(file)) return defaults();
  try {
    return { ...defaults(), ...JSON.parse(fs.readFileSync(file, "utf8")) };
  } catch {
    return defaults();
  }
}

export function writeState(state) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(state, null, 2), { mode: 0o600 });
}

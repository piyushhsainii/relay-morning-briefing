import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const next = "node_modules/next/dist/bin/next";
if (!existsSync(next)) {
  const install = spawnSync("npm", ["ci"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (install.status !== 0) process.exit(install.status ?? 1);
}
const result = spawnSync(
  process.execPath,
  [next, "dev", "--webpack", "--hostname", "127.0.0.1"],
  { stdio: "inherit" },
);
process.exit(result.status ?? 1);

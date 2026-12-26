import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { chmod, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { test } from "node:test";
import { promisify } from "node:util";

const run = promisify(execFile);
const root = resolve(import.meta.dirname, "../..");

/**
 * Runs scripts/check-drift.sh online against a fake gh that reports every linked repo as live and
 * under its linked name, unless `answers` (shell case branches, matched first) says otherwise.
 */
async function runOnline(answers: string) {
  const dir = await mkdtemp(join(tmpdir(), "drift-online-"));
  await writeFile(
    join(dir, "gh"),
    `#!/bin/sh
fail() { echo "$1" >&2; exit 1; }
case "$*" in
  ${answers}
  *"commits?path="*) echo 2026-01-01T00:00:00Z ;;
  *"/readme"*) echo "See the site." ;;
  "repo list"*) echo tide ;;
  *"/commits?per_page"*) echo 2025-01-01T00:00:00Z ;;
  "api repos/"*" --jq"*) echo "\${2#repos/} false" ;;
  "api graphql"*) echo "[]" ;;
  *) exit 1 ;;
esac
`,
  );
  await chmod(join(dir, "gh"), 0o755);
  return run("bash", ["scripts/check-drift.sh"], {
    cwd: root,
    env: { ...process.env, PATH: `${dir}:${process.env.PATH}` },
  });
}

const tide = '"api repos/simonvanlierde/tide --jq"*)';
const monitoring = '"api repos/CMLPlatform/monitoring --jq"*)';

test("links to live repos of either owner are not reported", async () => {
  const { stdout } = await runOnline("");
  assert.doesNotMatch(stdout, /is linked but/);
});

test("a linked repo that is gone, renamed or archived is reported, whichever owner it has", async () => {
  const gone = await runOnline(`${tide} fail "gh: Not Found (HTTP 404)" ;;`);
  assert.match(gone.stdout, /`simonvanlierde\/tide` is linked but the repo does not exist/);
  const archived = await runOnline(`${monitoring} echo "CMLPlatform/monitoring true" ;;`);
  assert.match(archived.stdout, /`CMLPlatform\/monitoring` is linked but archived/);
  const moved = await runOnline(`${tide} echo "CMLPlatform/tide false" ;;`);
  assert.match(moved.stdout, /`simonvanlierde\/tide` is linked but the repo is now `CMLPlatform\/tide`/);
});

for (const [call, pattern] of [
  ["a linked repo", tide],
  ["the page's last edit", '*"commits?path="*)'],
]) {
  test(`a gh failure other than a 404 on ${call} stops the run instead of reading as a result`, async () => {
    await assert.rejects(
      runOnline(`${pattern} fail "gh: Server Error (HTTP 502)" ;;`),
      (err: { code?: number }) => err.code === 1,
    );
  });
}

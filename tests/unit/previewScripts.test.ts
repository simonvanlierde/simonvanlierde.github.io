import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { chmod, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { test } from "node:test";
import { promisify } from "node:util";

const run = promisify(execFile);
const root = resolve(import.meta.dirname, "../..");

// The account holds previews of PRs 1, 2 and 3, and two Workers the sweep must never touch.
const CURL = `#!/usr/bin/env bash
out=/dev/null method=GET prev=
for a; do
  case $prev in -X) method=$a ;; -o) out=$a ;; esac
  prev=$a
done
case $method:$a in
  DELETE:*) echo "\${a##*/}" >> "$STUB/deleted"; echo '{}' > "$out"; printf %s "\${DELETE_CODE:-200}" ;;
  *workers/scripts) echo '{"result":[{"id":"site-pr-1"},{"id":"site-pr-2"},{"id":"site-pr-3"},{"id":"site-preview"},{"id":"other-pr-2"}]}' ;;
  *workers/subdomain) echo '{"result":{"subdomain":"acct"}}' ;;
  *.workers.dev) printf %s "\${PROBE_CODE:-404}" ;;
  *) exit 1 ;;
esac
`;
// PR 1 is open and ready, 2 is closed, 3 is a draft; any other read fails.
const GH = `#!/usr/bin/env bash
case $2 in
  repos/o/r/pulls/1) pr='{"state":"open","draft":false}' ;;
  repos/o/r/pulls/2) pr='{"state":"closed","draft":false}' ;;
  repos/o/r/pulls/3) [ -z "$GH_FAIL" ] || exit 1; pr='{"state":"open","draft":true}' ;;
  *) exit 1 ;;
esac
jq -r "$4" <<< "$pr"
`;

/** Runs a script from .github/scripts against a fake curl and gh. */
async function runScript(name: string, env: Record<string, string>) {
  const dir = await mkdtemp(join(tmpdir(), "preview-"));
  for (const [file, body] of Object.entries({ curl: CURL, gh: GH })) {
    await writeFile(join(dir, file), body);
    await chmod(join(dir, file), 0o755);
  }
  const { code, stdout } = await run(join(root, ".github/scripts", name), {
    env: {
      ...process.env,
      PATH: `${dir}:${process.env.PATH}`,
      STUB: dir,
      GITHUB_OUTPUT: join(dir, "output"),
      GITHUB_STEP_SUMMARY: join(dir, "summary"),
      CLOUDFLARE_API_TOKEN: "stub",
      CLOUDFLARE_ACCOUNT_ID: "a",
      REPO: "o/r",
      SLUG: "site",
      PROBE_WAITS: "0",
      ...env,
    },
  }).then(
    (ok) => ({ code: 0, stdout: ok.stdout }),
    (error: { code: number; stdout: string }) => error,
  );
  const read = (file: string) => readFile(join(dir, file), "utf8").catch(() => "");
  return { code, stdout, output: await read("output"), deleted: (await read("deleted")).split("\n").filter(Boolean) };
}

for (const [pr, open] of [
  ["1", true],
  ["2", false],
  ["3", false],
] as const) {
  test(`the deploy check on PR ${pr} says open=${open}`, async () => {
    const { code, output } = await runScript("pr-still-open.sh", { PR: pr });
    assert.equal(code, 0);
    assert.equal(output, `open=${open}\n`);
  });
}

test("the deploy check fails when the PR cannot be read", async () => {
  const { code, output } = await runScript("pr-still-open.sh", { PR: "9" });
  assert.notEqual(code, 0);
  assert.equal(output, "");
});

test("the sweep deletes the closed and draft PRs' Workers and nothing else", async () => {
  const { code, deleted } = await runScript("preview-retire.sh", {});
  assert.equal(code, 0);
  assert.deepEqual(deleted, ["site-pr-2?force=true", "site-pr-3?force=true"]);
});

test("the sweep keeps a Worker whose PR it cannot read, and fails", async () => {
  const { code, deleted } = await runScript("preview-retire.sh", { GH_FAIL: "1" });
  assert.equal(code, 1);
  assert.deepEqual(deleted, ["site-pr-2?force=true"]);
});

test("a PR without a Worker retires cleanly", async () => {
  const { code, stdout } = await runScript("preview-retire.sh", { PRS: "7", DELETE_CODE: "404" });
  assert.equal(code, 0);
  assert.match(stdout, /site-pr-7 does not exist/);
});

test("the retire fails while the address still serves after the delete", async () => {
  const { code, stdout } = await runScript("preview-retire.sh", { PRS: "2", PROBE_CODE: "200" });
  assert.equal(code, 1);
  assert.match(stdout, /::error::https:\/\/site-pr-2\.acct\.workers\.dev answers HTTP 200/);
});

test("the retire fails when Cloudflare refuses the delete", async () => {
  const { code, stdout } = await runScript("preview-retire.sh", { PRS: "2", DELETE_CODE: "403" });
  assert.equal(code, 1);
  assert.match(stdout, /Could not delete site-pr-2 \(HTTP 403\)/);
});

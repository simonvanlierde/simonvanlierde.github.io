import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { chmod, cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { type TestContext, test } from "node:test";
import { promisify } from "node:util";

const run = promisify(execFile);
const script = resolve(import.meta.dirname, "../../.github/scripts/refresh-commit.sh");
const FILES = "data/stats.json\npublic/citations\nCITATION.cff";
const before = {
  "data/stats.json": "1",
  "public/citations/a/citation.bib": "a",
  "public/citations/b/citation.bib": "b",
  "CITATION.cff": "c",
  "README.md": "readme",
};

async function write(dir: string, files: Record<string, string>) {
  for (const [file, body] of Object.entries(files)) {
    await mkdir(dirname(join(dir, file)), { recursive: true });
    await writeFile(join(dir, file), body);
  }
}

/** A bare remote, the commit job's checkout of it, and an artifact that equals main until `edit` changes it. */
async function commitJob(t: TestContext, edit?: (artifact: string) => Promise<void>, landed?: Record<string, string>) {
  const dir = await mkdtemp(join(tmpdir(), "refresh-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const [remote, seed, checkout, artifact] = ["remote.git", "seed", "checkout", "artifact"].map((d) => join(dir, d));
  const env = {
    ...process.env,
    PATH: `${dir}:${process.env.PATH}`,
    // Only this config: the push URL leads to the bare remote, and no host setting or hook applies.
    GIT_CONFIG_GLOBAL: join(dir, "gitconfig"),
    GIT_CONFIG_NOSYSTEM: "1",
    GITHUB_REPOSITORY: "o/r",
    GITHUB_REF_NAME: "main",
    GH_TOKEN: "stub",
    FILES,
  };
  await writeFile(
    env.GIT_CONFIG_GLOBAL,
    `[url "${remote}"]\n\tinsteadOf = https://x-access-token:stub@github.com/o/r.git\n[user]\n\tname = Seed\n\temail = seed@example.org\n`,
  );
  await writeFile(join(dir, "gh"), `#!/bin/sh\necho "$*" >> "${dir}/dispatched"\n`);
  await chmod(join(dir, "gh"), 0o755);
  const git = async (cwd: string, ...args: string[]) => (await run("git", args, { cwd, env })).stdout.trim();
  const land = async (files: Record<string, string>, message: string) => {
    await write(seed, files);
    await git(seed, "add", ".");
    await git(seed, "commit", "-m", message);
    await git(seed, "push", remote, "main");
  };

  await git(dir, "init", "--bare", "-b", "main", remote);
  await git(dir, "init", "-b", "main", seed);
  await land(before, "seed");
  // Shallow, as actions/checkout leaves it.
  await git(dir, "clone", "--depth=1", `file://${remote}`, checkout);
  for (const path of FILES.split("\n")) await cp(join(seed, path), join(artifact, path), { recursive: true });
  await edit?.(artifact);
  if (landed) await land(landed, "landed");

  const { code, stdout } = await run(script, [artifact], { cwd: checkout, env }).then(
    (ok) => ({ code: 0, stdout: ok.stdout }),
    (error: { code: number; stdout: string }) => error,
  );
  return {
    code,
    stdout,
    log: (await git(remote, "log", "--format=%s", "main")).split("\n"),
    author: await git(remote, "log", "-1", "--format=%an <%ae>", "main"),
    changed: (await git(remote, "show", "--format=", "--name-status", "main")).split("\n"),
    tree: await git(remote, "ls-tree", "-r", "main"),
    dispatched: await readFile(join(dir, "dispatched"), "utf8").catch(() => ""),
  };
}

test("changed, new and deleted data files are committed as the bot, pushed and deployed", async (t) => {
  const job = await commitJob(t, async (artifact) => {
    await write(artifact, { "data/stats.json": "2", "public/citations/new/citation.bib": "n" });
    await chmod(join(artifact, "public/citations/new/citation.bib"), 0o755);
    await rm(join(artifact, "public/citations/b"), { recursive: true });
  });
  assert.equal(job.code, 0);
  assert.deepEqual(job.log, ["chore: refresh site data", "seed"]);
  assert.equal(job.author, "github-actions[bot] <github-actions[bot]@users.noreply.github.com>");
  assert.deepEqual(job.changed, [
    "M\tdata/stats.json",
    "D\tpublic/citations/b/citation.bib",
    "A\tpublic/citations/new/citation.bib",
  ]);
  assert.doesNotMatch(job.tree, /^(?!100644)/m);
  assert.equal(job.dispatched, "workflow run deploy.yml --ref main\n");
});

test("unchanged data commits and deploys nothing", async (t) => {
  const job = await commitJob(t);
  assert.equal(job.code, 0);
  assert.deepEqual(job.log, ["seed"]);
  assert.equal(job.dispatched, "");
});

test("the commit is rebased onto one that landed during the run", async (t) => {
  const job = await commitJob(t, (artifact) => write(artifact, { "data/stats.json": "2" }), { "README.md": "new" });
  assert.equal(job.code, 0);
  assert.deepEqual(job.log, ["chore: refresh site data", "landed", "seed"]);
  assert.deepEqual(job.changed, ["M\tdata/stats.json"]);
  assert.equal(job.dispatched, "workflow run deploy.yml --ref main\n");
});

test("files outside FILES stay behind, also one a ../ path left beside the artifact", async (t) => {
  const job = await commitJob(t, (artifact) =>
    write(artifact, { "data/stats.json": "2", "README.md": "x", ".github/workflows/x.yml": "x", "../x.json": "x" }),
  );
  assert.equal(job.code, 0);
  assert.deepEqual(job.changed, ["M\tdata/stats.json"]);
});

for (const [name, edit] of Object.entries<(artifact: string) => Promise<void>>({
  "a symlinked file": async (artifact) => {
    await rm(join(artifact, "CITATION.cff"));
    await symlink("/etc/hostname", join(artifact, "CITATION.cff"));
  },
  "a symlinked directory": async (artifact) => {
    await cp(join(artifact, "data"), join(artifact, "../data"), { recursive: true });
    await rm(join(artifact, "data"), { recursive: true });
    await symlink("../data", join(artifact, "data"));
  },
  "a script among the data": (artifact) => write(artifact, { "public/citations/a/x.js": "x" }),
  "a file name with a newline": (artifact) => write(artifact, { "public/citations/a/x\n::error::y.json": "x" }),
  "a missing path": (artifact) => rm(join(artifact, "CITATION.cff")),
})) {
  test(`${name} stops the run before the commit`, async (t) => {
    const job = await commitJob(t, async (artifact) => {
      await write(artifact, { "data/stats.json": "2" });
      await edit(artifact);
    });
    assert.equal(job.code, 1);
    assert.doesNotMatch(job.stdout, /^::error::y/m);
    assert.deepEqual(job.log, ["seed"]);
    assert.equal(job.dispatched, "");
  });
}

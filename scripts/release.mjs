#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const SEMVER = /^\d+\.\d+\.\d+$/;

function git(args, options = {}) {
  const result = execFileSync("git", args, {
    cwd: ROOT,
    encoding: "utf8",
    stdio: options.stdio ?? "pipe",
    ...options,
  });
  return typeof result === "string" ? result.trim() : "";
}

function fail(message) {
  console.error(`release: ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { bump: null, push: false, dryRun: false, branch: "main" };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--push") {
      args.push = true;
    } else if (arg === "--dry-run") {
      args.dryRun = true;
    } else if (arg === "--branch") {
      args.branch = argv[index + 1];
      index += 1;
    } else if (arg.startsWith("-")) {
      fail(`unknown option ${arg}`);
    } else if (args.bump) {
      fail("provide one version or bump argument");
    } else {
      args.bump = arg;
    }
  }

  if (!args.bump) {
    fail("usage: pnpm release <patch|minor|major|x.y.z> [--push] [--dry-run] [--branch main]");
  }

  return args;
}

function nextVersion(current, bump) {
  if (SEMVER.test(bump)) {
    return bump;
  }

  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(current);
  if (!match) {
    fail(`current version ${current} is not a simple SemVer`);
  }

  const [major, minor, patch] = match.slice(1).map(Number);
  if (bump === "major") {
    return `${major + 1}.0.0`;
  }
  if (bump === "minor") {
    return `${major}.${minor + 1}.0`;
  }
  if (bump === "patch") {
    return `${major}.${minor}.${patch + 1}`;
  }

  fail(`expected patch, minor, major, or x.y.z; got ${bump}`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const branch = git(["branch", "--show-current"]);

  if (branch !== args.branch) {
    fail(`releases run from ${args.branch}; current branch is ${branch || "(detached)"}`);
  }

  const dirty = git(["status", "--porcelain"]);
  if (dirty) {
    fail("working tree is not clean; commit or stash changes first");
  }

  const packagePath = path.join(ROOT, "package.json");
  const pkg = JSON.parse(readFileSync(packagePath, "utf8"));
  const current = String(pkg.version ?? "0.0.0");
  const version = nextVersion(current, args.bump);
  const tag = `v${version}`;

  if (git(["tag", "--list", tag])) {
    fail(`tag ${tag} already exists`);
  }

  console.log(`Releasing ${current} -> ${version} on ${branch}`);

  if (args.dryRun) {
    console.log(`Would update package.json, commit chore(release): ${tag}, and tag ${tag}`);
    if (args.push) {
      console.log(`Would push ${branch} and ${tag}`);
    } else {
      console.log("Dry run only; pass --push to publish after the local release commit.");
    }
    return;
  }

  pkg.version = version;
  writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`);

  git(["add", "package.json"]);
  git(["commit", "-m", `chore(release): ${tag}`], { stdio: "inherit" });
  git(["tag", "-a", tag, "-m", `Release ${tag}`], { stdio: "inherit" });

  if (args.push) {
    git(["push", "origin", branch], { stdio: "inherit" });
    git(["push", "origin", tag], { stdio: "inherit" });
    console.log(`Pushed ${tag}; the Docker release workflow will publish the images.`);
    return;
  }

  console.log(`Created ${tag}. Publish with:`);
  console.log(`  git push origin ${branch}`);
  console.log(`  git push origin ${tag}`);
  console.log("Pushing the tag triggers .github/workflows/docker-release.yml.");
}

main();

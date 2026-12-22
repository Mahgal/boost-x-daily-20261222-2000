// boost-x-daily-20261222-2000 entry program.
//
// The entry is four quote posts on X. This program audits POSTS.json
// before copying it, byte for byte, into the output directory:
//   * the file holds an object with a "posts" array of 1 to 4 items;
//   * every item is a bare https://x.com/<handle>/status/<id> address;
//   * all four posts come from one and the same account;
//   * no post id appears twice;
//   * each id's snowflake timestamp falls inside the bounty window,
//     2026-12-22T20:00:00Z through 2026-12-23T20:00:00Z.
// Anything else is a hard error with a non-zero exit, so a malformed
// list can never be handed in silently. The copy itself is exact:
// the bytes read are the bytes written, which keeps two runs of the
// program byte-identical. Node standard library only, no network.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const WINDOW_OPEN_MS = Date.parse("2026-12-22T20:00:00Z");
const WINDOW_CLOSE_MS = Date.parse("2026-12-23T20:00:00Z");
const TWITTER_EPOCH_MS = 1288834974657n;
const STATUS_URL = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

function fail(message) {
  console.error(`POSTS.json audit failed: ${message}`);
  process.exit(1);
}

function snowflakeMillis(idDigits) {
  const shifted = BigInt(idDigits) >> 22n;
  return Number(shifted + TWITTER_EPOCH_MS);
}

const botDir = process.env.MAKEFUN_BOT_DIR || ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const sourcePath = join(botDir, "POSTS.json");
const rawBytes = readFileSync(sourcePath);

let parsed;
try {
  parsed = JSON.parse(rawBytes.toString("utf8"));
} catch {
  fail("file is not valid JSON");
}

if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
  fail("top level must be an object");
}
const extraKeys = Object.keys(parsed).filter((key) => key !== "posts");
if (extraKeys.length > 0) {
  fail(`unexpected top-level keys: ${extraKeys.join(", ")}`);
}
const posts = parsed.posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  fail("posts must be an array of 1 to 4 addresses");
}

const handles = new Set();
const seenIds = new Set();
for (const entry of posts) {
  if (typeof entry !== "string") {
    fail("every post address must be a string");
  }
  const match = STATUS_URL.exec(entry);
  if (match === null) {
    fail(`not a bare x.com status address: ${entry}`);
  }
  const handle = match[1].toLowerCase();
  const id = match[2];
  handles.add(handle);
  if (seenIds.has(id)) {
    fail(`post id listed twice: ${id}`);
  }
  seenIds.add(id);
  const postedMs = snowflakeMillis(id);
  if (postedMs < WINDOW_OPEN_MS || postedMs >= WINDOW_CLOSE_MS) {
    fail(`post ${id} was made outside the bounty window`);
  }
}
if (handles.size !== 1) {
  fail("all posts must come from one account");
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), rawBytes);
console.log(
  `audited ${posts.length} posts from @${[...handles][0]}; ` +
    "POSTS.json copied unchanged",
);

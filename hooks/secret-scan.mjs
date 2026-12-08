// spare secret-scan — blocks staged diffs containing credentials
import { execFileSync } from "node:child_process";

const PATTERNS = [
  ["aws-access-key", /AKIA[0-9A-Z]{16}/],
  ["private-key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["jwt", /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ["slack-token", /xox[abprs]-[A-Za-z0-9-]{10,}/],
  ["github-pat", /gh[pousr]_[A-Za-z0-9]{36,}/],
  ["openai-key", /sk-[A-Za-z0-9_-]{20,}/],
  [
    "generic-secret",
    /\b(api[_-]?key|secret|token|password|passwd|pwd)\b\s*[:=]\s*["'][^"'\s]{8,}["']/i,
  ],
];

const PLACEHOLDER = /example|your[-_]|xxx|\*{3,}|dummy|changeme|<[^>]+>|test[-_]?(key|secret|token)/i;
const ALLOW = "spare:allow-secret";

function gitDiffStaged() {
  try {
    return execFileSync("git", ["diff", "--cached", "-U0", "--no-color"], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch {
    return "";
  }
}

const diff = gitDiffStaged();
if (diff.trim() === "") {
  console.log("✓ spare:secret-scan — nothing staged");
  process.exit(0);
}

const findings = [];
let file = "";
let allowNext = false;
for (const line of diff.split("\n")) {
  if (line.startsWith("+++ b/")) {
    file = line.slice(6).trim();
  } else if (line.startsWith("+") && !line.startsWith("+++")) {
    const content = line.slice(1);
    if (content.includes(ALLOW)) {
      allowNext = true; // marker on its own line allows the next added line
      continue;
    }
    if (allowNext || PLACEHOLDER.test(content)) {
      allowNext = false;
      continue;
    }
    for (const [kind, pattern] of PATTERNS) {
      if (pattern.test(content)) {
        // never echo the value itself
        findings.push(`  ${file}: ${kind}`);
        break;
      }
    }
  }
}

if (findings.length > 0) {
  console.error(`✗ spare:secret-scan — ${findings.length} suspected secret(s) staged:`);
  console.error(findings.join("\n"));
  console.error("  add `# spare:allow-secret` to a false positive, or remove the secret");
  process.exit(1);
}

console.log("✓ spare:secret-scan — staged diff clean");

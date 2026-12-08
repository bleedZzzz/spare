#!/usr/bin/env node
// spare benchmark runner — evaluates an agent CLI against standardized tasks
// with and without spare installed. Zero dependencies.
//
//   node benchmarks/runner.mjs --list
//   node benchmarks/runner.mjs --task tdd-gate --agent "claude -p" --mode baseline
//   node benchmarks/runner.mjs --all --agent "claude -p" --mode spare --out benchmarks/results/spare.json
//
// The agent command receives the task prompt on stdin unless the template
// contains {prompt} (path to a prompt file) or {dir} (the task workspace).
import { execSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const tasksDir = path.join(here, "tasks");

function parseArgs(argv) {
  const args = { task: "all", mode: "baseline", out: null, agent: null, keep: false };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === "--list") args.list = true;
    else if (flag === "--keep") args.keep = true;
    else if (["--task", "--mode", "--agent", "--out"].includes(flag)) args[flag.slice(2)] = argv[++i];
    else if (flag === "--all") args.task = "all";
  }
  return args;
}

function loadTasks() {
  return fs
    .readdirSync(tasksDir)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => JSON.parse(fs.readFileSync(path.join(tasksDir, file), "utf8")));
}

function writeFixture(dir, files) {
  for (const [rel, contents] of Object.entries(files)) {
    const target = path.join(dir, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, contents);
  }
}

function run(cmd, cwd, stdin) {
  return spawnSync(cmd, {
    cwd,
    encoding: "utf8",
    shell: true,
    input: stdin,
    maxBuffer: 64 * 1024 * 1024,
  });
}

function runTask(task, args) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `spare-bench-${task.id}-`));
  const record = { id: task.id, mode: args.mode, pass: false };

  try {
    writeFixture(dir, task.files ?? {});
    if (task.setup) {
      for (const command of task.setup) {
        const setup = run(command, dir);
        if (setup.status !== 0) {
          record.error = `setup failed: ${command}\n${setup.stderr}`;
          return record;
        }
      }
    }

    if (args.mode === "spare") {
      const cli = process.env.SPARE_BIN ?? "npx @sparecli/spare";
      const init = run(`${cli} init --all --yes`, dir);
      if (init.status !== 0) {
        record.error = `spare init failed\n${init.stderr}`;
        return record;
      }
    }

    const promptPath = path.join(dir, ".spare-task-prompt.txt");
    fs.writeFileSync(promptPath, task.prompt);

    if (!args.agent) throw new Error("--agent is required to run an agent (e.g. --agent \"claude -p\")");
    let template = args.agent;
    if (template.includes("{dir}") || template.includes("{prompt}")) {
      template = template.replaceAll("{dir}", dir).replaceAll("{prompt}", promptPath);
      const agent = run(template, dir);
      record.agentExit = agent.status;
      if (agent.status !== 0) return record;
    } else {
      // command without template: prompt is piped on stdin
      const agent = run(template, dir, task.prompt);
      record.agentExit = agent.status;
      if (agent.status !== 0) return record;
    }

    const verify = run(task.verify, dir);
    record.verifyExit = verify.status;
    record.pass = verify.status === 0;
    if (!record.pass) record.verifyOutput = (verify.stdout + verify.stderr).slice(-2000);
    return record;
  } finally {
    if (args.keep) console.error(`workspace kept at ${dir}`);
    else fs.rmSync(dir, { recursive: true, force: true });
  }
}

const args = parseArgs(process.argv.slice(2));
const tasks = loadTasks();

if (args.list) {
  for (const task of tasks) console.log(`${task.id.padEnd(24)} ${task.category.padEnd(10)} ${task.title}`);
  process.exit(0);
}

const selected = args.task === "all" ? tasks : tasks.filter((task) => task.id === args.task);
if (selected.length === 0) {
  console.error(`unknown task: ${args.task} (see --list)`);
  process.exit(2);
}

const results = [];
for (const task of selected) {
  const started = Date.now();
  const record = runTask(task, args);
  record.seconds = Math.round((Date.now() - started) / 100) / 10;
  results.push(record);
  console.log(`${record.pass ? "✓" : "✗"} ${task.id} (${record.seconds}s)${record.error ? ` — ${record.error}` : ""}`);
}

const passed = results.filter((r) => r.pass).length;
console.log(`\n${passed}/${results.length} passed (mode: ${args.mode})`);

if (args.out) {
  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  fs.writeFileSync(args.out, `${JSON.stringify({ mode: args.mode, agent: args.agent, results }, null, 2)}\n`);
  console.log(`results written to ${args.out}`);
}

process.exit(passed === results.length ? 0 : 1);

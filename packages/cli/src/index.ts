import { Command } from "commander";
import { runAdd } from "./commands/add.js";
import { runDoctor } from "./commands/doctor.js";
import { runInit } from "./commands/init.js";
import { runList } from "./commands/list.js";
import { runUpgrade } from "./commands/upgrade.js";
import { VERSION } from "./paths.js";

const program = new Command();

program
  .name("spare")
  .description("Whisper-quiet engineering skills for AI coding harnesses.")
  .version(VERSION);

const shared = (command: Command): Command =>
  command
    .option("--all", "install every skill")
    .option("--preset <id>", "install a preset: minimal | full-stack | security-first | vanguard | all")
    .option("--harness <ids>", "comma-separated targets: claude,cursor,codex,gemini,opencode,windsurf")
    .option("--yes", "non-interactive: accept detected/default choices")
    .option("--dry-run", "show the plan without writing anything");

shared(program.command("init"))
  .description("install spare skills, hooks and scripts into the current project")
  .action(runInit);

program
  .command("add")
  .description("add a module or single skills to an existing install")
  .argument("<targets...>", "module names or skill slugs, e.g. shield or sentinel tdd")
  .option("--harness <ids>", "comma-separated targets (defaults to the existing install)")
  .option("--yes", "non-interactive")
  .option("--dry-run", "show the plan without writing anything")
  .action(runAdd);

program
  .command("upgrade")
  .description("re-install the current skill set, preserving local overrides")
  .option("--dry-run", "show the plan without writing anything")
  .action(runUpgrade);

program
  .command("doctor")
  .description("audit the install: canonical tree, hooks, router budget, stale files")
  .action(runDoctor);

program
  .command("list")
  .description("list available skills and what is installed")
  .option("--module <name>", "filter by module")
  .action(runList);

await program.parseAsync();

import { Command } from "commander";

const program = new Command();

program
  .name("spare")
  .description("Whisper-quiet engineering skills for AI coding harnesses.")
  .version("0.1.0");

// Command wiring (init, add, upgrade, doctor, list) lands in Phase 4.

await program.parseAsync();

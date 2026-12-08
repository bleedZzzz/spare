import type { Adapter, AdapterContext, AdapterFile } from "../types.js";
import { renderRouter } from "../router.js";

function tomlQuote(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll('"', '\\"').replaceAll("\n", "\\n");
}

function compile(ctx: AdapterContext): AdapterFile[] {
  const router = renderRouter(ctx.skills, ctx.agents, {
    skillPattern: ".gemini/commands/spare-<skill>.toml",
  });
  const commands: AdapterFile[] = ctx.skills.map((skill) => ({
    path: `.gemini/commands/spare-${skill.command.replace("/spare:", "")}.toml`,
    contents: [
      `description = "${tomlQuote(skill.description)}"`,
      `prompt = """${tomlQuote(skill.body).replaceAll('"""', '\\"\\"\\"')}"""`,
      "",
    ].join("\n"),
  }));
  return [
    // shortcut: gemini extensions have no subagent format; agents are
    // skipped for this target, skills compile to slash commands
    ...commands,
    // Fresh-install GEMINI.md; the installer merges with existing content.
    { path: "GEMINI.md", contents: `${router}\n` },
  ];
}

export const gemini: Adapter = {
  id: "gemini",
  label: "Gemini CLI",
  detectPaths: [".gemini", "GEMINI.md"],
  compile,
};

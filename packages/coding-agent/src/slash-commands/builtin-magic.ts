import { MAGIC_KEYWORDS } from "../modes/magic-keywords";
import type { ParsedSlashCommand, SlashCommandResult, SlashCommandRuntime, SlashCommandSpec } from "./types";

/**
 * Builtin slash commands derived from `MAGIC_KEYWORDS` so every magic keyword
 * (except `vibecoding`, which is registered with full subcommands in `builtin-vibe.ts`)
 * can also be invoked with a leading `/` (e.g. `/doomania fix bug`).
 */
export const BUILTIN_MAGIC_SLASH_COMMANDS: ReadonlyArray<SlashCommandSpec> = MAGIC_KEYWORDS.filter(
	kw => kw.word !== "vibecoding",
).map((kw): SlashCommandSpec => ({
	name: kw.word,
	description: `${kw.label} — ${kw.description}`,
	icon: "rocket",
	allowArgs: true,
	inlineHint: "<prompt>",
	async handle(cmd: ParsedSlashCommand, runtime: SlashCommandRuntime): Promise<SlashCommandResult> {
		const promptText = cmd.args.trim();
		if (promptText.length > 0) {
			return { prompt: `${kw.word} ${promptText}` };
		}
		await runtime.output(`/${kw.word} (${kw.label}) — ${kw.description}\nUsage: /${kw.word} <prompt>`);
		return { consumed: true };
	},
}));

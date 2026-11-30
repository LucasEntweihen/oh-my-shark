import { describe, expect, it } from "bun:test";
import { styleSpecialCommandCli } from "@oh-my-pi/pi-coding-agent/cli/special-command-ansi";
import {
	IMPORTANCE_BADGE,
	MAGIC_KEYWORDS,
	type MagicKeywordImportance,
	renderOrchestrateNotice,
	renderWorkflowNotice,
	resolveSpecialCommandGlow,
	SPECIAL_SLASH_COMMAND_MAP,
	SPECIAL_SLASH_COMMANDS,
} from "@oh-my-pi/pi-coding-agent/modes/magic-keywords";
import { isMagicKeyword, magicKeywordRanges } from "@oh-my-pi/pi-coding-agent/session/magic-keywords";
import { BUILTIN_MAGIC_SLASH_COMMANDS } from "@oh-my-pi/pi-coding-agent/slash-commands/builtin-magic";
import { BUILTIN_SLASH_COMMAND_DEFS } from "@oh-my-pi/pi-coding-agent/slash-commands/builtin-registry";
import type { SlashCommandRuntime } from "@oh-my-pi/pi-coding-agent/slash-commands/types";
import { magicKeywordLettersAt, renderSpecialCommandAnsi } from "../../src/ui/composer/magic-keywords";

describe("magic keyword registry", () => {
	it("keeps ids and words unique so notice types and settings keys cannot collide", () => {
		expect(new Set(MAGIC_KEYWORDS.map(keyword => keyword.id)).size).toBe(MAGIC_KEYWORDS.length);
		expect(new Set(MAGIC_KEYWORDS.map(keyword => keyword.word)).size).toBe(MAGIC_KEYWORDS.length);
	});

	it("gives every special OMSK keyword and slash command a unique gradient and animation period", () => {
		const words = new Set(MAGIC_KEYWORDS.map(k => k.word));
		for (const required of [
			"promaxthink",
			"fastthinkworkerz",
			"deepseaneuron",
			"xlr8",
			"doomania",
			"vibecoding",
			"ultrathink",
			"workflowz",
		]) {
			expect(words.has(required)).toBe(true);
		}
		const slashWords = new Set(SPECIAL_SLASH_COMMANDS.map(c => c.word));
		for (const requiredSlash of [
			"/xlr8",
			"/doomania",
			"/vibecoding",
			"/wave",
			"/sec-review",
			"/promaxthink",
			"/fastthinkworkerz",
		]) {
			expect(slashWords.has(requiredSlash)).toBe(true);
		}
		const ranges = magicKeywordRanges("/xlr8 promaxthink fastthinkworkerz /doomania foo/xlr8", [
			"/xlr8",
			"promaxthink",
			"fastthinkworkerz",
			"/doomania",
		]);
		expect(ranges.map(r => r.word)).toEqual(["/xlr8", "promaxthink", "fastthinkworkerz", "/doomania"]);
	});
});

describe("orchestrate notice", () => {
	it("is a self-contained system notice carrying the orchestration contract", () => {
		const notice = renderOrchestrateNotice({
			tools: ["read", "task", "edit", "write", "lsp", "bash", "todo"],
		});
		expect(notice.startsWith("<system-notice>")).toBe(true);
		expect(notice.endsWith("</system-notice>")).toBe(true);
		expect(notice).toContain("orchestrator");
		// The contract must not retain the slash-command input placeholder.
		expect(notice).not.toContain("$@");
	});

	it("omits tool-budget mentions for tools absent from the session", () => {
		const notice = renderOrchestrateNotice({ tools: ["read"] });
		expect(notice).not.toContain("`task` for dispatch");
		expect(notice).not.toContain("`edit`");
		expect(notice).not.toContain("`write`");
		expect(notice).not.toContain("`lsp diagnostics`");
		expect(notice).not.toContain("via `bash`");
		expect(notice).not.toContain("`todo` for tracking");
	});

	it("does not name edit when only write is available", () => {
		const writeOnly = renderOrchestrateNotice({ tools: ["read", "write"] });
		expect(writeOnly).toContain("with `write`");
		expect(writeOnly).not.toContain("`edit`/`write`");
		expect(writeOnly).not.toContain("with `edit`");
	});

	it("does not name write when only edit is available", () => {
		const editOnly = renderOrchestrateNotice({ tools: ["read", "edit"] });
		expect(editOnly).toContain("with `edit`");
		expect(editOnly).not.toContain("`edit`/`write`");
	});
});

describe("workflow notice", () => {
	const base = {
		taskBatch: true,
		scoutAvailable: true,
		evalTools: true,
		py: true,
		js: true,
		freshAgents: false,
		perCallModel: false,
	};

	it("defaults to workpools and hides eval-defined tools when disabled", () => {
		const enabled = renderWorkflowNotice(base);
		const disabled = renderWorkflowNotice({ ...base, evalTools: false });
		expect(enabled).toContain("Default to `workpool()`");
		expect(enabled).toContain("`@tool`");
		expect(disabled).toContain("Default to `workpool()`");
		expect(disabled).not.toContain("`@tool`");
		expect(disabled).not.toContain("tools=None");
	});

	it("describes the pool dispatch mode the session will actually use", () => {
		const reused = renderWorkflowNotice(base);
		const fresh = renderWorkflowNotice({ ...base, freshAgents: true });
		expect(reused).toContain("keep-alive workers");
		expect(fresh).toContain("single-item agents");
		expect(fresh).not.toContain("keep-alive");
		expect(reused).not.toContain("single-item");
	});

	it("shows only the active eval runtime's call forms", () => {
		const pyOnly = renderWorkflowNotice({ ...base, js: false });
		const jsOnly = renderWorkflowNotice({ ...base, py: false });
		const both = renderWorkflowNotice(base);

		expect(pyOnly).toContain("schema_mode=None");
		expect(pyOnly).not.toContain("```js");
		expect(pyOnly).not.toContain("raiseErrors");
		expect(pyOnly).not.toContain("JS:");

		expect(jsOnly).toContain("await workpool(");
		expect(jsOnly).toContain("schemaMode?");
		expect(jsOnly).not.toContain("```python");
		expect(jsOnly).not.toContain("raise_errors");
		expect(jsOnly).not.toContain("@tool");
		expect(jsOnly).not.toContain("JS:");

		expect(both).toContain("```python");
		expect(both).toContain("```js");
		expect(both).toContain("JS: `await workpool(");
		expect(both).toContain("raise_errors");
		expect(both).toContain("raiseErrors");
	});

	it("lists the per-call model option only when task.perCallModel admits it for eval", () => {
		const off = renderWorkflowNotice(base);
		const on = renderWorkflowNotice({ ...base, perCallModel: true });

		// agent() and workpool(), in both the Python and JS spellings.
		for (const [text, count] of [
			[off, 0],
			[on, 2],
		] as const) {
			expect(text.match(/model=None\)/g) ?? []).toHaveLength(count);
			expect(text.match(/, model \}\)/g) ?? []).toHaveLength(count);
		}
	});
});

const VALID_IMPORTANCES: Record<MagicKeywordImportance, true> = {
	critical: true,
	high: true,
	elevated: true,
	standard: true,
};

describe("special commands and magic keyword metadata", () => {
	it("gives every MAGIC_KEYWORDS entry valid importance, badge, hue, and positive periodMs", () => {
		for (const keyword of MAGIC_KEYWORDS) {
			expect(VALID_IMPORTANCES[keyword.importance]).toBe(true);
			expect(keyword.badge.length).toBeGreaterThan(0);
			expect(keyword.hue).toHaveLength(2);
			expect(Number.isFinite(keyword.hue[0])).toBe(true);
			expect(Number.isFinite(keyword.hue[1])).toBe(true);
			expect(keyword.periodMs).toBeGreaterThan(0);
		}
	});

	it("gives every SPECIAL_SLASH_COMMANDS entry a unique /-prefixed word, importance, badge, hue, and positive periodMs", () => {
		const seen = new Set<string>();
		for (const cmd of SPECIAL_SLASH_COMMANDS) {
			expect(cmd.word.startsWith("/")).toBe(true);
			expect(seen.has(cmd.word)).toBe(false);
			seen.add(cmd.word);
			expect(VALID_IMPORTANCES[cmd.importance]).toBe(true);
			expect(cmd.badge.length).toBeGreaterThan(0);
			expect(cmd.hue).toHaveLength(2);
			expect(Number.isFinite(cmd.hue[0])).toBe(true);
			expect(Number.isFinite(cmd.hue[1])).toBe(true);
			expect(cmd.periodMs).toBeGreaterThan(0);
		}
	});
});

describe("resolveSpecialCommandGlow", () => {
	it("returns curated specs for core commands regardless of case or leading slash", () => {
		const curatedInputs = [
			["/doomania", "DOOMANIA", "/Doomania"],
			["/xlr8", "xlr8", "/XLR8"],
			["promaxthink", "/promaxthink", "ProMaxThink"],
			["/ultrathink", "ultrathink", "/ULTRATHINK"],
			["/orchestrate", "orchestrate", "/Orchestrate"],
			["/workflowz", "workflowz", "/WORKFLOWZ"],
			["/plan", "plan", "/PLAN"],
			["/security", "security", "/Security"],
		] as const;

		for (const variants of curatedInputs) {
			const canonicalWord = variants[0].startsWith("/") ? variants[0] : `/${variants[0]}`;
			const expected = SPECIAL_SLASH_COMMAND_MAP.get(canonicalWord);
			expect(expected).toBeDefined();
			for (const variant of variants) {
				expect(resolveSpecialCommandGlow(variant)).toEqual(expected!);
			}
		}
	});

	it("synthesizes a deterministic standard glow spec for arbitrary custom slash commands", () => {
		const first = resolveSpecialCommandGlow("/my-custom-cmd");
		const second = resolveSpecialCommandGlow("/MY-CUSTOM-CMD");
		expect(first).toEqual(second);
		expect(first.word).toBe("/my-custom-cmd");
		expect(first.importance).toBe("standard");
		expect(first.badge).toBe(IMPORTANCE_BADGE.standard);
		expect(first.periodMs).toBeGreaterThan(0);
		expect(first.hue[0]).toBeGreaterThanOrEqual(0);
		expect(first.hue[0]).toBeLessThan(360);
		expect(first.hue[1] - first.hue[0]).toBe(65);
	});

	it("resolves every registered builtin slash command to a valid glow spec", () => {
		expect(BUILTIN_SLASH_COMMAND_DEFS.length).toBeGreaterThan(0);
		for (const cmd of BUILTIN_SLASH_COMMAND_DEFS) {
			const spec = resolveSpecialCommandGlow(`/${cmd.name}`);
			expect(spec.word.startsWith("/")).toBe(true);
			expect(VALID_IMPORTANCES[spec.importance]).toBe(true);
			expect(spec.badge.length).toBeGreaterThan(0);
			expect(spec.hue).toHaveLength(2);
			expect(Number.isFinite(spec.hue[0])).toBe(true);
			expect(Number.isFinite(spec.hue[1])).toBe(true);
			expect(spec.periodMs).toBeGreaterThan(0);
		}
	});
});

describe("BUILTIN_MAGIC_SLASH_COMMANDS", () => {
	it("registers slash commands for all non-vibecoding magic keywords", () => {
		const names = new Set(BUILTIN_MAGIC_SLASH_COMMANDS.map(cmd => cmd.name));
		for (const required of [
			"doomania",
			"xlr8",
			"promaxthink",
			"ultrathink",
			"orchestrate",
			"workflowz",
			"fastthinkworkerz",
			"deepseaneuron",
			"chillax",
			"jevify",
		]) {
			expect(names.has(required)).toBe(true);
		}
	});

	it("rewrites non-empty args into a magic-keyword prompt and outputs usage when args are empty", async () => {
		const doomania = BUILTIN_MAGIC_SLASH_COMMANDS.find(cmd => cmd.name === "doomania");
		expect(doomania?.handle).toBeDefined();

		const outputs: string[] = [];
		const runtime = {
			output: (text: string) => {
				outputs.push(text);
			},
		} as unknown as SlashCommandRuntime;

		const withArgs = await doomania!.handle!(
			{ name: "doomania", args: "fix auth", text: "/doomania fix auth" },
			runtime,
		);
		expect(withArgs).toEqual({ prompt: "doomania fix auth" });
		expect(outputs).toHaveLength(0);

		const emptyArgs = await doomania!.handle!({ name: "doomania", args: "   ", text: "/doomania" }, runtime);
		expect(emptyArgs).toEqual({ consumed: true });
		expect(outputs).toHaveLength(1);
		expect(outputs[0]).toContain("/doomania");
	});
});

describe("magicKeywordLettersAt", () => {
	it("respects per-keyword periodMs across animation timestamps", () => {
		const xlr8At0 = magicKeywordLettersAt("xlr8", MAGIC_KEYWORDS, 0);
		const xlr8At375 = magicKeywordLettersAt("xlr8", MAGIC_KEYWORDS, 375);
		const xlr8At750 = magicKeywordLettersAt("xlr8", MAGIC_KEYWORDS, 750);

		expect(xlr8At0).toHaveLength(4);
		expect(xlr8At375.map(letter => letter.color)).not.toEqual(xlr8At0.map(letter => letter.color));
		// xlr8 has periodMs = 750, so nowMs = 750 wraps back to the nowMs = 0 phase.
		expect(xlr8At750.map(letter => letter.color)).toEqual(xlr8At0.map(letter => letter.color));

		// chillax has periodMs = 2600, so it has not wrapped at nowMs = 750.
		const chillaxAt0 = magicKeywordLettersAt("chillax", MAGIC_KEYWORDS, 0);
		const chillaxAt750 = magicKeywordLettersAt("chillax", MAGIC_KEYWORDS, 750);
		expect(chillaxAt750.map(letter => letter.color)).not.toEqual(chillaxAt0.map(letter => letter.color));
	});

	it("marks critical and high keywords bold and elevated keywords non-bold", () => {
		for (const word of ["doomania", "promaxthink", "xlr8"]) {
			const letters = magicKeywordLettersAt(word, MAGIC_KEYWORDS, 0);
			expect(letters.length).toBe(word.length);
			expect(letters.every(letter => letter.bold === true)).toBe(true);
		}

		const chillaxLetters = magicKeywordLettersAt("chillax", MAGIC_KEYWORDS, 0);
		expect(chillaxLetters.length).toBe("chillax".length);
		expect(chillaxLetters.every(letter => letter.bold === false)).toBe(true);
	});
});

describe("ANSI special command rendering", () => {
	it("emits truecolor foreground and bold escapes when color is enabled and plain text when disabled", () => {
		const renderedComposer = renderSpecialCommandAnsi("/doomania fix", { color: true, nowMs: 0 });
		expect(renderedComposer).toContain("\x1b[38;2;");
		expect(renderedComposer).toContain("\x1b[1m");

		const plainComposer = renderSpecialCommandAnsi("/doomania fix", { color: false, nowMs: 0 });
		expect(plainComposer).toBe("/doomania fix");
		expect(plainComposer).not.toContain("\x1b[");

		const styledCli = styleSpecialCommandCli("/xlr8", { color: true, nowMs: 0 });
		expect(styledCli).toContain("\x1b[38;2;");
		expect(styledCli).toContain("\x1b[1m");

		const plainCli = styleSpecialCommandCli("/xlr8", { color: false, nowMs: 0 });
		expect(plainCli).toBe("/xlr8");
		expect(plainCli).not.toContain("\x1b[");
	});
});

describe("isMagicKeyword and magicKeywordRanges", () => {
	it("identifies magic keywords and special slash commands while rejecting normal words", () => {
		expect(isMagicKeyword("/doomania")).toBe(true);
		expect(isMagicKeyword("/xlr8")).toBe(true);
		expect(isMagicKeyword("promaxthink")).toBe(true);
		expect(isMagicKeyword("hello")).toBe(false);
		expect(isMagicKeyword("world")).toBe(false);
	});

	it("deduplicates overlapping matches in favor of the earliest longest range", () => {
		const ranges = magicKeywordRanges("/ultrathink", ["/ultrathink", "ultrathink"]);
		expect(ranges).toEqual([{ from: 0, to: "/ultrathink".length, word: "/ultrathink" }]);

		const reversed = magicKeywordRanges("/ultrathink", ["ultrathink", "/ultrathink"]);
		expect(reversed).toEqual([{ from: 0, to: "/ultrathink".length, word: "/ultrathink" }]);
	});
});

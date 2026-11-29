import { prompt } from "@oh-my-pi/pi-utils";
import chillaxNotice from "../prompts/system/chillax-notice.md" with { type: "text" };
import deepseaneuronNotice from "../prompts/system/deepseaneuron-notice.md" with { type: "text" };
import fastthinkworkerzNotice from "../prompts/system/fastthinkworkerz-notice.md" with { type: "text" };
import jevifyNotice from "../prompts/system/jevify-notice.md" with { type: "text" };
import orchestrateNotice from "../prompts/system/orchestrate-notice.md" with { type: "text" };
import promaxthinkNotice from "../prompts/system/promaxthink-notice.md" with { type: "text" };
import ultrathinkNotice from "../prompts/system/ultrathink-notice.md" with { type: "text" };
import workflowNotice from "../prompts/system/workflow-notice.md" with { type: "text" };
import xlr8Notice from "../prompts/system/xlr8-notice.md" with { type: "text" };

/**
 * Magic keywords: standalone lowercase prose words in a user prompt that
 * append a hidden, user-attributed notice for that turn and glow in the TUI.
 *
 * This table is the single source of truth. Every downstream surface derives
 * from it: the `magicKeywords.<id>` settings (`modes/settings.ts`), the notice
 * injection and `<id>-notice` message types (agent-session, queued-messages),
 * and the composer/bubble gradients (`src/ui/composer/magic-keywords.ts`). Adding a
 * keyword means one row here plus its notice template under `prompts/system/`.
 */

/** Session facts a keyword notice may render against. */
export interface MagicKeywordContext {
	/** Enabled tool names for the turn. */
	tools: readonly string[];
	/** `task.batch`: whether `task` accepts a `tasks[]` array. */
	taskBatch: boolean;
	/** Whether the `scout` agent can be dispatched. */
	scoutAvailable: boolean;
	/** `eval.tools.enabled`: whether `@tool`-defined kernel tools exist. */
	evalTools: boolean;
	/** `eval.py`: whether the Python eval backend is enabled. */
	py: boolean;
	/** `eval.js`: whether the JS eval backend is enabled. */
	js: boolean;
	/** `eval.workpool.freshAgents`: whether workpools spawn a new agent per item instead of reusing workers. */
	freshAgents: boolean;
	/** `task.perCallModel` admits `model` on eval `agent()`/`workpool()` (`eval` or `on`). */
	perCallModel: boolean;
}

/** One magic keyword: trigger word, gradient, settings copy, and the notice it injects. */
export interface MagicKeyword {
	/** Settings key suffix (`magicKeywords.<id>`) and notice message type prefix (`<id>-notice`). */
	id: string;
	/** Exact lowercase trigger, matched only as standalone prose. */
	word: string;
	/** Editor/bubble gradient as an HSL hue sweep `[from, to]` in degrees; `to` may exceed 360 to wrap. */
	hue: readonly [number, number];
	/** HSL lightness sweep `[from, to]` in percent painted alongside `hue`; omitted keeps the default lightness. */
	lightness?: readonly [number, number];
	/** Custom gradient sweep animation period in milliseconds; defaults to `MAGIC_KEYWORD_PERIOD_MS`. */
	periodMs?: number;
	label: string;
	/** Settings panel description. */
	description: string;
	/** Tools that must all be enabled for the notice to apply; the notice is skipped otherwise. */
	requires: readonly string[];
	/** Render the hidden notice queued ahead of the user message. */
	notice: (context: MagicKeywordContext) => string;
}

/** Hidden notice for "ultrathink": careful multi-step reasoning. */
export const ULTRATHINK_NOTICE: string = ultrathinkNotice.trim();

/** Hidden notice for "chillax": brief reasoning, direct path. */
export const CHILLAX_NOTICE: string = chillaxNotice.trim();

/** Hidden notice for "jevify": bulk classification through the eval kernel's `judge()`. */
export const JEVIFY_NOTICE: string = jevifyNotice.trim();

/** Hidden notice for "promaxthink": maximum-depth adversarial reasoning. */
export const PROMAXTHINK_NOTICE: string = promaxthinkNotice.trim();

/** Hidden notice for "fastthinkworkerz": radical low-latency fast-path execution. */
export const FASTTHINKWORKERZ_NOTICE: string = fastthinkworkerzNotice.trim();

/** Hidden notice for "deepseaneuron": ultra-dense token optimization and rationalization. */
export const DEEPSEANEURON_NOTICE: string = deepseaneuronNotice.trim();

/** Hidden notice for "xlr8": hyperspeed response acceleration. */
export const XLR8_NOTICE: string = xlr8Notice.trim();

/** Hidden notice for "doomania": critical + creative + pragmatic multi-perspective execution. */
export const DOOMANIA_NOTICE = `<system-notice>
User message: DOOMANIA — three-lens deliberation (critical skeptic, action-biased pragmatist, imaginative creator) fused into one decisive, high-quality execution.
Synthesize all three perspectives silently, catch edge-case defects before writing, and deliver a complete, verified result without hedging.
</system-notice>`;

/** Hidden notice for "vibecoding": modular <=350-line files, disjoint parallel waves, and strict quality gates. */
export const VIBECODING_NOTICE = `<system-notice>
User message: VIBECODING — enforce modular files (<=350 lines), zero \`any\`, disjoint file ownership across parallel waves, serialized commits, and observable verification.
</system-notice>`;
/** Hidden notice for "orchestrate", naming only the tools the session actually exposes. */
export function renderOrchestrateNotice({ tools }: Pick<MagicKeywordContext, "tools">): string {
	return prompt.render(orchestrateNotice, { tools }).trim();
}

/** Hidden notice for "workflowz", shaped by the active task/eval capabilities. */
export function renderWorkflowNotice({
	taskBatch,
	scoutAvailable,
	evalTools,
	py,
	js,
	freshAgents,
	perCallModel,
}: Pick<
	MagicKeywordContext,
	"taskBatch" | "scoutAvailable" | "evalTools" | "py" | "js" | "freshAgents" | "perCallModel"
>): string {
	return prompt
		.render(workflowNotice, { taskBatch, scoutAvailable, evalTools, py, js, freshAgents, perCallModel })
		.trim();
}

export const MAGIC_KEYWORDS = [
	{
		id: "promaxthink",
		word: "promaxthink",
		// Supernova crimson → magenta → solar gold.
		hue: [330, 420],
		lightness: [58, 68],
		periodMs: 1350,
		label: "ProMaxThink Keyword",
		description: "Let standalone promaxthink demand maximum multi-tiered reasoning and adversarial self-verification",
		requires: [],
		notice: () => PROMAXTHINK_NOTICE,
	},
	{
		id: "ultrathink",
		word: "ultrathink",
		hue: [0, 330],
		periodMs: 1800,
		label: "Ultrathink Keyword",
		description: "Let standalone ultrathink request maximum automatic thinking and append its hidden notice",
		requires: [],
		notice: () => ULTRATHINK_NOTICE,
	},
	{
		id: "fastthinkworkerz",
		word: "fastthinkworkerz",
		// Electric amber → neon yellow → acid lime.
		hue: [42, 115],
		lightness: [66, 56],
		periodMs: 950,
		label: "FastThinkWorkerz Keyword",
		description: "Let standalone fastthinkworkerz accelerate execution on a low-latency fast path",
		requires: [],
		notice: () => FASTTHINKWORKERZ_NOTICE,
	},
	{
		id: "deepseaneuron",
		word: "deepseaneuron",
		// Bioluminescent abyssal cyan → cobalt sapphire.
		hue: [185, 250],
		lightness: [68, 52],
		periodMs: 2100,
		label: "DeepSeaNeuron Keyword",
		description: "Let standalone deepseaneuron activate ultra-dense token optimization and rationalization",
		requires: [],
		notice: () => DEEPSEANEURON_NOTICE,
	},
	{
		id: "xlr8",
		word: "xlr8",
		// Hyperspeed plasma cyan → electric sky blue.
		hue: [175, 225],
		lightness: [72, 58],
		periodMs: 750,
		label: "XLR8 Keyword",
		description: "Let standalone xlr8 accelerate response velocity and simplify the execution path",
		requires: [],
		notice: () => XLR8_NOTICE,
	},
	{
		id: "doomania",
		word: "doomania",
		// Toxic neon emerald → electric violet → hot magenta.
		hue: [125, 315],
		lightness: [60, 66],
		periodMs: 1100,
		label: "Doomania Keyword",
		description: "Let standalone doomania engage critical, creative, and pragmatic multi-perspective execution",
		requires: [],
		notice: () => DOOMANIA_NOTICE,
	},
	{
		id: "vibecoding",
		word: "vibecoding",
		// Sunset amber → coral → deep violet.
		hue: [28, 285],
		lightness: [64, 58],
		periodMs: 1650,
		label: "VibeCoding Keyword",
		description: "Let standalone vibecoding enforce Vibe Coding Toolkit quality gates and wave discipline",
		requires: [],
		notice: () => VIBECODING_NOTICE,
	},
	{
		id: "chillax",
		word: "chillax",
		// Cyan darkening into deep blue.
		hue: [180, 235],
		lightness: [62, 45],
		periodMs: 2600,
		label: "Chillax Keyword",
		description:
			"Let standalone chillax drop thinking to the model's lowest effort (models with per-message effort, even mid-turn) and append its hidden notice",
		requires: [],
		notice: () => CHILLAX_NOTICE,
	},
	{
		id: "orchestrate",
		word: "orchestrate",
		hue: [150, 280],
		periodMs: 1700,
		label: "Orchestrate Keyword",
		description: "Let standalone orchestrate append its hidden multi-agent orchestration notice",
		// The contract is entirely about `task` subagent dispatch.
		requires: ["task"],
		notice: renderOrchestrateNotice,
	},
	{
		id: "workflow",
		word: "workflowz",
		hue: [30, 150],
		periodMs: 1500,
		label: "Workflow Keyword",
		description: "Let standalone workflowz append its hidden eval workflow notice",
		requires: ["task", "eval"],
		notice: renderWorkflowNotice,
	},
	{
		id: "jevify",
		word: "jevify",
		hue: [300, 420],
		periodMs: 1600,
		label: "Jevify Keyword",
		description: "Let standalone jevify append its hidden bulk-judge classification notice",
		// The contract is entirely about the eval kernel's `judge()` helper.
		requires: ["eval"],
		notice: () => JEVIFY_NOTICE,
	},
] as const satisfies readonly MagicKeyword[];

/** Visual gradient spec for slash-prefixed special commands glowing in composer and transcript. */
export interface SpecialSlashCommandGlow {
	readonly word: string;
	readonly hue: readonly [number, number];
	readonly lightness?: readonly [number, number];
	readonly periodMs: number;
}

/**
 * Special slash commands that glow with their own distinct gradient, color, and animation speed
 * whenever typed in the composer or displayed in user bubbles.
 */
export const SPECIAL_SLASH_COMMANDS: readonly SpecialSlashCommandGlow[] = [
	{ word: "/xlr8", hue: [175, 225], lightness: [72, 58], periodMs: 750 },
	{ word: "/doomania", hue: [125, 315], lightness: [60, 66], periodMs: 1100 },
	{ word: "/promaxthink", hue: [330, 420], lightness: [58, 68], periodMs: 1350 },
	{ word: "/ultrathink", hue: [0, 330], periodMs: 1800 },
	{ word: "/fastthinkworkerz", hue: [42, 115], lightness: [66, 56], periodMs: 950 },
	{ word: "/deepseaneuron", hue: [185, 250], lightness: [68, 52], periodMs: 2100 },
	{ word: "/workflowz", hue: [30, 150], periodMs: 1500 },
	{ word: "/orchestrate", hue: [150, 280], periodMs: 1700 },
	{ word: "/vibecoding", hue: [28, 285], lightness: [64, 58], periodMs: 1650 },
	{ word: "/vibe", hue: [350, 405], lightness: [64, 58], periodMs: 1400 },
	{ word: "/wave", hue: [190, 260], lightness: [66, 54], periodMs: 1450 },
	{ word: "/sec-review", hue: [0, 48], lightness: [60, 66], periodMs: 1300 },
	{ word: "/shark", hue: [190, 220], lightness: [68, 54], periodMs: 1600 },
	{ word: "/orchestrator", hue: [255, 310], lightness: [65, 56], periodMs: 1700 },
	{ word: "/plan", hue: [195, 240], lightness: [64, 54], periodMs: 2000 },
	{ word: "/review", hue: [265, 340], lightness: [64, 56], periodMs: 1750 },
	{ word: "/compact", hue: [145, 190], lightness: [62, 52], periodMs: 1900 },
	{ word: "/chillax", hue: [180, 235], lightness: [62, 45], periodMs: 2600 },
	{ word: "/jevify", hue: [300, 420], periodMs: 1600 },
] as const;

/** Settings key suffix of a registered keyword. */
export type MagicKeywordId = (typeof MAGIC_KEYWORDS)[number]["id"];

/** Hidden custom-message type carrying a keyword's notice. */
export type MagicKeywordNoticeType = `${MagicKeywordId}-notice`;

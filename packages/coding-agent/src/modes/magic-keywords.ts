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

/** Visual/behavioral importance tier for magic keywords and special slash commands. */
export type MagicKeywordImportance = "critical" | "high" | "elevated" | "standard";

/** Compact glyph badge paired with each importance tier. */
export const IMPORTANCE_BADGE: Record<MagicKeywordImportance, string> = {
	critical: "★",
	high: "⚡",
	elevated: "◆",
	standard: "•",
};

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
	/** Importance tier governing prominence and animation cadence. */
	readonly importance: MagicKeywordImportance;
	/** Tier glyph badge shown alongside the keyword/command. */
	readonly badge: string;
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
		importance: "critical",
		badge: IMPORTANCE_BADGE.critical,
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
		importance: "critical",
		badge: IMPORTANCE_BADGE.critical,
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
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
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
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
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
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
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
		importance: "critical",
		badge: IMPORTANCE_BADGE.critical,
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
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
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
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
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
		importance: "critical",
		badge: IMPORTANCE_BADGE.critical,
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
		importance: "critical",
		badge: IMPORTANCE_BADGE.critical,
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
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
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
	readonly importance: MagicKeywordImportance;
	readonly badge: string;
}

/**
 * Special slash commands that glow with their own distinct gradient, color, and animation speed
 * whenever typed in the composer or displayed in user bubbles.
 */
export const SPECIAL_SLASH_COMMANDS: readonly SpecialSlashCommandGlow[] = [
	// Critical (★) — fast/bold sweeps (1100-1800ms)
	{
		word: "/promaxthink",
		hue: [330, 420],
		lightness: [58, 68],
		periodMs: 1350,
		importance: "critical",
		badge: IMPORTANCE_BADGE.critical,
	},
	{
		word: "/ultrathink",
		hue: [0, 330],
		periodMs: 1800,
		importance: "critical",
		badge: IMPORTANCE_BADGE.critical,
	},
	{
		word: "/doomania",
		hue: [125, 315],
		lightness: [60, 66],
		periodMs: 1100,
		importance: "critical",
		badge: IMPORTANCE_BADGE.critical,
	},
	{
		word: "/orchestrate",
		hue: [150, 280],
		periodMs: 1700,
		importance: "critical",
		badge: IMPORTANCE_BADGE.critical,
	},
	{
		word: "/workflowz",
		hue: [30, 150],
		periodMs: 1500,
		importance: "critical",
		badge: IMPORTANCE_BADGE.critical,
	},
	{
		word: "/security",
		hue: [350, 395],
		lightness: [58, 66],
		periodMs: 1250,
		importance: "critical",
		badge: IMPORTANCE_BADGE.critical,
	},
	{
		word: "/sec-review",
		hue: [0, 48],
		lightness: [60, 66],
		periodMs: 1300,
		importance: "critical",
		badge: IMPORTANCE_BADGE.critical,
	},
	{
		word: "/orchestrator",
		hue: [255, 310],
		lightness: [65, 56],
		periodMs: 1700,
		importance: "critical",
		badge: IMPORTANCE_BADGE.critical,
	},

	// High (⚡) — energetic sweeps (750-1650ms)
	{
		word: "/xlr8",
		hue: [175, 225],
		lightness: [72, 58],
		periodMs: 750,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/fastthinkworkerz",
		hue: [42, 115],
		lightness: [66, 56],
		periodMs: 950,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/deepseaneuron",
		hue: [185, 250],
		lightness: [68, 52],
		periodMs: 1650,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/vibecoding",
		hue: [28, 285],
		lightness: [64, 58],
		periodMs: 1650,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/vibe",
		hue: [350, 405],
		lightness: [64, 58],
		periodMs: 1400,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/wave",
		hue: [190, 260],
		lightness: [66, 54],
		periodMs: 1450,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/shark",
		hue: [190, 220],
		lightness: [68, 54],
		periodMs: 1600,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/plan",
		hue: [195, 240],
		lightness: [64, 54],
		periodMs: 1550,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/review",
		hue: [265, 340],
		lightness: [64, 56],
		periodMs: 1500,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/audit",
		hue: [12, 62],
		lightness: [62, 66],
		periodMs: 1350,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/cleanse",
		hue: [155, 205],
		lightness: [66, 56],
		periodMs: 1400,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/commit",
		hue: [120, 175],
		lightness: [62, 54],
		periodMs: 1450,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/force",
		hue: [345, 415],
		lightness: [60, 66],
		periodMs: 1150,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/ratchet",
		hue: [25, 80],
		lightness: [64, 56],
		periodMs: 1300,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/omfg",
		hue: [295, 405],
		lightness: [62, 68],
		periodMs: 1050,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/goal",
		hue: [45, 110],
		lightness: [66, 56],
		periodMs: 1500,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},
	{
		word: "/loop",
		hue: [215, 285],
		lightness: [65, 56],
		periodMs: 1400,
		importance: "high",
		badge: IMPORTANCE_BADGE.high,
	},

	// Elevated (◆) — smooth sweeps (1600-2400ms)
	{
		word: "/chillax",
		hue: [180, 235],
		lightness: [62, 45],
		periodMs: 2400,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/jevify",
		hue: [300, 420],
		periodMs: 1600,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/compact",
		hue: [145, 190],
		lightness: [62, 52],
		periodMs: 1900,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/model",
		hue: [230, 285],
		lightness: [65, 56],
		periodMs: 1850,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/effort",
		hue: [35, 95],
		lightness: [64, 56],
		periodMs: 1800,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/think",
		hue: [270, 330],
		lightness: [64, 56],
		periodMs: 1750,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/memory",
		hue: [285, 345],
		lightness: [64, 54],
		periodMs: 2000,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/debug",
		hue: [8, 52],
		lightness: [64, 56],
		periodMs: 1700,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/desktop",
		hue: [195, 245],
		lightness: [66, 54],
		periodMs: 2050,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/hub",
		hue: [205, 265],
		lightness: [65, 55],
		periodMs: 1950,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/live",
		hue: [335, 385],
		lightness: [64, 58],
		periodMs: 1650,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/ps",
		hue: [160, 215],
		lightness: [64, 54],
		periodMs: 2100,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/btw",
		hue: [310, 365],
		lightness: [65, 56],
		periodMs: 1900,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/fork",
		hue: [135, 195],
		lightness: [64, 54],
		periodMs: 2000,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/branch",
		hue: [115, 175],
		lightness: [64, 54],
		periodMs: 2050,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/tree",
		hue: [100, 155],
		lightness: [62, 52],
		periodMs: 2150,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/rewind",
		hue: [245, 305],
		lightness: [64, 54],
		periodMs: 1950,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/share",
		hue: [175, 230],
		lightness: [66, 56],
		periodMs: 2100,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/export",
		hue: [165, 220],
		lightness: [64, 54],
		periodMs: 2150,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/stats",
		hue: [50, 115],
		lightness: [65, 55],
		periodMs: 2000,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/settings",
		hue: [210, 260],
		lightness: [64, 54],
		periodMs: 2200,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/setup",
		hue: [185, 240],
		lightness: [65, 55],
		periodMs: 2150,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/doctor",
		hue: [140, 195],
		lightness: [65, 55],
		periodMs: 1900,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/update",
		hue: [190, 250],
		lightness: [66, 56],
		periodMs: 1850,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/mcp",
		hue: [260, 320],
		lightness: [65, 55],
		periodMs: 1900,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/hooks",
		hue: [320, 375],
		lightness: [64, 55],
		periodMs: 1950,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/plugins",
		hue: [275, 335],
		lightness: [65, 55],
		periodMs: 2000,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/skills",
		hue: [40, 100],
		lightness: [65, 55],
		periodMs: 1900,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/agents",
		hue: [235, 295],
		lightness: [65, 56],
		periodMs: 1800,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/jobs",
		hue: [20, 75],
		lightness: [64, 55],
		periodMs: 1950,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/todo",
		hue: [75, 135],
		lightness: [64, 54],
		periodMs: 2100,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/ssh",
		hue: [150, 205],
		lightness: [63, 53],
		periodMs: 2050,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/tan",
		hue: [28, 78],
		lightness: [66, 56],
		periodMs: 2100,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/collab",
		hue: [290, 350],
		lightness: [65, 56],
		periodMs: 1950,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/computer",
		hue: [195, 255],
		lightness: [65, 55],
		periodMs: 1900,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/marketplace",
		hue: [325, 385],
		lightness: [65, 56],
		periodMs: 2000,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/cockpit",
		hue: [180, 240],
		lightness: [66, 54],
		periodMs: 1800,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/impact",
		hue: [5, 60],
		lightness: [64, 56],
		periodMs: 1850,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},
	{
		word: "/capabilities",
		hue: [220, 280],
		lightness: [65, 55],
		periodMs: 2050,
		importance: "elevated",
		badge: IMPORTANCE_BADGE.elevated,
	},

	// Standard (•) — calm sweeps (2000-2600ms)
	{
		word: "/login",
		hue: [160, 215],
		lightness: [64, 54],
		periodMs: 2200,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/logout",
		hue: [340, 390],
		lightness: [62, 52],
		periodMs: 2300,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/hotkeys",
		hue: [240, 295],
		lightness: [64, 54],
		periodMs: 2250,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/copy",
		hue: [185, 235],
		lightness: [64, 54],
		periodMs: 2200,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/move",
		hue: [195, 245],
		lightness: [64, 54],
		periodMs: 2250,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/clear",
		hue: [170, 220],
		lightness: [64, 54],
		periodMs: 2300,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/new",
		hue: [135, 190],
		lightness: [65, 55],
		periodMs: 2150,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/resume",
		hue: [145, 200],
		lightness: [64, 54],
		periodMs: 2200,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/retry",
		hue: [30, 85],
		lightness: [64, 54],
		periodMs: 2100,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/pin",
		hue: [315, 370],
		lightness: [64, 54],
		periodMs: 2300,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/rename",
		hue: [255, 310],
		lightness: [64, 54],
		periodMs: 2350,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/shake",
		hue: [15, 70],
		lightness: [64, 54],
		periodMs: 2050,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/fresh",
		hue: [120, 175],
		lightness: [65, 55],
		periodMs: 2200,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/switch",
		hue: [215, 270],
		lightness: [64, 54],
		periodMs: 2250,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/changelog",
		hue: [270, 325],
		lightness: [64, 54],
		periodMs: 2400,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/session",
		hue: [200, 255],
		lightness: [64, 54],
		periodMs: 2300,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/reload-plugins",
		hue: [280, 335],
		lightness: [64, 54],
		periodMs: 2250,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/quit",
		hue: [350, 405],
		lightness: [62, 52],
		periodMs: 2450,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/exit",
		hue: [355, 410],
		lightness: [62, 52],
		periodMs: 2450,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/help",
		hue: [190, 245],
		lightness: [65, 55],
		periodMs: 2350,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/status",
		hue: [155, 210],
		lightness: [64, 54],
		periodMs: 2200,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/diff",
		hue: [45, 100],
		lightness: [64, 54],
		periodMs: 2250,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/theme",
		hue: [295, 355],
		lightness: [65, 55],
		periodMs: 2300,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/vim",
		hue: [105, 160],
		lightness: [64, 54],
		periodMs: 2350,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
	{
		word: "/voice",
		hue: [325, 380],
		lightness: [65, 55],
		periodMs: 2200,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	},
] as const;

/** Lookup map of special slash commands indexed by lowercase `word` (including leading `/`). */
export const SPECIAL_SLASH_COMMAND_MAP: ReadonlyMap<string, SpecialSlashCommandGlow> = new Map(
	SPECIAL_SLASH_COMMANDS.map(cmd => [cmd.word.toLowerCase(), cmd]),
);

const MAGIC_KEYWORD_BY_WORD: ReadonlyMap<string, MagicKeyword> = new Map(
	MAGIC_KEYWORDS.map(keyword => [keyword.word.toLowerCase(), keyword]),
);

/** Deterministic FNV-1a 32-bit hash used to synthesize stable hues for custom slash commands. */
function hashCommandName(name: string): number {
	let hash = 2166136261;
	for (let i = 0; i < name.length; i++) {
		hash ^= name.charCodeAt(i);
		hash = Math.imul(hash, 16777619);
	}
	return hash >>> 0;
}

/**
 * Resolve the visual glow specification for any special slash command or magic keyword.
 * Known commands return their curated spec; unknown custom/plugin/MCP/skill commands receive
 * a deterministic 65-degree HSL hue sweep at standard importance.
 */
export function resolveSpecialCommandGlow(command: string): SpecialSlashCommandGlow {
	const normalized = command.trim().toLowerCase();
	const hasLeadingSlash = normalized.startsWith("/");
	const bare = hasLeadingSlash ? normalized.slice(1) : normalized;
	const slashed = `/${bare}`;

	const slashSpec = SPECIAL_SLASH_COMMAND_MAP.get(slashed);
	if (slashSpec) {
		return slashSpec;
	}

	const keywordSpec = MAGIC_KEYWORD_BY_WORD.get(bare);
	if (keywordSpec) {
		return {
			word: hasLeadingSlash ? slashed : keywordSpec.word,
			hue: keywordSpec.hue,
			...(keywordSpec.lightness ? { lightness: keywordSpec.lightness } : {}),
			periodMs: keywordSpec.periodMs ?? 1800,
			importance: keywordSpec.importance,
			badge: keywordSpec.badge,
		};
	}

	const startHue = hashCommandName(bare) % 360;
	return {
		word: hasLeadingSlash ? slashed : bare,
		hue: [startHue, startHue + 65],
		lightness: [64, 54],
		periodMs: 2200,
		importance: "standard",
		badge: IMPORTANCE_BADGE.standard,
	};
}

/** Settings key suffix of a registered keyword. */
export type MagicKeywordId = (typeof MAGIC_KEYWORDS)[number]["id"];

/** Hidden custom-message type carrying a keyword's notice. */
export type MagicKeywordNoticeType = `${MagicKeywordId}-notice`;

import { fgSgr } from "@oh-my-pi/pi-tui/theme/color";
import { IMPORTANCE_BADGE, type MagicKeywordImportance, resolveSpecialCommandGlow } from "../modes/magic-keywords";

const STOPS = 14;
const SATURATION = 90;
const DEFAULT_LIGHTNESS: readonly [number, number] = [62, 62];
const ANSI_BOLD = "\x1b[1m";
const ANSI_RESET = "\x1b[0m";

const paletteCache = new Map<string, readonly string[]>();

function buildGradientStops(
	hue: readonly [number, number],
	lightness: readonly [number, number] = DEFAULT_LIGHTNESS,
): readonly string[] {
	const key = `${hue[0]}:${hue[1]}:${lightness[0]}:${lightness[1]}`;
	const cached = paletteCache.get(key);
	if (cached) return cached;

	const [hueFrom, hueTo] = hue;
	const [lightFrom, lightTo] = lightness;
	const stops = Array.from({ length: STOPS }, (_, i) => {
		const t = i / STOPS;
		const resolvedHue = ((Math.round(hueFrom + t * (hueTo - hueFrom)) % 360) + 360) % 360;
		const resolvedLightness = Math.round(lightFrom + t * (lightTo - lightFrom));
		return Bun.color(`hsl(${resolvedHue}, ${SATURATION}%, ${resolvedLightness}%)`, "hex") ?? "#ffffff";
	});
	paletteCache.set(key, stops);
	return stops;
}

export interface StyleSpecialCommandCliOptions {
	readonly color?: boolean;
	readonly nowMs?: number;
	readonly includeBadge?: boolean;
	readonly depth?: "truecolor" | "256" | "16";
}

export interface FormatSpecialCommandsLegendOptions {
	readonly color?: boolean;
	readonly nowMs?: number;
}

/** Determine whether CLI output to `stream` should emit ANSI color escapes. */
export function shouldColorCli(stream?: { isTTY?: boolean }): boolean {
	if (process.env.NO_COLOR !== undefined || process.env.TERM === "dumb") {
		return false;
	}
	if (process.env.FORCE_COLOR !== undefined && process.env.FORCE_COLOR !== "0") {
		return true;
	}
	return Boolean(stream?.isTTY);
}

/** Style a special slash command or magic keyword with its per-character ANSI HSL gradient. */
export function styleSpecialCommandCli(command: string, options?: StyleSpecialCommandCliOptions): string {
	const glow = resolveSpecialCommandGlow(command);
	if (!options?.color) {
		return options?.includeBadge ? `${glow.badge} ${command}` : command;
	}

	const depth = options.depth ?? "truecolor";
	const stops = buildGradientStops(glow.hue, glow.lightness);
	const phase = options.nowMs
		? (((options.nowMs % glow.periodMs) + glow.periodMs) % glow.periodMs) / glow.periodMs
		: 0;
	const boldPrefix = glow.importance === "critical" || glow.importance === "high" ? ANSI_BOLD : "";
	const chars = Array.from(command);

	if (chars.length === 0) {
		return options.includeBadge ? `${boldPrefix}${fgSgr(stops[0]!, depth)}${glow.badge}${ANSI_RESET}` : "";
	}

	const parts: string[] = [];
	if (boldPrefix) {
		parts.push(boldPrefix);
	}
	if (options.includeBadge) {
		parts.push(`${fgSgr(stops[0]!, depth)}${glow.badge} `);
	}
	for (let i = 0; i < chars.length; i++) {
		const stopIndex = Math.floor(((i / chars.length + phase) % 1) * stops.length) % stops.length;
		parts.push(`${fgSgr(stops[stopIndex]!, depth)}${chars[i]!}`);
	}
	parts.push(ANSI_RESET);
	return parts.join("");
}

const LEGEND_GROUPS: readonly {
	readonly importance: MagicKeywordImportance;
	readonly label: string;
	readonly commands: readonly string[];
}[] = [
	{
		importance: "critical",
		label: "Critical:",
		commands: ["/promaxthink", "/ultrathink", "/doomania", "/orchestrate", "/workflowz", "/security", "/sec-review"],
	},
	{
		importance: "high",
		label: "High:    ",
		commands: ["/xlr8", "/fastthinkworkerz", "/deepseaneuron", "/vibecoding", "/vibe", "/wave", "/plan", "/review"],
	},
	{
		importance: "elevated",
		label: "Elevated:",
		commands: ["/chillax", "/jevify", "/compact", "/model", "/effort", "/memory", "/debug", "/desktop", "/hub"],
	},
];

/** Format a concise 3-line summary of special commands and magic keywords grouped by importance. */
export function formatSpecialCommandsLegend(options?: FormatSpecialCommandsLegendOptions): string {
	return LEGEND_GROUPS.map(group => {
		const badge = IMPORTANCE_BADGE[group.importance];
		const styled = group.commands
			.map(cmd => styleSpecialCommandCli(cmd, { color: options?.color, nowMs: options?.nowMs }))
			.join(", ");
		return `${badge} ${group.label} ${styled}`;
	}).join("\n");
}

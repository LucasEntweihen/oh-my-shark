/**
 * The magic-keyword glow: each enabled keyword standing as prose in the draft
 * (`ultrathink`, `chillax`, …; never inside code or markup) shows its own
 * HSL gradient. The terminal sweeps the gradient across the word on its
 * animation clock (still under reduced motion); a Tern terminal draws the
 * word in the accent with its shimmer effect.
 */
import { fgSgr } from "@oh-my-pi/pi-tui/theme/color";
import type { Settings } from "../../config/settings";
import {
	MAGIC_KEYWORDS,
	type MagicKeywordImportance,
	resolveSpecialCommandGlow,
	SPECIAL_SLASH_COMMANDS,
} from "../../modes/magic-keywords";
import { cfgMagicKeyword, cfgMagicKeywordsEnabled } from "../../modes/settings";
import { magicKeywordRanges } from "../../session/magic-keywords";
import type { ComposerDecoration, ComposerDecorator } from "./composer";

/** A keyword that glows: its trigger word and gradient. */
export interface GlowingKeyword {
	readonly word: string;
	/** HSL hue sweep `[from, to]` in degrees; `to` may exceed 360 to wrap through red. */
	readonly hue: readonly [number, number];
	/** HSL lightness sweep `[from, to]` in percent; 62 throughout when absent. */
	readonly lightness?: readonly [number, number];
	/** Optional per-keyword gradient sweep period in ms; defaults to `MAGIC_KEYWORD_PERIOD_MS`. */
	readonly periodMs?: number;
	/** Optional importance tier governing prominence and animation cadence. */
	readonly importance?: MagicKeywordImportance;
	/** Optional compact tier glyph badge. */
	readonly badge?: string;
}

/** Color stops per gradient. */
const STOPS = 14;
/** One sweep of the gradient across a word. */
export const MAGIC_KEYWORD_PERIOD_MS = 1800;
const SATURATION = 90;

const kPalette = Symbol("magic-keyword.palette");

interface PaletteHolder {
	[kPalette]?: readonly string[];
}

/** `keyword`'s gradient stops as `#rrggbb` (computed once per keyword). */
function palette(keyword: GlowingKeyword): readonly string[] {
	const holder = keyword as GlowingKeyword & PaletteHolder;
	let stops = holder[kPalette];
	if (stops) return stops;
	const [hueFrom, hueTo] = keyword.hue;
	const [lightFrom, lightTo] = keyword.lightness ?? [62, 62];
	stops = Array.from({ length: STOPS }, (_, i) => {
		const t = i / STOPS;
		const hue = Math.round((hueFrom + t * (hueTo - hueFrom)) % 360);
		const lightness = Math.round(lightFrom + t * (lightTo - lightFrom));
		return Bun.color(`hsl(${hue}, ${SATURATION}%, ${lightness}%)`, "hex") ?? "#ffffff";
	});
	holder[kPalette] = stops;
	return stops;
}

/**
 * A composer decorator glowing the keywords `keywords()` returns (read on every draft change,
 * so settings toggles apply at the next edit); `animate()` false keeps the gradient still.
 */
export function magicKeywordDecorator(
	keywords: () => readonly GlowingKeyword[],
	animate: () => boolean = () => true,
): ComposerDecorator {
	return text => {
		const active = keywords();
		if (active.length === 0) return [];
		const byWord = new Map(active.map(keyword => [keyword.word, keyword]));
		const shouldAnimate = animate();
		return magicKeywordRanges(text, [...byWord.keys()]).map(({ from, to, word }): ComposerDecoration => {
			const kw = byWord.get(word)!;
			const periodMs = shouldAnimate ? (kw.periodMs ?? MAGIC_KEYWORD_PERIOD_MS) : undefined;
			return {
				from,
				to,
				s: "accent",
				fx: periodMs ? "shimmer" : undefined,
				gradient: { stops: palette(kw), periodMs },
			};
		});
	};
}

/** The keywords `settings` turns on (`magicKeywords.enabled` and each `magicKeywords.<id>`). */
export function enabledMagicKeywords(settings: Settings): readonly GlowingKeyword[] {
	if (!cfgMagicKeywordsEnabled.get(settings)) return [];
	const activeKeywords = MAGIC_KEYWORDS.filter(keyword => cfgMagicKeyword[keyword.id].get(settings));
	return [...activeKeywords, ...SPECIAL_SLASH_COMMANDS];
}

/** A keyword letter of a text and its gradient color. */
export interface GlowingLetter {
	readonly from: number;
	readonly to: number;
	/** `#rrggbb`. */
	readonly color: string;
	/** Whether this letter should render bold (`critical` or `high` importance). */
	readonly bold?: boolean;
	/** Importance tier of the matched keyword. */
	readonly importance?: MagicKeywordImportance;
}

const MAGIC_KEYWORD_WORDS = new Set(MAGIC_KEYWORDS.map(keyword => keyword.word.toLowerCase()));
const DEFAULT_GLOWING_KEYWORDS: readonly GlowingKeyword[] = [...MAGIC_KEYWORDS, ...SPECIAL_SLASH_COMMANDS];

/**
 * Each letter of the `keywords` standing as prose in `text` with its gradient color at `phase`
 * (in [0, 1): how far the sweep has moved), in text order. Empty when none glows.
 */
export function magicKeywordLetters(text: string, keywords: readonly GlowingKeyword[], phase = 0): GlowingLetter[] {
	if (keywords.length === 0) return [];
	const byWord = new Map(keywords.map(keyword => [keyword.word, keyword]));
	const out: GlowingLetter[] = [];
	for (const { from, to, word } of magicKeywordRanges(text, [...byWord.keys()])) {
		const kw = byWord.get(word)!;
		const stops = palette(kw);
		const bold = kw.importance === "critical" || kw.importance === "high";
		const chars = Array.from(text.slice(from, to));
		let at = from;
		chars.forEach((char, i) => {
			const color = stops[Math.floor(((i / chars.length + phase) % 1) * stops.length) % stops.length]!;
			out.push({ from: at, to: at + char.length, color, bold, importance: kw.importance });
			at += char.length;
		});
	}
	return out;
}

/**
 * Each letter of the `keywords` standing as prose in `text`, computing each matched keyword's
 * individual animation phase from its `periodMs` (defaulting to `MAGIC_KEYWORD_PERIOD_MS`) at `nowMs`.
 */
export function magicKeywordLettersAt(
	text: string,
	keywords: readonly GlowingKeyword[],
	nowMs: number,
): GlowingLetter[] {
	if (keywords.length === 0) return [];
	const byWord = new Map(keywords.map(keyword => [keyword.word, keyword]));
	const out: GlowingLetter[] = [];
	for (const { from, to, word } of magicKeywordRanges(text, [...byWord.keys()])) {
		const kw = byWord.get(word)!;
		const period = kw.periodMs ?? MAGIC_KEYWORD_PERIOD_MS;
		const phase = nowMs > 0 && period > 0 ? (nowMs % period) / period : 0;
		const stops = palette(kw);
		const bold = kw.importance === "critical" || kw.importance === "high";
		const chars = Array.from(text.slice(from, to));
		let at = from;
		chars.forEach((char, i) => {
			const color = stops[Math.floor(((i / chars.length + phase) % 1) * stops.length) % stops.length]!;
			out.push({ from: at, to: at + char.length, color, bold, importance: kw.importance });
			at += char.length;
		});
	}
	return out;
}

/**
 * Look up the glow specification for the leading command or magic keyword token in `label`.
 */
export function lookupGlowingCommand(label: string, keywords?: readonly GlowingKeyword[]): GlowingKeyword | undefined {
	const trimmed = label.trim();
	if (trimmed.length === 0) return undefined;
	const token = trimmed.split(/\s+/, 1)[0]!;
	const lower = token.toLowerCase();
	if (keywords) {
		const exact = keywords.find(keyword => keyword.word === token);
		if (exact) return exact;
		const ci = keywords.find(keyword => keyword.word.toLowerCase() === lower);
		if (ci) return ci;
	}
	if (token.startsWith("/") || MAGIC_KEYWORD_WORDS.has(lower)) {
		return resolveSpecialCommandGlow(token);
	}
	return undefined;
}

/**
 * Render `text` with ANSI gradient and importance bolding applied to any matched magic keywords
 * or special slash commands. Returns `text` unchanged when color is disabled.
 */
export function renderSpecialCommandAnsi(
	text: string,
	options?: {
		readonly keywords?: readonly GlowingKeyword[];
		readonly nowMs?: number;
		readonly depth?: "truecolor" | "256" | "16";
		readonly color?: boolean;
	},
): string {
	if (options?.color === false || (options?.color === undefined && process.env.NO_COLOR !== undefined)) {
		return text;
	}
	const activeKeywords = options?.keywords ?? DEFAULT_GLOWING_KEYWORDS;
	const letters = magicKeywordLettersAt(text, activeKeywords, options?.nowMs ?? 0);
	if (letters.length === 0) return text;
	const depth = options?.depth ?? "truecolor";
	let out = "";
	let at = 0;
	for (const letter of letters) {
		const slice = text.slice(letter.from, letter.to);
		out += `${text.slice(at, letter.from)}${letter.bold ? "\x1b[1m" : ""}${fgSgr(letter.color, depth)}${slice}${letter.bold ? "\x1b[22m" : ""}\x1b[39m`;
		at = letter.to;
	}
	return out + text.slice(at);
}

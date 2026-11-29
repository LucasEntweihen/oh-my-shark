import {
	Brain,
	Cpu,
	Flame,
	Gauge,
	Layers,
	ShieldAlert,
	Skull,
	Sparkles,
	Waves,
	Wind,
	Workflow,
	Zap,
} from "lucide-react";
import type { CSSProperties } from "react";
import { describeError } from "../../lib/errors";
import { cx } from "../../lib/format";
import { useTabRpc } from "../../lib/tab-rpc";
import { useComposerStore } from "../../stores/composer";
import { useSessionStore } from "../../stores/session";
import { useSharkStore } from "../../stores/shark";
import { toast } from "../../stores/toast";

export interface OmskModeSpec {
	id: string;
	label: string;
	wireKeyword: string;
	color: string;
	gradient: string;
	glow: string;
	speed: string;
	description: string;
}

export const OMSK_MAGIC_MODES: readonly OmskModeSpec[] = [
	{
		id: "promaxthink",
		label: "promaxthink",
		wireKeyword: "promaxthink",
		color: "#FF3B8D",
		gradient: "linear-gradient(110deg, #FF2E63 0%, #FF3B8D 35%, #FF9F1C 70%, #FF2E63 100%)",
		glow: "rgba(255, 59, 141, 0.52)",
		speed: "1.9s",
		description: "Maximum reasoning depth + adversarial self-verification",
	},
	{
		id: "ultrathink",
		label: "ultrathink",
		wireKeyword: "ultrathink",
		color: "#E879F9",
		gradient: "linear-gradient(110deg, #FF5E7E 0%, #E879F9 28%, #38BDF8 58%, #34D399 82%, #FF5E7E 100%)",
		glow: "rgba(232, 121, 249, 0.48)",
		speed: "2.4s",
		description: "Deep multi-step reasoning effort",
	},
	{
		id: "fastthinkworkerz",
		label: "fastthinkworkerz",
		wireKeyword: "fastthinkworkerz",
		color: "#FACC15",
		gradient: "linear-gradient(110deg, #F59E0B 0%, #FACC15 35%, #A3E635 70%, #F59E0B 100%)",
		glow: "rgba(250, 204, 21, 0.52)",
		speed: "1.35s",
		description: "Low-latency fast worker execution",
	},
	{
		id: "xlr8",
		label: "/xlr8",
		wireKeyword: "xlr8",
		color: "#00E5FF",
		gradient: "linear-gradient(110deg, #00E5FF 0%, #7DD3FC 35%, #3B82F6 70%, #00E5FF 100%)",
		glow: "rgba(0, 229, 255, 0.58)",
		speed: "1.05s",
		description: "Hyperspeed acceleration (clicks while streaming dispatch /xlr8 steer)",
	},
	{
		id: "doomania",
		label: "/doomania",
		wireKeyword: "doomania",
		color: "#00E676",
		gradient: "linear-gradient(110deg, #00E676 0%, #A855F7 42%, #FF2E93 76%, #00E676 100%)",
		glow: "rgba(0, 230, 118, 0.52)",
		speed: "1.55s",
		description: "Critical, creative & pragmatic multi-perspective mode",
	},
	{
		id: "workflowz",
		label: "workflowz",
		wireKeyword: "workflowz",
		color: "#F59E0B",
		gradient: "linear-gradient(110deg, #F59E0B 0%, #84CC16 45%, #10B981 80%, #F59E0B 100%)",
		glow: "rgba(245, 158, 11, 0.48)",
		speed: "2.0s",
		description: "Parallel task + eval kernel workflow",
	},
	{
		id: "orchestrate",
		label: "orchestrate",
		wireKeyword: "orchestrate",
		color: "#A855F7",
		gradient: "linear-gradient(110deg, #10B981 0%, #6366F1 45%, #C084FC 80%, #10B981 100%)",
		glow: "rgba(168, 85, 247, 0.48)",
		speed: "2.3s",
		description: "Multi-agent wave orchestration notice",
	},
	{
		id: "deepseaneuron",
		label: "deepseaneuron",
		wireKeyword: "deepseaneuron",
		color: "#38BDF8",
		gradient: "linear-gradient(110deg, #06B6D4 0%, #38BDF8 40%, #6366F1 80%, #06B6D4 100%)",
		glow: "rgba(56, 189, 248, 0.48)",
		speed: "2.7s",
		description: "High token signal density & neural precision",
	},
	{
		id: "vibecoding",
		label: "/vibecoding",
		wireKeyword: "vibecoding",
		color: "#FB923C",
		gradient: "linear-gradient(110deg, #FB923C 0%, #F43F5E 45%, #8B5CF6 82%, #FB923C 100%)",
		glow: "rgba(251, 146, 60, 0.50)",
		speed: "2.2s",
		description: "Wave disjointness, <=350 line modular files & TDD gates",
	},
	{
		id: "wave",
		label: "/wave",
		wireKeyword: "wave",
		color: "#22D3EE",
		gradient: "linear-gradient(110deg, #22D3EE 0%, #3B82F6 50%, #818CF8 85%, #22D3EE 100%)",
		glow: "rgba(34, 211, 238, 0.48)",
		speed: "2.1s",
		description: "Plan and dispatch parallel file-disjoint execution waves",
	},
	{
		id: "sec-review",
		label: "/sec-review",
		wireKeyword: "sec-review",
		color: "#EF4444",
		gradient: "linear-gradient(110deg, #EF4444 0%, #F97316 48%, #FACC15 84%, #EF4444 100%)",
		glow: "rgba(239, 68, 68, 0.50)",
		speed: "1.8s",
		description: "Differential security review & vulnerability audit",
	},
	{
		id: "chillax",
		label: "chillax",
		wireKeyword: "chillax",
		color: "#67E8F9",
		gradient: "linear-gradient(110deg, #67E8F9 0%, #38BDF8 50%, #3B82F6 85%, #67E8F9 100%)",
		glow: "rgba(103, 232, 249, 0.42)",
		speed: "3.2s",
		description: "Direct concise path with minimal reasoning overhead",
	},
	{
		id: "jevify",
		label: "jevify",
		wireKeyword: "jevify",
		color: "#C084FC",
		gradient: "linear-gradient(110deg, #C084FC 0%, #F472B6 48%, #FB923C 84%, #C084FC 100%)",
		glow: "rgba(192, 132, 252, 0.48)",
		speed: "2.2s",
		description: "Bulk classification via eval kernel judge()",
	},
] as const;

const MODE_BY_ID = new Map(OMSK_MAGIC_MODES.map(mode => [mode.id, mode]));

/** Extract all special OMSK commands / magic keywords present in a user message. */
export function extractOmskSpecialCommands(text: string): OmskModeSpec[] {
	if (!text) return [];
	const found: OmskModeSpec[] = [];
	for (const mode of OMSK_MAGIC_MODES) {
		if (hasModeToken(text, mode.id)) found.push(mode);
	}
	return found;
}

function escapeRegex(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasModeToken(text: string, modeId: string): boolean {
	const spec = MODE_BY_ID.get(modeId);
	if (!spec) return false;
	const token = escapeRegex(spec.wireKeyword);
	const pattern = new RegExp(`(^|\\s)(?:\\/)?${token}(?=\\s|$)`, "i");
	return pattern.test(text);
}

function tokenForMode(modeId: string, xlr8Basic: boolean): string {
	const spec = MODE_BY_ID.get(modeId);
	if (!spec) return modeId;
	if (modeId === "xlr8" && xlr8Basic) return "xlr8 --basic";
	return spec.wireKeyword;
}

export function toggleModeInDraft(draft: string, modeId: string, enable: boolean, xlr8Basic: boolean): string {
	const spec = MODE_BY_ID.get(modeId);
	if (!spec) return draft;
	if (enable) {
		if (hasModeToken(draft, modeId)) return draft;
		const prefix = tokenForMode(modeId, xlr8Basic);
		const trimmedStart = draft.replace(/^\s+/, "");
		return trimmedStart ? `${prefix} ${trimmedStart}` : `${prefix} `;
	}
	const escaped = escapeRegex(spec.wireKeyword);
	const removal =
		modeId === "xlr8"
			? new RegExp(`(^|\\s)(?:\\/)?${escaped}(?:\\s+--basic)?(?=\\s|$)`, "gi")
			: new RegExp(`(^|\\s)(?:\\/)?${escaped}(?=\\s|$)`, "gi");
	return draft.replace(removal, (_m, lead: string) => (lead ? " " : "")).replace(/^\s+/, "");
}

export function syncXlr8BasicInDraft(draft: string, nextBasic: boolean): string {
	if (!hasModeToken(draft, "xlr8")) return draft;
	if (nextBasic) {
		return draft.replace(/(^|\s)(\/?xlr8)(?!\s+--basic)(?=\s|$)/gi, "$1$2 --basic");
	}
	return draft.replace(/(^|\s)(\/?xlr8)\s+--basic(?=\s|$)/gi, "$1$2");
}

/**
 * Normalizes `/doomania` to standalone `doomania` (required by agent-session
 * magic keyword boundaries) and prepends any active OMSK mode tokens missing
 * from non-slash user prompts.
 */
export function applyOmskModesToMessage(message: string, activeModes: readonly string[], xlr8Basic: boolean): string {
	let normalized = message.replace(/(^|\s)\/doomania(?=\s|$)/gi, "$1doomania").trim();
	const isRealSlashCommand = normalized.startsWith("/");
	if (isRealSlashCommand || activeModes.length === 0) return normalized;

	const missingPrefixes: string[] = [];
	for (const modeId of activeModes) {
		if (!hasModeToken(normalized, modeId)) {
			missingPrefixes.push(tokenForMode(modeId, xlr8Basic));
		} else if (modeId === "xlr8" && xlr8Basic && !/\s--basic(?=\s|$)/i.test(normalized)) {
			normalized = syncXlr8BasicInDraft(normalized, true);
		}
	}
	if (missingPrefixes.length === 0) return normalized;
	return normalized ? `${missingPrefixes.join(" ")} ${normalized}` : missingPrefixes.join(" ");
}

export function OmskModesBar({ disabled = false }: { disabled?: boolean }) {
	const rpc = useTabRpc();
	const isStreaming = useSessionStore(s => s.isStreaming);
	const status = useSessionStore(s => s.status);
	const draft = useComposerStore(s => s.draft);
	const setDraft = useComposerStore(s => s.setDraft);
	const activeModes = useSharkStore(s => s.activeModes);
	const xlr8Basic = useSharkStore(s => s.xlr8Basic);
	const toggleMode = useSharkStore(s => s.toggleMode);
	const toggleXlr8Basic = useSharkStore(s => s.toggleXlr8Basic);

	const xlr8Active = activeModes.includes("xlr8") || hasModeToken(draft, "xlr8");

	const handleModeClick = async (mode: OmskModeSpec) => {
		if (disabled) return;
		if (mode.id === "xlr8" && isStreaming) {
			if (status !== "ready") {
				toast({ variant: "warning", message: "Sidecar is not ready to steer." });
				return;
			}
			const steerText = xlr8Basic ? "/xlr8 --basic" : "/xlr8";
			try {
				const res = await rpc.steer(steerText);
				if (!res.success) throw new Error(res.error);
				toast({
					variant: "success",
					title: "XLR8 Steer",
					message: `Dispatched in-flight ${steerText}`,
				});
			} catch (cause) {
				toast({ variant: "error", title: "XLR8 Steer Failed", message: describeError(cause) });
			}
			return;
		}

		const currentlyActive = activeModes.includes(mode.id);
		toggleMode(mode.id);
		setDraft(current => toggleModeInDraft(current, mode.id, !currentlyActive, xlr8Basic));
	};

	const handleToggleBasic = () => {
		if (disabled) return;
		const nextBasic = !xlr8Basic;
		toggleXlr8Basic();
		setDraft(current => syncXlr8BasicInDraft(current, nextBasic));
	};

	return (
		<div
			aria-label="OMSK Magic Modes"
			className="omsk-modes-strip flex items-center gap-1 overflow-x-auto border-b border-[var(--omsk-border-muted)] px-3 py-1.5"
			data-omsk-modes-bar=""
		>
			<span className="mr-0.5 flex shrink-0 items-center gap-1 text-omsk-xxs font-semibold tracking-wider text-[var(--omsk-dim)] uppercase">
				<Sparkles size={11} className="text-[var(--omsk-accent)]" />
				OMSK
			</span>
			{OMSK_MAGIC_MODES.map(mode => {
				const isActive = activeModes.includes(mode.id) || hasModeToken(draft, mode.id);
				const isXlr8Steer = mode.id === "xlr8" && isStreaming;
				const style = {
					"--omsk-pill-color": mode.color,
					"--omsk-pill-grad": mode.gradient,
					"--omsk-pill-glow": mode.glow,
					"--omsk-pill-speed": mode.speed,
				} as CSSProperties;
				return (
					<button
						key={mode.id}
						type="button"
						disabled={disabled}
						aria-pressed={isActive}
						title={isXlr8Steer ? `Steer in-flight: ${xlr8Basic ? "/xlr8 --basic" : "/xlr8"}` : mode.description}
						onClick={() => void handleModeClick(mode)}
						style={style}
						className={cx(
							"omsk-mode-pill omsk-pressable flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-omsk-xxs font-medium disabled:opacity-45",
							isActive || isXlr8Steer ? "omsk-mode-pill--active" : "omsk-mode-pill--idle",
						)}
					>
						{mode.id === "xlr8" ? (
							<Zap size={11} strokeWidth={1.8} />
						) : mode.id === "promaxthink" ? (
							<Flame size={11} strokeWidth={1.8} />
						) : mode.id === "ultrathink" ? (
							<Brain size={11} strokeWidth={1.8} />
						) : mode.id === "fastthinkworkerz" ? (
							<Zap size={11} strokeWidth={1.8} />
						) : mode.id === "deepseaneuron" ? (
							<Cpu size={11} strokeWidth={1.8} />
						) : mode.id === "doomania" ? (
							<Skull size={11} strokeWidth={1.8} />
						) : mode.id === "workflowz" ? (
							<Workflow size={11} strokeWidth={1.8} />
						) : mode.id === "orchestrate" ? (
							<Layers size={11} strokeWidth={1.8} />
						) : mode.id === "wave" ? (
							<Waves size={11} strokeWidth={1.8} />
						) : mode.id === "sec-review" ? (
							<ShieldAlert size={11} strokeWidth={1.8} />
						) : mode.id === "chillax" ? (
							<Wind size={11} strokeWidth={1.8} />
						) : mode.id === "vibecoding" ? (
							<Gauge size={11} strokeWidth={1.8} />
						) : (
							<Sparkles size={11} strokeWidth={1.8} />
						)}
						<span className="omsk-mode-pill-label">{mode.label}</span>
						{isXlr8Steer && <span className="text-omsk-xxs opacity-85">steer</span>}
					</button>
				);
			})}
			<button
				type="button"
				disabled={disabled}
				aria-pressed={xlr8Basic}
				title="Toggle --basic solo autonomous flag for xlr8 (disconnects from subagents)"
				onClick={handleToggleBasic}
				style={{ "--omsk-pill-color": "#00E5FF" } as CSSProperties}
				className={cx(
					"omsk-mode-pill omsk-pressable shrink-0 rounded-full border px-2 py-0.5 font-mono text-omsk-xxs font-semibold disabled:opacity-45",
					xlr8Basic
						? "omsk-mode-pill--active"
						: xlr8Active
							? "border-[var(--omsk-border-accent)] bg-transparent text-[var(--omsk-accent)]"
							: "border-dashed border-[var(--omsk-border-muted)] bg-transparent text-[var(--omsk-dim)] hover:text-[var(--omsk-text)]",
				)}
			>
				--basic
			</button>
		</div>
	);
}

import "@xterm/xterm/css/xterm.css";
import { Plus, SquareTerminal } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RpcTerminalInfo } from "../../../shared/rpc-types";
import { cx } from "../../lib/format";
import { useT } from "../../lib/i18n";
import { scrollStripOnWheel } from "../../lib/strip-scroll";
import { useTabsStore } from "../../stores/tabs";
import {
	closeTerminal,
	openTerminal,
	setActiveTerminal,
	syncTerminals,
	terminalView,
	useTabTerminals,
	useTerminalsStore,
} from "../../stores/terminals";
import { Button } from "../common";
import { PanelEmpty } from "./workspace-ui";
import { HARNESS_PROFILES, harnessProfile, type HarnessProfile } from "./HarnessProfiles";

/** View key shared with the terminals store: `tabId\0terminalId`. */
function viewKey(tabId: string, terminalId: string): string {
	return `${tabId}\u0000${terminalId}`;
}

/** Harness profile currently bound to a terminal, so the manager can name it. */
const harnessByTerminal = new Map<string, HarnessProfile>();

export function harnessProfileFor(tabId: string, terminalId: string): HarnessProfile | undefined {
	return harnessByTerminal.get(viewKey(tabId, terminalId));
}

function HarnessChip({
	terminal,
	profile,
	active,
	onSelect,
	onClose,
}: {
	terminal: RpcTerminalInfo;
	profile: HarnessProfile | undefined;
	active: boolean;
	onSelect: () => void;
	onClose: () => void;
}) {
	const t = useT();
	const ref = useRef<HTMLDivElement>(null);
	const busy = terminal.running && (terminal.state === "busy" || terminal.state === "starting");
	const asking = terminal.running && terminal.state === "input";
	const title = profile ? profile.label : terminal.title;
	return (
		<div
			ref={ref}
			className={cx(
				"group flex h-7 max-w-44 shrink-0 items-center gap-1 rounded-md pr-0.5 pl-2 text-omsk-sm",
				active ? "bg-(--omsk-selected-bg) text-(--omsk-text)" : "text-(--omsk-muted) hover:text-(--omsk-text)",
			)}
		>
			<button
				type="button"
				aria-pressed={active}
				onClick={onSelect}
				title={title}
				className="flex min-w-0 items-center gap-1.5"
			>
				<span className="shrink-0 text-omsk-xs">{profile ? profile.icon : "🖥"}</span>
				<span className={cx("truncate", !terminal.running && "text-(--omsk-dim) line-through")}>
					{title}
				</span>
				{(busy || asking) && (
					<span
						data-session-state={terminal.state}
						role="img"
						aria-label={t(asking ? "terminal.state.input" : "terminal.state.busy")}
						title={t(asking ? "terminal.state.input" : "terminal.state.busy")}
						className={cx(
							"shrink-0",
							asking
								? "size-1.5 rounded-full bg-(--omsk-warning)"
								: "omsk-signal-light omsk-signal-light--active text-(--omsk-accent)",
						)}
					/>
				)}
			</button>
			<button
				type="button"
				aria-label={t("terminal.close")}
				title={t("terminal.close")}
				onClick={onClose}
				className="flex size-5 shrink-0 items-center justify-center rounded text-(--omsk-dim) opacity-0 hover:bg-(--omsk-selected-bg) hover:text-(--omsk-text) group-hover:opacity-100 focus-visible:opacity-100"
			>
				<Plus size={10} />
			</button>
		</div>
	);
}

/**
 * Terminal panel that launches external CLI harnesses (OpenCode, OMSK CLI,
 * Antigravity CLI, Generic Shell) inside xterm viewlets attached to the active
 * tab. Each harness terminal keeps its own xterm view (outlives the panel) and
 * a busy/idle state dot on its chip.
 */
export function HarnessTerminalPanel() {
	const t = useT();
	const tabId = useTabsStore(state => state.activeTabId);
	const tabCwd = useTabsStore(state => {
		const tab = state.tabs.find(tab => tab.id === state.activeTabId);
		return tab?.cwd ?? "";
	});
	const sidecarUp = useTabsStore(state => {
		const status = state.tabs.find(tab => tab.id === state.activeTabId)?.status;
		return status === "ready" || status === "running";
	});
	const { terminals, activeId } = useTabTerminals(tabId);
	const active = terminals.find(terminal => terminal.terminalId === activeId) ?? null;
	const [profileId, setProfileId] = useState<HarnessProfile["id"]>("omsk");
	const [opening, setOpening] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);
	const [error, setError] = useState<string | null>(null);

	const profile = harnessProfile(profileId);

	const startHarness = useCallback(async (): Promise<void> => {
		if (!tabId || !profile) return;
		setOpening(true);
		setError(null);
		try {
			const terminalId = await openTerminal(tabId);
			if (!terminalId) return;
			harnessByTerminal.set(viewKey(tabId, terminalId), profile);
			void setActiveTerminal(tabId, terminalId);
			// Send the harness command text into the fresh terminal.
			const view = terminalView(tabId, terminalId);
			if (view) {
				const line = [profile.command, ...profile.args].join(" ") + "\r\n";
				view.term.write(line);
			}
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setOpening(false);
		}
	}, [tabId, profile]);

	// Adopt terminals that started before this window loaded.
	useEffect(() => {
		if (!tabId || !sidecarUp) return;
		let cancelled = false;
		void syncTerminals(tabId).then(() => {
			if (cancelled) return;
			const existing = useTerminalsStore.getState().byTab[tabId]?.terminals.length ?? 0;
			if (existing === 0 && !opening) {
				// Do not auto-spawn a harness shell here; the user picks a profile.
			}
		});
		return () => {
			cancelled = true;
		};
	}, [tabId, sidecarUp, opening]);

	// Show the active terminal's xterm and keep it sized to the panel.
	useLayoutEffect(() => {
		const container = containerRef.current;
		if (!tabId || !activeId || !container) return;
		const view = terminalView(tabId, activeId);
		if (!view) return;
		container.appendChild(view.host);
		if (!view.opened) {
			view.term.open(view.host);
			view.opened = true;
		}
		const fitToContainer = (): void => {
			if (container.clientWidth === 0 || container.clientHeight === 0) return;
			try {
				view.fit.fit();
			} catch {
				// xterm measures fonts on first paint; the next resize fits it.
			}
		};
		fitToContainer();
		view.term.focus();
		const observer = new ResizeObserver(fitToContainer);
		observer.observe(container);
		return () => {
			observer.disconnect();
			view.host.remove();
		};
	}, [tabId, activeId]);

	return (
		<div className="flex h-full flex-col">
			<span className="sr-only">{t("panel.tabs.terminal")}</span>
			<div
				onWheel={scrollStripOnWheel}
				className="omsk-tab-scroller flex h-11 shrink-0 items-center gap-1 overflow-x-auto border-b border-(--omsk-border-muted) px-2"
			>
				<select
					value={profileId}
					onChange={e => setProfileId(e.target.value as HarnessProfile["id"])}
					disabled={!sidecarUp || opening}
					className="shrink-0 rounded-md border border-(--omsk-border) bg-(--omsk-input-bg) px-2 py-1 text-omsk-sm text-(--omsk-text) focus-2 focus-ring-offset-0 focus-ring-(--omsk-accent) disabled:opacity-50 disabled:pointer-events-none"
				>
					{HARNESS_PROFILES.map(p => (
						<option key={p.id} value={p.id}>
							{p.icon} {p.label}
						</option>
					))}
				</select>
				{tabId && sidecarUp && (
					<span className="shrink-0 text-omsk-xs text-(--omsk-muted)">
						{cwdLabel(tabCwd)}
					</span>
				)}
				{tabId &&
					terminals.map(terminal => {
						const prof = harnessProfileFor(tabId, terminal.terminalId);
						return (
							<HarnessChip
								key={terminal.terminalId}
								terminal={terminal}
								profile={prof}
								active={terminal.terminalId === activeId}
								onSelect={() => setActiveTerminal(tabId, terminal.terminalId)}
								onClose={() => void closeTerminal(tabId, terminal.terminalId)}
							/>
					 );
					})}
				<button
					type="button"
					aria-label="New harness terminal"
					title="New harness terminal"
					disabled={!sidecarUp || opening || !profile}
					onClick={() => void startHarness()}
					className="omsk-pressable ml-0.5 flex size-7 shrink-0 items-center justify-center rounded-md text-(--omsk-muted) hover:bg-(--omsk-selected-bg) hover:text-(--omsk-text) disabled:pointer-events-none disabled:opacity-40"
				>
					<Plus size={15} />
				</button>
			</div>
			{error && (
				<p className="shrink-0 border-b border-(--omsk-border-muted) bg-(--omsk-error-dim) px-3 py-1.5 text-omsk-xs text-(--omsk-error)">
					{error}
				</p>
			)}
			{active ? (
				<div className="omsk-terminal-viewport min-h-0 flex-1 bg-(--omsk-code-bg) py-1.5 pl-2" ref={containerRef} />
			) : (
				<div className="min-h-0 flex-1 overflow-auto">
					<PanelEmpty
						icon={SquareTerminal}
						title={sidecarUp ? "Open a harness terminal" : "Terminal unavailable"}
						hint={sidecarUp ? "Pick a harness profile and click + to start a terminal in this tab." : "Start a session to use terminal panels."}
						action={
							sidecarUp && profile ? (
								<Button size="sm" variant="secondary" onClick={() => void startHarness()} disabled={opening}>
									{`Launch ${profile.label}`}
								</Button>
							) : undefined
						}
					/>
				</div>
			)}
		</div>
	);
}

function cwdLabel(cwd: string): string {
	if (!cwd) return "—";
	const parts = cwd.split(/[\\/]/).filter(Boolean);
	return parts.length ? parts[parts.length - 1] : cwd;
}

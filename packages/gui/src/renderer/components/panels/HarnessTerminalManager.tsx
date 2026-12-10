import { SquareTerminal, X } from "lucide-react";
import { useCallback, useState } from "react";
import type { RpcTerminalInfo } from "../../../shared/rpc-types";
import { cx } from "../../lib/format";
import { useT } from "../../lib/i18n";
import { useTabsStore } from "../../stores/tabs";
import {
	closeTerminal,
	setActiveTerminal,
	useTerminalsStore,
} from "../../stores/terminals";
import { harnessProfile, type HarnessProfile } from "./HarnessProfiles";
import { Button } from "../common";

/** A row in the manager: one harness terminal attached to a tab. */
function TerminalRow({
	tabId,
	terminal,
	onSelect,
	onClose,
}: {
	tabId: string;
	terminal: RpcTerminalInfo;
	onSelect: () => void;
	onClose: () => void;
}) {
	const t = useT();
	const profile = harnessProfile(terminal.kind);
	const busy = terminal.running && (terminal.state === "busy" || terminal.state === "starting");
	const title = profile ? profile.label : terminal.title;
	return (
		<div
			onClick={onSelect}
			className={cx(
				"group flex items-center gap-2 px-3 py-2 rounded-lg border border-transparent hover:bg-(--omsk-selected-bg)/50 cursor-pointer",
				"transition-colors duration-150",
			)}
		>
			<div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-(--omsk-panel-bg) text-(--omsk-accent) font-mono text-omsk-xs border border-(--omsk-border)">
				{profile ? profile.icon : "🖥"}
			</div>
			<div className="min-w-0 flex-1">
				<div className="flex items-baseline gap-1.5">
					<span className="truncate font-medium text-(--omsk-text)">{title}</span>
					{busy && (
						<span
							role="img"
							aria-label={t("terminal.state.busy")}
							className="omsk-signal-light omsk-signal-light--active text-(--omsk-accent)"
						/>
					)}
				</div>
				<div className="text-omsk-xs text-(--omsk-muted) truncate">
					{profile ? profile.label : "Terminal"} &nbsp;·&nbsp; {tabShortId(tabId)}
				</div>
			</div>
			<button
				type="button"
				aria-label={t("terminal.close")}
				title={t("terminal.close")}
				onClick={onClose}
				className="flex size-5 shrink-0 items-center justify-center rounded text-(--omsk-dim) opacity-0 group-hover:opacity-100 hover:bg-(--omsk-selected-bg) hover:text-(--omsk-text)"
			>
				<X size={12} />
			</button>
		</div>
	);
}

/**
 * Window/dialog that lists all harness terminals across all tabs, lets the user
 * switch between them, shows which harness each terminal is running, and allows
 * closing terminals while keeping at least one terminal per tab.
 */
export function HarnessTerminalManager() {
	const t = useT();
	const tabs = useTabsStore(s => s.tabs);
	const switchTab = useTabsStore(s => s.switchTab);
	const byTab = useTerminalsStore.getState().byTab;
	const [activeTab, setActiveTab] = useState<string | null>(null);
	const [selectedTerminal, setSelectedTerminal] = useState<{ tabId: string; terminalId: string } | null>(null);

	// Rebuild the flat list on every render so it reflects live store state.
	const rows: { tabId: string; tab: { id: string; cwd: string } | undefined; terminal: RpcTerminalInfo }[] = [];
	Object.entries(byTab).forEach(([tabId, tabTerminals]) => {
		for (const terminal of tabTerminals.terminals) {
			rows.push({ tabId, tab: tabs.find(tab => tab.id === tabId), terminal });
		}
	});

	const rowsByTab = new Map<string, typeof rows>();
	for (const row of rows) {
		const list = rowsByTab.get(row.tabId) ?? [];
		list.push(row);
		rowsByTab.set(row.tabId, list);
	}

	const countPerTab = new Map<string, number>();
	for (const [tabId, list] of rowsByTab) countPerTab.set(tabId, list.length);

	const closeTerminalRow = useCallback(
		async (tabId: string, terminalId: string) => {
			const remaining = countPerTab.get(tabId) ?? 0;
			if (remaining <= 1) return; // keep ≥1 terminal per tab
			await closeTerminal(tabId, terminalId);
			if (
				selectedTerminal &&
				selectedTerminal.tabId === tabId &&
				selectedTerminal.terminalId === terminalId
			) {
				setSelectedTerminal(null);
			}
		},
		[selectedTerminal, countPerTab],
	);

	const selectRow = useCallback((tabId: string, terminalId: string) => {
		setSelectedTerminal({ tabId, terminalId });
		void switchTab(tabId);
		void setActiveTerminal(tabId, terminalId);
	}, [switchTab]);

	return (
		<div className="flex h-full w-full flex-col bg-(--omsk-bg) text-(--omsk-text)">
			<div className="flex shrink-0 items-center justify-between gap-2 px-4 py-3 border-b border-(--omsk-border-muted)">
				<div className="flex items-center gap-2">
					<SquareTerminal className="size-5 text-(--omsk-accent)" />
					<span className="font-semibold">Harness Terminals</span>
				</div>
				<span className="text-omsk-xs text-(--omsk-muted)">{rows.length} terminal{rows.length !== 1 ? "s" : ""}</span>
			</div>
			<div className="flex-1 min-h-0 overflow-y-auto p-3">
				{rows.length === 0 ? (
					<div className="flex h-full flex-col items-center justify-center gap-2 text-(--omsk-muted)">
						<p className="text-omsk-sm">No harness terminals</p>
					</div>
				) : (
					<div className="space-y-1">
						{[...rowsByTab.entries()].map(([tabId, list]) => {
							const tab = list[0].tab;
							return (
								<div key={tabId} className="space-y-1">
									{list.length > 1 && (
										<div className="px-2 py-1 text-omsk-xs font-medium text-(--omsk-muted) border-b border-(--omsk-border-muted)">
											{tabShortId(tabId)} &nbsp;·&nbsp; {tab?.cwd ? tabShortCwd(tab.cwd) : "—"}
										</div>
									)}
									{list.map(row => (
										<TerminalRow
											key={row.terminal.terminalId}
											tabId={row.tabId}
											terminal={row.terminal}
											onSelect={() => selectRow(row.tabId, row.terminal.terminalId)}
											onClose={() => void closeTerminalRow(row.tabId, row.terminal.terminalId)}
										/>
									))}
								</div>
							);
						})}
					</div>
				)}
			</div>
			{selectedTerminal && (
				<div className="flex shrink-0 items-center justify-between gap-2 px-4 py-2 border-t border-(--omsk-border-muted) bg-(--omsk-panel-bg)">
					<span className="text-omsk-xs text-(--omsk-muted)">
						{selectedTerminal.tabId.slice(0, 8)}… / {selectedTerminal.terminalId.slice(0, 8)}
					</span>
					<Button size="sm" onClick={() => setSelectedTerminal(null)}>{t("common.close")}</Button>
				</div>
			)}
		</div>
	);
}

function tabShortId(tabId: string): string {
	return tabId.slice(0, 7);
}

function tabShortCwd(cwd: string): string {
	const parts = cwd.split(/[\\/]/).filter(Boolean);
	return parts.length ? parts[parts.length - 1] : cwd;
}

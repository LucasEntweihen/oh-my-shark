/**
 * Multi-Chat Session Manager (Phase 3 — Orca-style concurrent control).
 *
 * Dockable panel listing every open tab/session. Lets the user open, switch,
 * and close tabs (at least one must remain), and toggles between the single
 * active chat and a concurrent grid view of all active chats.
 *
 * Each tab row shows its chip (name, status dot, model badge) and a per-tab
 * model picker that switches the session via `tabRpc.setModel`. In concurrent
 * view it delegates to `ConcurrentChatView`, which renders every tab's
 * `ChatStream` under that tab's own session runtime.
 */

import { Dot, Maximize2, Minimize2, Plus, Trash2, XCircle } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import type { ModelInfo } from "../../../shared/rpc-types";
import type { BadgeVariant } from "../common";
import { createTabRpc } from "../../lib/tab-rpc";
import { sessionRuntime, sessionRuntimeStore, SessionRuntimeProvider } from "../../stores/session-runtime-context";
import { ensureTabRuntime } from "../../stores/tab-runtime";
import { useTabsStore } from "../../stores/tabs";
import { toast } from "../../stores/toast";
import { Badge, Button, Modal } from "../common";
import { ChatStream } from "../chat/ChatStream";
import { ConcurrentChatView } from "./ConcurrentChatView";

interface Props {
	open?: boolean;
	onClose?: () => void;
}

const STATUS_LABEL: Record<string, string> = {
	starting: "Starting",
	restarting: "Restarting",
	ready: "Ready",
	running: "Streaming",
	stopping: "Stopping",
	stopped: "Stopped",
	failed: "Failed",
};

const STATUS_VARIANT: Record<string, BadgeVariant> = {
	starting: "warning",
	restarting: "warning",
	ready: "success",
	running: "success",
	stopping: "muted",
	stopped: "muted",
	failed: "error",
};

function tabTitle(tab: { title?: string; sessionName?: string | null; customTitle?: string }): string {
	return tab.customTitle ?? tab.title ?? tab.sessionName ?? "Untitled";
}

export function MultiChatSessionManager({ open = true, onClose }: Props) {
	const tabs = useTabsStore(s => s.tabs);
	const activeTabId = useTabsStore(s => s.activeTabId);
	const openTab = useTabsStore(s => s.openTab);
	const switchTab = useTabsStore(s => s.switchTab);
	const closeTab = useTabsStore(s => s.closeTab);
	const [concurrent, setConcurrent] = useState(false);

	const handleOpen = useCallback(async () => {
		const id = await openTab({ kind: "agent" });
		if (!id) toast({ variant: "error", title: "New tab failed", message: "The tab pool is at capacity." });
	}, [openTab]);

	const handleClose = useCallback(
		async (id: string) => {
			if (tabs.length <= 1) return;
			await closeTab(id);
		},
		[closeTab, tabs.length],
	);

	const handleSwitch = useCallback(
		async (id: string) => {
			if (id === activeTabId) return;
			await switchTab(id);
			setConcurrent(false);
		},
		[activeTabId, switchTab],
	);

	const activeTab = tabs.find(t => t.id === activeTabId);

	const handleModelSelect = useCallback(
		async (tabId: string, provider: string, modelId: string) => {
			const runtime = sessionRuntime(tabId);
			const command = runtime?.command;
			if (!command) return;
			const tabRpc = createTabRpc(command);
			const response = await tabRpc.setModel(provider, modelId);
			if (!response.success) {
				toast({ variant: "error", title: "Model switch failed", message: response.error ?? "Unknown error" });
			}
		},
		[],
	);

	type MultiChatRow = {
	tab: { id: string; status: string; title?: string; sessionName?: string | null; customTitle?: string };
	model: ModelInfo | null;
	isStreaming: boolean;
	available: ModelInfo[];
	statusLabel: string;
	variant: BadgeVariant;
};
	const rows = useMemo<MultiChatRow[]>(
		() =>
			tabs.map(tab => {
				const modelStore = sessionRuntimeStore(tab.id, "model");
				const sessionStore = sessionRuntimeStore(tab.id, "session");
				const modelState = modelStore?.getState() as { model: ModelInfo | null; availableModels: ModelInfo[] } | undefined;
				const sessionState = sessionStore?.getState() as { isStreaming: boolean } | undefined;
				const model = modelState?.model ?? null;
				const isStreaming = sessionState?.isStreaming ?? false;
				const available = modelState?.availableModels ?? [];
				return {
					tab,
					model,
					isStreaming,
					available,
					statusLabel: STATUS_LABEL[tab.status] ?? tab.status,
					variant: STATUS_VARIANT[tab.status] ?? "muted",
				} as MultiChatRow;
			}),
		[tabs],
	);

	return (
		<Modal dockable open={open} onClose={onClose ?? (() => {})} size="full" bodyClassName="p-0" ariaLabel="Multi-Chat Studio">
			<div className="flex h-full min-h-0 flex-col overflow-hidden">
				<header className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--omsk-border)] bg-[var(--omsk-panel-bg)] px-4 py-3 z-10">
					<div className="flex items-center gap-2">
						<Maximize2 size={15} className="text-[var(--omsk-accent)]" />
						<span className="font-semibold text-[var(--omsk-text)]">Multi-Chat Studio</span>
					</div>
					<div className="flex items-center gap-2">
						<Button
							size="sm"
							variant="secondary"
							icon={concurrent ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
							onClick={() => setConcurrent(c => !c)}
						>
							{concurrent ? "Single view" : "Concurrent view"}
						</Button>
						<Button size="sm" variant="ghost" icon={<Plus size={13} />} onClick={handleOpen}>
							New chat
						</Button>
						<Button size="sm" variant="ghost" icon={<XCircle size={13} />} onClick={onClose}>
							Close
						</Button>
					</div>
				</header>

				{concurrent ? (
					<ConcurrentChatView
						tabIds={tabs.map(t => t.id)}
						activeTabId={activeTabId ?? undefined}
						onFocusTab={handleSwitch}
					/>
				) : (
					<div className="flex-1 min-h-0 overflow-y-auto border-b border-[var(--omsk-border)]">
						{rows.length === 0 ? (
							<div className="flex min-h-0 flex-col items-center justify-center gap-3 text-[var(--omsk-muted)]">
								<Dot size={26} className="text-[var(--omsk-dim)]" />
								<p>No sessions open.</p>
								<Button size="sm" variant="ghost" onClick={handleOpen}>
									Start a new chat
								</Button>
							</div>
						) : (
							<>
								<div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--omsk-border-muted)] bg-[var(--omsk-input-bg)] px-3 py-2">
									<span className="text-omsk-xs font-medium text-[var(--omsk-text-secondary)]">
										{rows.length} session{rows.length === 1 ? "" : "s"}
									</span>
									{rows.length > 1 && (
										<span className="text-omsk-xs text-[var(--omsk-text-secondary)]">
											Active: {tabTitle(activeTab ?? rows[0].tab)}
										</span>
									)}
								</div>
								<div className="overflow-y-auto">
									{rows.map(row => (
										<TabRow
											key={row.tab.id}
											row={row}
											isActive={row.tab.id === activeTabId}
											onSwitch={handleSwitch}
											onClose={handleClose}
											onModelChange={(provider, modelId) =>
												handleModelSelect(row.tab.id, provider, modelId)
											}
										/>
									))}
								</div>
								{activeTab && (
									<div className="flex-1 min-h-0 bg-[var(--omsk-bg)]">
										<SessionRuntimeProvider runtime={ensureTabRuntime(activeTab.id)}>
											<ChatStream />
										</SessionRuntimeProvider>
									</div>
								)}
							</>
						)}
					</div>
				)}
			</div>
		</Modal>
	);
}

type TabRow = {
	tab: { id: string; status: string; title?: string; sessionName?: string | null; customTitle?: string };
	model: ModelInfo | null;
	isStreaming: boolean;
	available: ModelInfo[];
	statusLabel: string;
	variant: BadgeVariant;
};

interface TabRowProps {
	row: TabRow;
	isActive: boolean;
	onSwitch: (id: string) => Promise<void>;
	onClose: (id: string) => Promise<void>;
	onModelChange: (provider: string, modelId: string) => void;
}

function TabRow({ row, isActive, onSwitch, onClose, onModelChange }: TabRowProps) {
	const { tab, model, isStreaming, available, statusLabel, variant } = row;
	const [open, setOpen] = useState(false);
	const currentLabel = model ? (model.name ?? model.id) : "—";

	return (
		<div
			key={tab.id}
			className={`flex shrink-0 items-center justify-between gap-2 border-b border-[var(--omsk-border-muted)] bg-[var(--omsk-input-bg)] px-3 py-2.5 cursor-default select-none ${isActive ? "bg-[color-mix(in_srgb,var(--omsk-accent)_12%,transparent)] border-[var(--omsk-accent)]" : "hover:bg-[var(--omsk-selected-bg)]"}`}
			onClick={onSwitch ? () => void onSwitch(tab.id) : undefined}
		>
			<div className="min-w-0 flex-1 flex items-center gap-2">
				<Badge dot={isStreaming} pulse={isStreaming} variant={variant} className="text-omsk-xs">
					{statusLabel}
				</Badge>
				<span className="truncate text-omsk-sm text-[var(--omsk-text)]">{tabTitle(tab)}</span>
				{model && (
					<span className="ml-2 shrink-0">
						<Badge variant="muted" className="text-omsk-xs">
							{currentLabel}
						</Badge>
					</span>
				)}
			</div>
			<div className="flex items-center gap-2">
				{available.length > 0 ? (
					<select
						value={model ? model.id : ""}
						onChange={e => {
							const picked = available.find(m => m.id === e.target.value);
							if (picked) {
								setOpen(false);
								onModelChange(picked.provider, picked.id);
							}
						}}
						className="rounded-lg border border-[var(--omsk-input-border)] bg-[var(--omsk-input-bg)] px-2 py-1 text-omsk-xs text-[var(--omsk-text)] outline-none focus:border-[var(--omsk-input-focus-border)]"
					>
						<option value="">model</option>
						{available.map(m => (
							<option key={`${m.provider}/${m.id}`} value={m.id}>
								{m.name ?? m.id}
							</option>
						))}
					</select>
				) : null}
				<Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); void onClose(tab.id); }}>
					<Trash2 size={13} />
				</Button>
			</div>
		</div>
	);
}

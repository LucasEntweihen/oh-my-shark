/**
 * GenerativeWorkspace — Workspace unificado com múltiplos chats e terminais
 * na mesma tela. Layout generativo que se adapta ao conteúdo, split-pane
 * para sessões concorrentes, e configuração por-chat de modelos/providers.
 *
 * Cada célula pode ser um chat ou um terminal. O usuário pode dividir a
 * tela em quantas células quiser, cada uma com seu próprio modelo e provedor.
 */

import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { Plus, X, Maximize2, Minimize2, RotateCcw, Layout, Terminal, MessageSquare, Settings } from "lucide-react";
import type { ModelInfo } from "../../../shared/rpc-types";
import { useTabsStore } from "../../stores/tabs";
import { useUiStore } from "../../stores/ui";
import { Badge, Button } from "../common";
import { ChatStream } from "../chat/ChatStream";

type CellType = "chat" | "terminal";

interface WorkspaceCell {
	id: string;
	type: CellType;
	name: string;
	modelId?: string;
	providerId?: string;
	tabId?: string;
	order: number;
}

interface GenerativeWorkspaceProps {
	onClose?: () => void;
}

const DEFAULT_MODELS: ModelInfo[] = [];

export function GenerativeWorkspace({ onClose }: GenerativeWorkspaceProps) {
	const [cells, setCells] = useState<WorkspaceCell[]>([
		{ id: "cell-1", type: "chat", name: "Chat 1", order: 0 },
		{ id: "cell-2", type: "terminal", name: "Terminal 1", order: 1 },
	]);
	const [density, setDensity] = useState<"compact" | "default" | "comfortable">("compact");
	const [showConfig, setShowConfig] = useState(false);
	const [configCellId, setConfigCellId] = useState<string | null>(null);

	const activeTabId = useTabsStore((s) => s.activeTabId);
	const tabs = useTabsStore((s) => s.tabs);

	const cellCount = cells.length;
	const isMulti = cellCount > 1;

	// Layout generativo baseado no número de células
	const layoutStyle = useMemo(() => {
		if (cellCount <= 1) {
			return {
				gridTemplateColumns: "1fr",
				gridTemplateRows: "1fr",
			};
		}
		if (cellCount === 2) {
			return {
				gridTemplateColumns: "1fr 1fr",
				gridTemplateRows: "1fr",
			};
		}
		if (cellCount === 3) {
			return {
				gridTemplateColumns: "1fr 1fr",
				gridTemplateRows: "1fr 1fr",
			};
		}
		if (cellCount === 4) {
			return {
				gridTemplateColumns: "1fr 1fr",
				gridTemplateRows: "1fr 1fr",
			};
		}
		// 5+ células: grid adaptativo
		const cols = Math.ceil(Math.sqrt(cellCount));
		return {
			gridTemplateColumns: `repeat(${cols}, 1fr)`,
			gridTemplateRows: `repeat(${Math.ceil(cellCount / cols)}, 1fr)`,
		};
	}, [cellCount]);

	const addCell = useCallback((type: CellType) => {
		const newId = `cell-${Date.now()}`;
		setCells((prev) => [
			...prev,
			{ id: newId, type, name: type === "chat" ? `Chat ${prev.filter(c => c.type === "chat").length + 1}` : `Terminal ${prev.filter(c => c.type === "terminal").length + 1}`, order: prev.length },
		]);
	}, []);

	const removeCell = useCallback((id: string) => {
		setCells((prev) => prev.filter((c) => c.id !== id));
	}, []);

	const updateCellConfig = useCallback((id: string, updates: Partial<WorkspaceCell>) => {
		setCells((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
	}, []);

	const densityClasses = useMemo(() => {
		switch (density) {
			case "compact":
				return "omsk-density-compact omsk-p-xs omsk-gap-xs";
			case "default":
				return "omsk-density-default omsk-p-sm omsk-gap-sm";
			case "comfortable":
				return "omsk-density-comfortable omsk-p-md omsk-gap-md";
		}
	}, [density]);

	return (
		<div className="omsk-bg-varied h-full w-full flex flex-col" style={{ minHeight: "100vh" }}>
			{/* Header compacto com controles de workspace */}
			<div className="omsk-workspace-cell-header bg-[var(--omsk-bg-secondary)] border-b border-[var(--omsk-border)] flex items-center justify-between px-2 py-1 z-10">
				<div className="flex items-center gap-2">
					<span className="text-[var(--omsk-text-secondary)] text-[var(--text-omsk-xs)] font-medium">
						Generative Workspace
					</span>
					<Badge variant="elevated" className="text-[var(--text-omsk-xs)] px-2 py-0.5">
						{cellCount} células
					</Badge>
				</div>

				<div className="flex items-center gap-1">
					<Button
						size="small"
						variant="outline"
						onClick={() => setShowConfig(!showConfig)}
						className="h-6 px-2"
					>
						<Settings className="w-3 h-3 mr-1" />
						Config
					</Button>
					<Button
						size="small"
						variant="outline"
						onClick={() => addCell("chat")}
						className="h-6 px-2"
					>
						<MessageSquare className="w-3 h-3 mr-1" />
						Chat
					</Button>
					<Button
						size="small"
						variant="outline"
						onClick={() => addCell("terminal")}
						className="h-6 px-2"
					>
						<Terminal className="w-3 h-3 mr-1" />
						Terminal
					</Button>
					<Button
						size="small"
						variant="outline"
						onClick={onClose}
						className="h-6 px-2"
					>
						<X className="w-3 h-3" />
					</Button>
				</div>
			</div>

			{/* Configuração de chat (overpainel) */}
			{showConfig && configCellId && (
				<div className="absolute inset-0 z-50 bg-[color-mix(in_srgb,var(--omsk-bg-primary)_80%,black)] flex items-center justify-center p-4">
					<div className="bg-[var(--omsk-bg-elevated)] border border-[var(--omsk-border)] rounded-lg p-4 w-full max-w-md shadow-2xl">
						<h3 className="text-[var(--omsk-text)] text-[var(--text-omsk-md)] mb-3 font-semibold">
							Configurar {cells.find(c => c.id === configCellId)?.name ?? "Célula"}
						</h3>
						<div className="space-y-3">
							<div>
								<label className="block text-[var(--omsk-text-secondary)] text-[var(--text-omsk-xs)] mb-1">
									Tipo
								</label>
								<select
									className="omsk-compact-input w-full"
									value={cells.find(c => c.id === configCellId)?.type}
									onChange={(e) => {
										const cell = cells.find(c => c.id === configCellId);
										if (cell) updateCellConfig(cell.id, { type: e.target.value as CellType });
									}}
								>
									<option value="chat">Chat</option>
									<option value="terminal">Terminal</option>
								</select>
							</div>
							<div>
								<label className="block text-[var(--omsk-text-secondary)] text-[var(--text-omsk-xs)] mb-1">
									Nome
								</label>
								<input
									className="omsk-compact-input w-full"
									value={cells.find(c => c.id === configCellId)?.name}
									onChange={(e) => {
										const cell = cells.find(c => c.id === configCellId);
										if (cell) updateCellConfig(cell.id, { name: e.target.value });
									}}
								/>
							</div>
							<div>
								<label className="block text-[var(--omsk-text-secondary)] text-[var(--text-omsk-xs)] mb-1">
									Modelo
								</label>
								<select className="omsk-compact-input w-full">
									<option value="">Padrão do sistema</option>
									{DEFAULT_MODELS.map((m) => (
										<option key={m.id} value={m.id}>
											{m.name} ({m.providerId ?? "default"})
										</option>
									))}
								</select>
							</div>
						</div>
						<div className="flex justify-end gap-2 mt-4">
							<Button size="small" variant="outline" onClick={() => setShowConfig(false)} className="h-8 px-3">
								Cancelar
							</Button>
							<Button size="small" variant="default" onClick={() => setShowConfig(false)} className="h-8 px-3 omsk-btn-gradient">
								Salvar
							</Button>
						</div>
					</div>
				</div>
			)}

			{/* Workspace grid */}
			<div
				className={`omsk-unified-workspace ${densityClasses}`}
				style={layoutStyle}
			>
				{cells.map((cell) => {
					const isChat = cell.type === "chat";
					return (
						<div
							key={cell.id}
							className="omsk-workspace-cell"
							style={{ gridColumn: cell.order % 2 === 0 ? "span 1" : "span 1" }}
						>
							<div className="omsk-workspace-cell-header">
								<div className="flex items-center gap-2">
									<span className={isChat ? "text-[var(--omsk-accent)]" : "text-[var(--omsk-success)]"} className="text-[var(--text-omsk-xs)]">
										{isChat ? "💬" : "🖥️"}
									</span>
									<span className="text-[var(--omsk-text)] text-[var(--text-omsk-xs)] font-medium truncate max-w-[120px]">
										{cell.name}
									</span>
									{cell.modelId && (
										<Badge variant="elevated" className="text-[var(--text-omsk-xs)] px-1.5 py-0.5">
											{cell.modelId}
										</Badge>
									)}
								</div>
								<div className="flex items-center gap-1">
									{configCellId === cell.id ? (
										<Button size="small" variant="outline" onClick={() => setConfigCellId(null)} className="h-6 px-2">
											✕
										</Button>
									) : (
										<Button size="small" variant="outline" onClick={() => setConfigCellId(cell.id)} className="h-6 px-2">
											<Settings className="w-3 h-3" />
										</Button>
									)}
									<Button
										size="small"
										variant="outline"
										onClick={() => removeCell(cell.id)}
										className="h-6 px-2 text-[var(--omsk-error)] hover:bg-[var(--omsk-error)]/10"
									>
										<X className="w-3 h-3" />
									</Button>
								</div>
							</div>
							<div className="omsk-workspace-cell-body">
								{isChat ? (
									<div className="omsk-chat-cell h-full">
										<div className="omsk-chat-cell-transcript">
											{activeTabId && tabs.find((t) => t.id === activeTabId) ? (
												<ChatStream tabId={activeTabId} />
											) : (
												<div className="omsk-generative-content h-full flex items-center justify-center" data-placeholder="Selecione uma aba de chat para exibir">
													<div className="text-[var(--omsk-text-muted)] text-[var(--text-omsk-sm)]">
														Nenhum chat ativo. Crie ou selecione uma sessão.
													</div>
												</div>
											)}
										</div>
										<div className="omsk-chat-cell-input">
											<input
												type="text"
												className="omsk-compact-input w-full"
												placeholder="Digite uma mensagem..."
											/>
										</div>
									</div>
								) : (
									<div className="omsk-terminal-cell h-full">
										<div className="omsk-terminal-cell-output">
											<div className="text-[var(--omsk-text-secondary)] text-[var(--text-omsk-xs)] mb-1">
												$ omsk terminal — {cell.name}
											</div>
											<div className="text-[var(--omsk-text)] text-[var(--text-omsk-xs)]">
												Terminal ativo. Digite comandos abaixo.
											</div>
										</div>
										<div className="omsk-chat-cell-input">
											<input
												type="text"
												className="omsk-compact-input w-full"
												placeholder="$ "
											/>
										</div>
									</div>
								)}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}

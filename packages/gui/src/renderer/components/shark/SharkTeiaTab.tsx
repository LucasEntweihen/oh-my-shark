import { Eye, EyeOff, GitBranch, Layers, Network, PlusCircle, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { RpcTeiaEdgeInfo, RpcTeiaNodeInfo, SharkTeiaNodeKind } from "../../../shared/rpc-types";
import { cx } from "../../lib/format";
import { toast } from "../../stores/toast";
import { Badge, Button, Input, TextArea } from "../common";
import { computeCommunities, TEIA_KIND_COLORS, TeiaGraphCanvas } from "./TeiaGraphCanvas";

const TEIA_KINDS: ("all" | SharkTeiaNodeKind)[] = [
	"all",
	"file",
	"symbol",
	"decision",
	"task",
	"test",
	"evidence",
	"fix",
];

export interface SharkTeiaTabProps {
	nodes: RpcTeiaNodeInfo[];
	edges: RpcTeiaEdgeInfo[];
	loading: boolean;
	onSearch: (query?: string, kind?: string, limit?: number) => Promise<void>;
	onRecordDecision: (title: string, rationale: string, files?: string[], symbols?: string[]) => Promise<string | null>;
}

export function SharkTeiaTab({ nodes, edges, loading, onSearch, onRecordDecision }: SharkTeiaTabProps) {
	const [query, setQuery] = useState("");
	const [kind, setKind] = useState<"all" | SharkTeiaNodeKind>("all");
	const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
	const [viewMode, setViewMode] = useState<"graph" | "split" | "list">("graph");
	const [colorMode, setColorMode] = useState<"kind" | "community">("kind");
	const [localDepth, setLocalDepth] = useState<0 | 1 | 2>(0);
	const [showLabels, setShowLabels] = useState(true);
	const [showDecisionForm, setShowDecisionForm] = useState(false);

	const [decisionTitle, setDecisionTitle] = useState("");
	const [decisionRationale, setDecisionRationale] = useState("");
	const [decisionFilesCsv, setDecisionFilesCsv] = useState("");
	const [decisionSymbolsCsv, setDecisionSymbolsCsv] = useState("");

	const nodeById = useMemo(() => new Map(nodes.map(node => [node.id, node])), [nodes]);
	const analytics = useMemo(() => computeCommunities(nodes, edges), [nodes, edges]);
	const selectedNode = selectedNodeId ? (nodeById.get(selectedNodeId) ?? null) : null;

	const visibleEdges = useMemo(() => {
		if (!selectedNodeId) return edges;
		return edges.filter(edge => edge.sourceId === selectedNodeId || edge.targetId === selectedNodeId);
	}, [edges, selectedNodeId]);

	const runSearch = (nextKind = kind) => {
		void onSearch(query.trim() || undefined, nextKind === "all" ? undefined : nextKind, 200);
	};

	const submitDecision = async () => {
		if (!decisionTitle.trim() || !decisionRationale.trim()) return;
		const files = decisionFilesCsv
			.split(",")
			.map(s => s.trim())
			.filter(Boolean);
		const symbols = decisionSymbolsCsv
			.split(",")
			.map(s => s.trim())
			.filter(Boolean);
		const id = await onRecordDecision(decisionTitle.trim(), decisionRationale.trim(), files, symbols);
		if (id) {
			setDecisionTitle("");
			setDecisionRationale("");
			setDecisionFilesCsv("");
			setDecisionSymbolsCsv("");
			setShowDecisionForm(false);
			setSelectedNodeId(id);
			toast({ variant: "success", title: "Architectural Decision Recorded", message: `Node ${id}` });
		}
	};

	return (
		<div className="space-y-3">
			{/* Obsidian-style Graph Toolbar: Search, Kind Filters, Display Controls */}
			<div className="space-y-2.5 rounded-xl border border-[var(--omsk-border-muted)] bg-[var(--omsk-bg-secondary)]/60 p-3">
				<div className="flex flex-wrap items-center gap-2">
					<div className="min-w-52 flex-1">
						<Input
							compact
							value={query}
							onChange={e => setQuery(e.target.value)}
							onKeyDown={e => {
								if (e.key === "Enter") runSearch();
							}}
							placeholder="Search Mente em Teia (FTS5: files, symbols, decisions, tests...)"
						/>
					</div>
					<Button variant="primary" size="sm" onClick={() => runSearch()} disabled={loading}>
						<Search size={13} />
						Search
					</Button>
					<div className="flex items-center rounded-lg border border-[var(--omsk-border-muted)] p-0.5 text-omsk-xxs">
						{(["graph", "split", "list"] as const).map(mode => (
							<button
								key={mode}
								type="button"
								onClick={() => setViewMode(mode)}
								className={cx(
									"rounded-md px-2 py-1 font-medium capitalize transition-colors",
									viewMode === mode
										? "bg-[var(--omsk-accent)]/20 text-[var(--omsk-accent-bright)]"
										: "text-[var(--omsk-muted)] hover:text-[var(--omsk-text)]",
								)}
							>
								{mode}
							</button>
						))}
					</div>
					<Button
						variant="secondary"
						size="sm"
						onClick={() => setColorMode(m => (m === "kind" ? "community" : "kind"))}
						title="Switch node coloring between semantic kind and Graphify community clusters"
					>
						<Layers size={13} />
						{colorMode === "kind" ? "By Kind" : "By Cluster"}
					</Button>
					<Button
						variant="ghost"
						size="sm"
						onClick={() => setShowLabels(v => !v)}
						title="Toggle node labels"
					>
						{showLabels ? <Eye size={13} /> : <EyeOff size={13} />}
					</Button>
					<Button
						variant={showDecisionForm ? "primary" : "secondary"}
						size="sm"
						onClick={() => setShowDecisionForm(v => !v)}
					>
						<PlusCircle size={13} />
						Decision
					</Button>
				</div>

				<div className="flex flex-wrap items-center justify-between gap-2">
					<div className="flex flex-wrap items-center gap-1.5">
						{TEIA_KINDS.map(item => {
							const active = kind === item;
							const dot = item === "all" ? undefined : TEIA_KIND_COLORS[item];
							return (
								<button
									key={item}
									type="button"
									onClick={() => {
										setKind(item);
										runSearch(item);
									}}
									className={cx(
										"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-omsk-xxs transition-colors",
										active
											? "border-[var(--omsk-border-accent)] bg-[var(--omsk-accent-dim)] text-[var(--omsk-accent-bright)]"
											: "border-[var(--omsk-border-muted)] text-[var(--omsk-muted)] hover:border-[var(--omsk-border-strong)] hover:text-[var(--omsk-text)]",
									)}
								>
									{dot && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: dot }} />}
									{item}
								</button>
							);
						})}
					</div>

					{selectedNodeId && (
						<div className="flex items-center gap-1 text-omsk-xxs text-[var(--omsk-muted)]">
							<span>Depth:</span>
							{([0, 1, 2] as const).map(depth => (
								<button
									key={depth}
									type="button"
									onClick={() => setLocalDepth(depth)}
									className={cx(
										"rounded border px-1.5 py-0.5 font-mono",
										localDepth === depth
											? "border-[var(--omsk-border-accent)] bg-[var(--omsk-accent-dim)] text-[var(--omsk-accent-bright)]"
											: "border-[var(--omsk-border-muted)] hover:text-[var(--omsk-text)]",
									)}
								>
									{depth === 0 ? "All" : `${depth}-hop`}
								</button>
							))}
						</div>
					)}
				</div>
			</div>

			{/* Collapsible Record Decision Drawer */}
			{showDecisionForm && (
				<div className="space-y-2.5 rounded-xl border border-[var(--omsk-border-accent)]/50 bg-[var(--omsk-bg-secondary)] p-3.5">
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-1.5 text-omsk-sm font-semibold text-[var(--omsk-text)]">
							<PlusCircle size={14} className="text-[var(--omsk-accent)]" />
							Record Architectural Decision in Mente em Teia
						</div>
						<button
							type="button"
							onClick={() => setShowDecisionForm(false)}
							className="text-[var(--omsk-muted)] hover:text-[var(--omsk-text)]"
						>
							<X size={14} />
						</button>
					</div>
					<Input
						compact
						value={decisionTitle}
						onChange={e => setDecisionTitle(e.target.value)}
						placeholder="Decision title (e.g., Wire Shark & Orchestrator RPC into sidecar)"
					/>
					<TextArea
						rows={2}
						value={decisionRationale}
						onChange={e => setDecisionRationale(e.target.value)}
						placeholder="Rationale, architectural invariants, and evidence..."
					/>
					<div className="grid grid-cols-1 gap-2 md:grid-cols-2">
						<Input
							compact
							value={decisionFilesCsv}
							onChange={e => setDecisionFilesCsv(e.target.value)}
							placeholder="Evidence files (comma-separated)"
						/>
						<Input
							compact
							value={decisionSymbolsCsv}
							onChange={e => setDecisionSymbolsCsv(e.target.value)}
							placeholder="Affected symbols (comma-separated)"
						/>
					</div>
					<div className="flex justify-end">
						<Button
							variant="primary"
							size="sm"
							onClick={() => void submitDecision()}
							disabled={loading || !decisionTitle.trim() || !decisionRationale.trim()}
						>
							Record Decision
						</Button>
					</div>
				</div>
			)}

			{/* Main Obsidian-like Graph + Right Node Inspector */}
			{viewMode !== "list" && (
				<div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
					<TeiaGraphCanvas
						nodes={nodes}
						edges={edges}
						selectedNodeId={selectedNodeId}
						onSelectNode={setSelectedNodeId}
						colorMode={colorMode}
						localDepth={localDepth}
						showLabels={showLabels}
					/>

					{/* Node Inspector Sidebar */}
					<div className="flex h-[460px] flex-col rounded-xl border border-[var(--omsk-border-muted)] bg-[var(--omsk-bg-secondary)]/70 p-3">
						<div className="mb-2 flex items-center justify-between border-b border-[var(--omsk-border-muted)] pb-2">
							<span className="flex items-center gap-1.5 text-omsk-xs font-semibold tracking-wider text-[var(--omsk-muted)] uppercase">
								<Network size={13} className="text-[var(--omsk-accent)]" />
								Inspector
							</span>
							{selectedNode && (
								<button
									type="button"
									onClick={() => setSelectedNodeId(null)}
									className="text-omsk-xxs text-[var(--omsk-muted)] hover:text-[var(--omsk-text)]"
								>
									Clear
								</button>
							)}
						</div>

						{selectedNode ? (
							<div className="flex-1 space-y-3 overflow-y-auto pr-1 text-omsk-xs">
								<div className="space-y-1">
									<div className="flex flex-wrap items-center gap-1.5">
										<Badge variant="info">{selectedNode.kind}</Badge>
										<Badge>cluster #{analytics.communities.get(selectedNode.id) ?? 0}</Badge>
										<Badge>{analytics.degrees.get(selectedNode.id) ?? 0} links</Badge>
									</div>
									<h4 className="break-words font-mono text-omsk-sm font-semibold text-[var(--omsk-text)]">
										{selectedNode.name}
									</h4>
									<p className="truncate font-mono text-[10px] text-[var(--omsk-dim)]">{selectedNode.id}</p>
								</div>

								{selectedNode.content && (
									<div className="rounded-lg border border-[var(--omsk-border-muted)] bg-[var(--omsk-bg-primary)]/70 p-2.5 text-omsk-xs leading-relaxed text-[var(--omsk-muted)] whitespace-pre-wrap">
										{selectedNode.content}
									</div>
								)}

								<div className="space-y-1.5">
									<div className="flex items-center gap-1 text-omsk-xxs font-semibold tracking-wider text-[var(--omsk-dim)] uppercase">
										<GitBranch size={11} />
										Connected Nodes ({visibleEdges.length})
									</div>
									{visibleEdges.length === 0 ? (
										<p className="text-omsk-xxs text-[var(--omsk-dim)]">No linked edges for this node.</p>
									) : (
										<div className="space-y-1">
											{visibleEdges.slice(0, 24).map(edge => {
												const isOut = edge.sourceId === selectedNode.id;
												const otherId = isOut ? edge.targetId : edge.sourceId;
												const other = nodeById.get(otherId);
												return (
													<button
														key={edge.id}
														type="button"
														onClick={() => setSelectedNodeId(otherId)}
														className="flex w-full items-center justify-between gap-2 rounded-md border border-[var(--omsk-border-muted)] bg-[var(--omsk-bg-primary)]/40 px-2 py-1 text-left hover:border-[var(--omsk-border-accent)]"
													>
														<span className="truncate font-mono text-[11px] text-[var(--omsk-text)]">
															{isOut ? "→" : "←"} {other?.name ?? otherId}
														</span>
														<span className="shrink-0 font-mono text-[10px] text-[var(--omsk-accent)]">
															{edge.relation}
														</span>
													</button>
												);
											})}
										</div>
									)}
								</div>
							</div>
						) : (
							<div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-omsk-xs text-[var(--omsk-dim)]">
								<Network size={28} className="opacity-35" />
								<p>Click any node in the graph to inspect its links, cluster, and rationale.</p>
								<p className="text-[11px] opacity-75">Drag nodes · Scroll to zoom · Drag background to pan</p>
							</div>
						)}
					</div>
				</div>
			)}

			{/* Structured List View (for Split or List mode) */}
			{viewMode !== "graph" && (
				<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
					<div className="max-h-72 space-y-1.5 overflow-y-auto rounded-xl border border-[var(--omsk-border-muted)] p-3">
						<div className="text-omsk-xs font-semibold text-[var(--omsk-muted)]">Nodes ({nodes.length})</div>
						{nodes.map(node => (
							<button
								key={node.id}
								type="button"
								onClick={() => setSelectedNodeId(node.id)}
								className={cx(
									"flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-omsk-xs",
									selectedNodeId === node.id
										? "border-[var(--omsk-border-accent)] bg-[var(--omsk-accent-dim)]"
										: "border-[var(--omsk-border-muted)] hover:border-[var(--omsk-border-strong)]",
								)}
							>
								<span className="truncate font-mono text-[var(--omsk-text)]">{node.name}</span>
								<Badge>{node.kind}</Badge>
							</button>
						))}
					</div>
					<div className="max-h-72 space-y-1.5 overflow-y-auto rounded-xl border border-[var(--omsk-border-muted)] p-3">
						<div className="text-omsk-xs font-semibold text-[var(--omsk-muted)]">Edges ({visibleEdges.length})</div>
						{visibleEdges.map(edge => (
							<div
								key={edge.id}
								className="flex items-center justify-between gap-2 rounded-lg border border-[var(--omsk-border-muted)] px-2.5 py-1.5 font-mono text-[11px]"
							>
								<span className="truncate text-[var(--omsk-text)]">
									{nodeById.get(edge.sourceId)?.name ?? edge.sourceId} →{" "}
									{nodeById.get(edge.targetId)?.name ?? edge.targetId}
								</span>
								<Badge variant="info">{edge.relation}</Badge>
							</div>
						))}
					</div>
				</div>
			)}
		</div>
	);
}

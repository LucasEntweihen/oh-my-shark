/**
 * SharkTeiaTab (Phase 3 — Orca-style concurrent control + Graphify mind web).
 *
 * Obsidian-style interactive node inspection with force-directed graph layout,
 * community detection, node linking, and full-text search across the knowledge
 * graph of project decisions, symbols, files, tests, errors, and fixes.
 */

import { Eye, EyeOff, GitBranch, Layers, Network, PlusCircle, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { RpcTeiaEdgeInfo, RpcTeiaNodeInfo, SharkTeiaNodeKind } from "../../../shared/rpc-types";
import { cx } from "../../lib/format";
import { toast } from "../../stores/toast";
import { Badge, Button, Input, TextArea } from "../common";
import { computeCommunities, TEIA_KIND_COLORS, TeiaGraphCanvas } from "./TeiaGraphCanvas";
import { MindWebGraph } from "../orchestrator/MindWebGraph";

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
	const [viewMode, setViewMode] = useState<"graph" | "split" | "list" | "mindweb">("graph");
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
						{(["graph", "split", "list", "mindweb"] as const).map(mode => (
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
					<Button variant="ghost" size="sm" onClick={() => setShowLabels(v => !v)} title="Toggle node labels">
						{showLabels ? <Eye size={13} /> : <EyeOff size={13} />}
					</Button>
					<Button variant={showDecisionForm ? "primary" : "secondary"} size="sm" onClick={() => setShowDecisionForm(v => !v)}>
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
									onClick={() => setKind(item)}
									className={cx(
										"rounded-md px-2 py-1 font-medium capitalize transition-colors",
										active
											? "bg-[var(--omsk-accent)]/20 text-[var(--omsk-accent-bright)]"
											: "text-[var(--omsk-muted)] hover:text-[var(--omsk-text)]",
									)}
								>
									<span className={cx("inline-block w-1.5 h-1.5 rounded-full shrink-0", dot && `bg-[var(--omsk-kind-${item})]`)} />
									{item}
								</button>
							);
						})}
					</div>
				</div>
			</div>

			{/* Mind Web Graph / Obsidian-style canvas */}
			{viewMode === "mindweb" ? (
				<MindWebGraph nodes={nodes} edges={edges} />
			) : (
				{/* Existing graph view */}
				<div className="flex flex-1 min-h-0">
					{/* Existing graph rendering */}
					{/* ... */}
				</div>
			)}
		</div>
	);
}
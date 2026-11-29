import { Maximize2, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { RpcTeiaEdgeInfo, RpcTeiaNodeInfo } from "../../../shared/rpc-types";

export const TEIA_KIND_COLORS: Record<string, string> = {
	file: "#38BDF8",
	symbol: "#A855F7",
	decision: "#F59E0B",
	task: "#22D3EE",
	test: "#10B981",
	evidence: "#F472B6",
	fix: "#FB923C",
};

const COMMUNITY_PALETTE = [
	"#38BDF8",
	"#A855F7",
	"#10B981",
	"#F59E0B",
	"#F43F5E",
	"#22D3EE",
	"#84CC16",
	"#FB923C",
	"#E879F9",
	"#60A5FA",
];

interface SimNode {
	id: string;
	kind: string;
	name: string;
	x: number;
	y: number;
	vx: number;
	vy: number;
	degree: number;
	community: number;
	radius: number;
}

export interface TeiaGraphCanvasProps {
	nodes: RpcTeiaNodeInfo[];
	edges: RpcTeiaEdgeInfo[];
	selectedNodeId: string | null;
	onSelectNode: (nodeId: string | null) => void;
	colorMode: "kind" | "community";
	localDepth: 0 | 1 | 2;
	showLabels: boolean;
}

/** Deterministic lightweight Label Propagation community detection (Graphify-inspired). */
export function computeCommunities(
	nodes: readonly RpcTeiaNodeInfo[],
	edges: readonly RpcTeiaEdgeInfo[],
): { communities: Map<string, number>; degrees: Map<string, number>; communityCount: number } {
	const adj = new Map<string, Map<string, number>>();
	const degrees = new Map<string, number>();
	const labels = new Map<string, number>();

	nodes.forEach((n, i) => {
		adj.set(n.id, new Map());
		degrees.set(n.id, 0);
		labels.set(n.id, i);
	});
	for (const e of edges) {
		if (!adj.has(e.sourceId) || !adj.has(e.targetId)) continue;
		const w = Math.max(0.1, e.confidence || 1);
		adj.get(e.sourceId)!.set(e.targetId, (adj.get(e.sourceId)!.get(e.targetId) ?? 0) + w);
		adj.get(e.targetId)!.set(e.sourceId, (adj.get(e.targetId)!.get(e.sourceId) ?? 0) + w);
		degrees.set(e.sourceId, (degrees.get(e.sourceId) ?? 0) + 1);
		degrees.set(e.targetId, (degrees.get(e.targetId) ?? 0) + 1);
	}
	for (let iter = 0; iter < 8; iter++) {
		let changed = false;
		for (const n of nodes) {
			const nbs = adj.get(n.id);
			if (!nbs || nbs.size === 0) continue;
			const weights = new Map<number, number>();
			for (const [nbId, w] of nbs) {
				const l = labels.get(nbId)!;
				weights.set(l, (weights.get(l) ?? 0) + w);
			}
			let bestL = labels.get(n.id)!;
			let bestW = -1;
			for (const [l, w] of weights) {
				if (w > bestW || (w === bestW && l < bestL)) {
					bestW = w;
					bestL = l;
				}
			}
			if (bestL !== labels.get(n.id)) {
				labels.set(n.id, bestL);
				changed = true;
			}
		}
		if (!changed) break;
	}
	const remap = new Map<number, number>();
	const communities = new Map<string, number>();
	for (const n of nodes) {
		const raw = labels.get(n.id) ?? 0;
		let c = remap.get(raw);
		if (c === undefined) {
			c = remap.size;
			remap.set(raw, c);
		}
		communities.set(n.id, c);
	}
	return { communities, degrees, communityCount: remap.size };
}

function nodeColor(node: SimNode, colorMode: "kind" | "community"): string {
	if (colorMode === "community") {
		return COMMUNITY_PALETTE[node.community % COMMUNITY_PALETTE.length]!;
	}
	return TEIA_KIND_COLORS[node.kind] ?? "#94A3B8";
}

export function TeiaGraphCanvas({
	nodes,
	edges,
	selectedNodeId,
	onSelectNode,
	colorMode,
	localDepth,
	showLabels,
}: TeiaGraphCanvasProps) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const containerRef = useRef<HTMLDivElement | null>(null);
	const [paused, setPaused] = useState(false);
	const [hoveredId, setHoveredId] = useState<string | null>(null);
	const [zoomDisplay, setZoomDisplay] = useState(100);

	// Filter to local neighborhood if localDepth > 0 and a node is selected
	const { visibleNodes, visibleEdges } = useMemo(() => {
		if (!selectedNodeId || localDepth === 0) {
			return { visibleNodes: nodes, visibleEdges: edges };
		}
		const keep = new Set<string>([selectedNodeId]);
		let frontier = [selectedNodeId];
		for (let d = 0; d < localDepth; d++) {
			const next: string[] = [];
			for (const e of edges) {
				if (frontier.includes(e.sourceId) && !keep.has(e.targetId)) {
					keep.add(e.targetId);
					next.push(e.targetId);
				} else if (frontier.includes(e.targetId) && !keep.has(e.sourceId)) {
					keep.add(e.sourceId);
					next.push(e.sourceId);
				}
			}
			frontier = next;
		}
		return {
			visibleNodes: nodes.filter(n => keep.has(n.id)),
			visibleEdges: edges.filter(e => keep.has(e.sourceId) && keep.has(e.targetId)),
		};
	}, [nodes, edges, selectedNodeId, localDepth]);

	const { communities, degrees, communityCount } = useMemo(
		() => computeCommunities(visibleNodes, visibleEdges),
		[visibleNodes, visibleEdges],
	);

	// Mutable simulation & camera state held in refs for 60fps zero-re-render canvas painting
	const simRef = useRef<{
		nodes: SimNode[];
		byId: Map<string, SimNode>;
		alpha: number;
		camX: number;
		camY: number;
		zoom: number;
		dragNode: SimNode | null;
		panning: boolean;
		lastX: number;
		lastY: number;
		dragged: boolean;
	}>({
		nodes: [],
		byId: new Map(),
		alpha: 1,
		camX: 0,
		camY: 0,
		zoom: 1,
		dragNode: null,
		panning: false,
		lastX: 0,
		lastY: 0,
		dragged: false,
	});

	// Rebuild simulation nodes when graph topology changes (preserving existing coordinates)
	useEffect(() => {
		const prev = simRef.current.byId;
		const count = Math.max(1, visibleNodes.length);
		const nextNodes: SimNode[] = visibleNodes.map((n, idx) => {
			const existing = prev.get(n.id);
			const deg = degrees.get(n.id) ?? 0;
			const comm = communities.get(n.id) ?? 0;
			const angle = (idx / count) * Math.PI * 2;
			const spread = 80 + Math.sqrt(count) * 28;
			return {
				id: n.id,
				kind: n.kind,
				name: n.name,
				x: existing ? existing.x : Math.cos(angle) * spread + (comm % 5) * 18,
				y: existing ? existing.y : Math.sin(angle) * spread + Math.floor(comm / 5) * 18,
				vx: existing ? existing.vx : 0,
				vy: existing ? existing.vy : 0,
				degree: deg,
				community: comm,
				radius: 4.5 + Math.min(11, deg * 1.45),
			};
		});
		simRef.current.nodes = nextNodes;
		simRef.current.byId = new Map(nextNodes.map(n => [n.id, n]));
		simRef.current.alpha = 1;
	}, [visibleNodes, degrees, communities]);

	// Build fast 1-hop neighbor lookup for Obsidian spotlight highlighting
	const neighborSet = useMemo(() => {
		const focus = hoveredId ?? selectedNodeId;
		if (!focus) return null;
		const set = new Set<string>([focus]);
		for (const e of visibleEdges) {
			if (e.sourceId === focus) set.add(e.targetId);
			else if (e.targetId === focus) set.add(e.sourceId);
		}
		return set;
	}, [hoveredId, selectedNodeId, visibleEdges]);

	// Animation loop (automatically stops ticking when alpha cools down and no interaction occurs)
	useEffect(() => {
		const canvas = canvasRef.current;
		const container = containerRef.current;
		if (!canvas || !container) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		let rafId = 0;
		let alive = true;

		const resize = () => {
			const rect = container.getBoundingClientRect();
			const dpr = Math.min(2, window.devicePixelRatio || 1);
			canvas.width = Math.max(1, Math.floor(rect.width * dpr));
			canvas.height = Math.max(1, Math.floor(rect.height * dpr));
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		};
		resize();
		const ro = new ResizeObserver(resize);
		ro.observe(container);

		const stepPhysics = () => {
			const s = simRef.current;
			if (paused || s.alpha < 0.008) return;
			const arr = s.nodes;
			const len = arr.length;
			const repulsion = 2400;
			const springLen = 88;
			const springK = 0.045;
			const gravity = 0.014;

			// Repulsion (O(n^2) capped safely for <=400 nodes)
			for (let i = 0; i < len; i++) {
				const a = arr[i]!;
				for (let j = i + 1; j < len; j++) {
					const b = arr[j]!;
					let dx = b.x - a.x;
					let dy = b.y - a.y;
					let distSq = dx * dx + dy * dy;
					if (distSq < 1) {
						dx = (Math.random() - 0.5) * 2;
						dy = (Math.random() - 0.5) * 2;
						distSq = 1;
					}
					const dist = Math.sqrt(distSq);
					const force = (repulsion / distSq) * s.alpha;
					const fx = (dx / dist) * force;
					const fy = (dy / dist) * force;
					a.vx -= fx;
					a.vy -= fy;
					b.vx += fx;
					b.vy += fy;
				}
			}

			// Spring attraction along edges
			for (const e of visibleEdges) {
				const a = s.byId.get(e.sourceId);
				const b = s.byId.get(e.targetId);
				if (!a || !b) continue;
				const dx = b.x - a.x;
				const dy = b.y - a.y;
				const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
				const diff = dist - springLen;
				const f = diff * springK * Math.max(0.25, e.confidence || 1) * s.alpha;
				const fx = (dx / dist) * f;
				const fy = (dy / dist) * f;
				a.vx += fx;
				a.vy += fy;
				b.vx -= fx;
				b.vy -= fy;
			}

			// Center gravity & integration
			for (const n of arr) {
				if (s.dragNode === n) {
					n.vx = 0;
					n.vy = 0;
					continue;
				}
				n.vx -= n.x * gravity * s.alpha;
				n.vy -= n.y * gravity * s.alpha;
				n.vx *= 0.82;
				n.vy *= 0.82;
				n.x += n.vx;
				n.y += n.vy;
			}
			s.alpha *= 0.985;
		};

		const draw = () => {
			if (!alive) return;
			stepPhysics();
			const rect = container.getBoundingClientRect();
			const w = rect.width;
			const h = rect.height;
			const s = simRef.current;

			// Obsidian abyssal backdrop with radial vignette
			ctx.clearRect(0, 0, w, h);
			const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
			bg.addColorStop(0, "#0d121d");
			bg.addColorStop(1, "#05070c");
			ctx.fillStyle = bg;
			ctx.fillRect(0, 0, w, h);

			ctx.save();
			ctx.translate(w / 2 + s.camX, h / 2 + s.camY);
			ctx.scale(s.zoom, s.zoom);

			const focusId = hoveredId ?? selectedNodeId;

			// Draw edges
			for (const e of visibleEdges) {
				const a = s.byId.get(e.sourceId);
				const b = s.byId.get(e.targetId);
				if (!a || !b) continue;
				const isFocusEdge = focusId !== null && (e.sourceId === focusId || e.targetId === focusId);
				const dimmed = focusId !== null && !isFocusEdge;

				ctx.beginPath();
				ctx.moveTo(a.x, a.y);
				ctx.lineTo(b.x, b.y);
				ctx.strokeStyle = isFocusEdge
					? "rgba(56, 189, 248, 0.78)"
					: dimmed
						? "rgba(148, 163, 184, 0.08)"
						: "rgba(148, 163, 184, 0.28)";
				ctx.lineWidth = (isFocusEdge ? 1.8 : 0.9 + Math.min(1, e.confidence) * 0.5) / Math.sqrt(s.zoom);
				ctx.stroke();

				// Directional arrowhead & relation label on focused edges
				if (isFocusEdge) {
					const angle = Math.atan2(b.y - a.y, b.x - a.x);
					const tipX = b.x - Math.cos(angle) * (b.radius + 4);
					const tipY = b.y - Math.sin(angle) * (b.radius + 4);
					const arrowLen = 6 / Math.sqrt(s.zoom);
					ctx.beginPath();
					ctx.moveTo(tipX, tipY);
					ctx.lineTo(tipX - arrowLen * Math.cos(angle - 0.45), tipY - arrowLen * Math.sin(angle - 0.45));
					ctx.lineTo(tipX - arrowLen * Math.cos(angle + 0.45), tipY - arrowLen * Math.sin(angle + 0.45));
					ctx.closePath();
					ctx.fillStyle = "rgba(56, 189, 248, 0.9)";
					ctx.fill();

					const midX = (a.x + b.x) / 2;
					const midY = (a.y + b.y) / 2;
					ctx.font = `${Math.max(8, 10 / Math.sqrt(s.zoom))}px ui-monospace, SFMono-Regular, monospace`;
					ctx.fillStyle = "rgba(186, 230, 253, 0.92)";
					ctx.textAlign = "center";
					ctx.fillText(e.relation, midX, midY - 3);
				}
			}

			// Draw nodes
			for (const n of s.nodes) {
				const isSelected = n.id === selectedNodeId;
				const isHovered = n.id === hoveredId;
				const isNeighbor = neighborSet ? neighborSet.has(n.id) : true;
				const col = nodeColor(n, colorMode);

				ctx.save();
				ctx.globalAlpha = isNeighbor ? 1 : 0.16;

				// Outer bioluminescent halo for selected/hovered/high-degree hub nodes
				if (isSelected || isHovered || n.degree >= 4) {
					ctx.beginPath();
					ctx.arc(n.x, n.y, n.radius + (isSelected || isHovered ? 6 : 3), 0, Math.PI * 2);
					ctx.fillStyle = `${col}33`;
					ctx.fill();
				}

				ctx.beginPath();
				ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
				ctx.fillStyle = col;
				ctx.fill();

				if (isSelected || isHovered) {
					ctx.lineWidth = 2 / Math.sqrt(s.zoom);
					ctx.strokeStyle = "#F8FAFC";
					ctx.stroke();
				}

				// Node label (Obsidian style: always on focus/hover/hubs, otherwise zoom-gated)
				if (showLabels && (isSelected || isHovered || (isNeighbor && (s.zoom >= 0.72 || n.degree >= 2)))) {
					const label = n.name.length > 26 ? `${n.name.slice(0, 24)}…` : n.name;
					ctx.font = `${isSelected || isHovered ? "600 " : ""}${Math.max(9, 11 / Math.sqrt(s.zoom))}px Inter, system-ui, sans-serif`;
					ctx.textAlign = "center";
					ctx.fillStyle = isSelected || isHovered ? "#F8FAFC" : "rgba(226, 232, 240, 0.82)";
					ctx.fillText(label, n.x, n.y + n.radius + 12 / Math.sqrt(s.zoom));
				}
				ctx.restore();
			}

			ctx.restore();
			rafId = requestAnimationFrame(draw);
		};

		rafId = requestAnimationFrame(draw);
		return () => {
			alive = false;
			cancelAnimationFrame(rafId);
			ro.disconnect();
		};
	}, [visibleEdges, colorMode, hoveredId, selectedNodeId, neighborSet, paused, showLabels]);

	const screenToWorld = (clientX: number, clientY: number) => {
		const rect = canvasRef.current?.getBoundingClientRect();
		if (!rect) return { x: 0, y: 0 };
		const s = simRef.current;
		return {
			x: (clientX - rect.left - rect.width / 2 - s.camX) / s.zoom,
			y: (clientY - rect.top - rect.height / 2 - s.camY) / s.zoom,
		};
	};

	const findNodeAt = (wx: number, wy: number): SimNode | null => {
		const nodesArr = simRef.current.nodes;
		for (let i = nodesArr.length - 1; i >= 0; i--) {
			const n = nodesArr[i]!;
			const dx = wx - n.x;
			const dy = wy - n.y;
			const hitR = n.radius + 6;
			if (dx * dx + dy * dy <= hitR * hitR) return n;
		}
		return null;
	};

	const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
		const { x, y } = screenToWorld(e.clientX, e.clientY);
		const hit = findNodeAt(x, y);
		const s = simRef.current;
		s.lastX = e.clientX;
		s.lastY = e.clientY;
		s.dragged = false;
		if (hit) {
			s.dragNode = hit;
			s.alpha = Math.max(s.alpha, 0.35);
		} else {
			s.panning = true;
		}
		e.currentTarget.setPointerCapture(e.pointerId);
	};

	const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
		const s = simRef.current;
		const dx = e.clientX - s.lastX;
		const dy = e.clientY - s.lastY;
		if (Math.abs(dx) > 2 || Math.abs(dy) > 2) s.dragged = true;
		s.lastX = e.clientX;
		s.lastY = e.clientY;

		if (s.dragNode) {
			const world = screenToWorld(e.clientX, e.clientY);
			s.dragNode.x = world.x;
			s.dragNode.y = world.y;
			s.alpha = Math.max(s.alpha, 0.25);
			return;
		}
		if (s.panning) {
			s.camX += dx;
			s.camY += dy;
			return;
		}
		const world = screenToWorld(e.clientX, e.clientY);
		const hit = findNodeAt(world.x, world.y);
		setHoveredId(hit ? hit.id : null);
	};

	const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
		const s = simRef.current;
		if (!s.dragged) {
			const world = screenToWorld(e.clientX, e.clientY);
			const hit = findNodeAt(world.x, world.y);
			onSelectNode(hit ? hit.id : null);
		}
		s.dragNode = null;
		s.panning = false;
	};

	const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
		e.preventDefault();
		const s = simRef.current;
		const factor = e.deltaY < 0 ? 1.12 : 0.89;
		s.zoom = Math.max(0.25, Math.min(3.5, s.zoom * factor));
		setZoomDisplay(Math.round(s.zoom * 100));
	};

	const fitToView = () => {
		const s = simRef.current;
		s.camX = 0;
		s.camY = 0;
		s.zoom = 1;
		setZoomDisplay(100);
	};

	const adjustZoom = (factor: number) => {
		const s = simRef.current;
		s.zoom = Math.max(0.25, Math.min(3.5, s.zoom * factor));
		setZoomDisplay(Math.round(s.zoom * 100));
	};

	const reheat = () => {
		simRef.current.alpha = 1;
		setPaused(false);
	};

	return (
		<div
			ref={containerRef}
			className="relative h-[460px] w-full overflow-hidden rounded-xl border border-[var(--omsk-border-muted)] bg-[#05070c]"
			data-teia-graph-canvas=""
		>
			<canvas
				ref={canvasRef}
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerUp}
				onWheel={handleWheel}
				className="h-full w-full cursor-grab active:cursor-grabbing"
			/>

			{/* Obsidian-style floating graph stats & cluster badge */}
			<div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5 rounded-lg border border-white/10 bg-black/65 px-2.5 py-1.5 font-mono text-[11px] text-slate-300 backdrop-blur-md">
				<span className="text-sky-400">{visibleNodes.length}</span> nodes
				<span className="opacity-40">·</span>
				<span className="text-violet-400">{visibleEdges.length}</span> links
				<span className="opacity-40">·</span>
				<span className="text-emerald-400">{communityCount}</span> clusters
				<span className="opacity-40">·</span>
				<span>{zoomDisplay}%</span>
			</div>

			{/* Obsidian-style floating camera/physics controls */}
			<div className="absolute right-3 bottom-3 flex items-center gap-1 rounded-lg border border-white/10 bg-black/70 p-1 backdrop-blur-md">
				<button
					type="button"
					title="Zoom in"
					onClick={() => adjustZoom(1.2)}
					className="rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
				>
					<ZoomIn size={14} />
				</button>
				<button
					type="button"
					title="Zoom out"
					onClick={() => adjustZoom(0.82)}
					className="rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
				>
					<ZoomOut size={14} />
				</button>
				<button
					type="button"
					title="Fit to view"
					onClick={fitToView}
					className="rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
				>
					<Maximize2 size={14} />
				</button>
				<button
					type="button"
					title={paused ? "Resume force simulation" : "Pause force simulation"}
					onClick={() => setPaused(p => !p)}
					className="rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
				>
					{paused ? <Play size={14} /> : <Pause size={14} />}
				</button>
				<button
					type="button"
					title="Re-layout graph"
					onClick={reheat}
					className="rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
				>
					<RotateCcw size={14} />
				</button>
			</div>

			{/* Kind legend overlay */}
			<div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-black/65 px-2.5 py-1.5 text-[10px] text-slate-300 backdrop-blur-md">
				{Object.entries(TEIA_KIND_COLORS).map(([kindName, color]) => (
					<span key={kindName} className="inline-flex items-center gap-1">
						<span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
						{kindName}
					</span>
				))}
			</div>
		</div>
	);
}

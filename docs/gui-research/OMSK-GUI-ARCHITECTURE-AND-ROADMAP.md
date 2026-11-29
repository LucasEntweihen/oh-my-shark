# OMSK GUI — Architecture, Repository Research Matrix & Implementation Roadmap

> Grounded in the verified OhMyShark (`LucasEntweihen/oh-my-shark`) monorepo codebase.
> Principle: **The harness (`packages/coding-agent`) is the single authority; the GUI (`packages/gui`) is a typed control & visualization surface over NDJSON v2 RPC, never a second harness.**

---

## 1. Current Verified OMSK Architecture

| Layer | Location | Role |
|---|---|---|
| **Core Harness** | `packages/coding-agent/src/` | AgentSession, tools, auto-thinking, magic keywords, slash commands, model registry, fallback chains (`turn-recovery.ts`), cost gating (`cost-gate.ts`) |
| **Provider & Auth Runtime** | `packages/ai/src/` + `packages/catalog/` + `src/providers/index.ts` | `AuthStorage` (9 namespaces), `SqliteAuthCredentialStore`, `KeyCascade`, `CredentialHealth`, `ModelRegistry`, `OmskSharedProviders` |
| **Knowledge Graph (Mente em Teia)** | `packages/coding-agent/src/memories/mente-em-teia-sqlite.ts` | SQLite WAL + FTS5 graph (`teia_nodes`, `teia_edges`, `teia_fts`), Graphify JSON ingestion, Label Propagation community clustering, centrality scoring |
| **Vibe Coding Toolkit** | `packages/vibe-toolkit/` + `slash-commands/builtin-vibe.ts` | Kahn topological `planWaves`, zero-alloc 350-line gate, 14 prompts, 22 tools, `/vibecoding`, `/wave`, `/sec-review` |
| **RPC Sidecar Protocol** | `packages/coding-agent/src/modes/rpc/rpc-mode.ts`, `rpc-shark.ts`, `rpc-orchestrator.ts` | NDJSON v2 chunked framing over stdin/stdout; handles chat, tools, extensions, `shark_*` (9 cmds), `orchestrator_*` (11 cmds), and live `shark_event` / `orchestrator_event` frames |
| **Native Desktop GUI** | `packages/gui/` (`@ohms/gui`) | Electron 36 + electron-vite + React 19 + Zustand + Tailwind v4; per-tab `SidecarPool` with warm spare, `OmskModesBar`, `SharkCommandCenter`, Obsidian-like `TeiaGraphCanvas`, `OrchestratorStudio`, `ProvidersWindow`, `SettingsWindow` |

---

## 2. Reference Repository Classification Matrix

| Repository | Focus | Classification | OMSK Integration Strategy |
|---|---|---|---|
| `LucasEntweihen/oh-my-shark` | Primary OMSK harness & monorepo | **REUSE (Authoritative)** | Single source of truth for agent execution, providers, RPC, Mente em Teia, and releases |
| `can1357/oh-my-pi` | Upstream harness architecture | **ADAPT** | Reference for `AuthStorage` namespaces, `ModelRegistry`, `TurnRecovery` fallback chains, token & prompt-cache optimization |
| `nornzach/oh-my-pi-gui` | Electron desktop GUI base | **ADAPT (OMSK-branded)** | Foundation of `packages/gui/` with all upstream branding purged and OMSK Deep Sea Cockpit + Mente em Teia integrated |
| `soumatheusgomes/vibe-coding-toolkit` | Modular quality gates & wave dispatch | **REUSE / ADAPT** | Integrated as `@oh-my-pi/pi-vibe-toolkit` + `/vibecoding`, `/wave`, `/sec-review` slash commands |
| `Graphify-Labs/graphify` | Code knowledge graph & community clustering | **ADAPT** | Inspired Label Propagation clustering, centrality sizing, `importGraphifyJson`, and Obsidian-like `TeiaGraphCanvas` |
| `anomalyco/opencode` | Fast agent UX, sessions, provider ergonomics | **REFERENCE** | UX inspiration for low-latency streaming, clean session controls, and ergonomic provider switching |
| `ag-ui-protocol/ag-ui` | Typed agent ↔ UI event protocol | **REFERENCE** | Informs structured streaming event envelopes, approvals, and state deltas over OMSK RPC v2 |
| `CopilotKit/CopilotKit` + `assistant-ui/assistant-ui` | Generative UI & inline tool rendering | **REFERENCE** | Adopt declarative schema-validated component catalog only; never execute arbitrary model-generated HTML/JS |
| `xyflow/xyflow` | Structured workflow/DAG editor | **REFERENCE (Optional P3)** | Candidate if visual multi-agent workflow editing outgrows `OrchestratorWaveBoard` |
| `langfuse/langfuse` | LLM observability & trace analytics | **REFERENCE** | Inspiration for `packages/gui/src/renderer/components/stats/` trace/cost/latency views |
| `tldraw/tldraw` | Infinite freeform canvas | **AVOID (for now)** | High bundle/license overhead; HTML5 Canvas (`TeiaGraphCanvas`) covers graph visualization with zero external deps |

---

## 3. Incremental Implementation Roadmap

- **P0 — Harness Authority & Live Wire Contracts (Completed)**: Wire all `shark_*` and `orchestrator_*` commands and live event streams into `rpc-mode.ts`; fix `pre-paint.js` theme storage keys; purge remaining `omp` branding leaks; repair `OmskSharedProviders` async SQLite contracts.
- **P1 — Operator UX, Special Commands & Mente em Teia (Completed)**: Give every special command and magic keyword (`promaxthink`, `fastthinkworkerz`, `/xlr8`, `/doomania`, `ultrathink`, `workflowz`, `deepseaneuron`, `/vibecoding`, `/wave`, `/sec-review`, etc.) unique animated gradients in TUI & GUI; upgrade `SharkTeiaTab` to an Obsidian-like force-directed `TeiaGraphCanvas` with Graphify community clustering and Node Inspector.
- **P2 — Declarative Generative UI & Persistent Widgets**: Schema-validated component registry (Zod/ArkType) rendered inside `CustomMessageCard` with strict permission gating and zero arbitrary script execution.
- **P3 — Visual Wave Orchestrator & Context Intelligence**: Interactive DAG editing in `OrchestratorStudio` backed by topological `planWaves`, plus live token-budget & prompt-cache hit telemetry.
- **P4 — Observability, Replay & Cost-Aware Routing**: Trace waterfall & session replay in `StatsDashboard`; cost/health-aware fallback ranking in `turn-recovery.ts`.
- **P5 — Multimodal & Sandboxed Extensions**: Live voice/dictation polish, browser-relay approvals, and capability-scoped plugin sandboxing.

---

## 4. Top 10 Technical Decisions for OMSK GUI

1. **Harness-First RPC Authority**: Keep all LLM calls, tool execution, and credential storage inside the `omsk --mode rpc-ui` sidecar; never duplicate agent logic in Electron renderer.
2. **NDJSON v2 Chunked Framing**: Retain 1 MB frame / 64 MB reassembly limits (`rpc-bridge.ts`) and per-tab `SidecarPool` with warm spare prewarming.
3. **Zero-Dependency Force Canvas for Mente em Teia**: Use native HTML5 Canvas with automatic alpha cooldown (0% idle CPU) instead of heavy graph libraries.
4. **Declarative Generative UI Only**: Validate every model-requested UI block against a strict allowlist schema; block arbitrary HTML/JS execution.
5. **Single Source of Truth for Magic Keywords**: Drive settings, notice injection, effort routing, TUI composer glow, and GUI pill gradients from unified registries.
6. **WAL + `busy_timeout` SQLite Everywhere**: Enforce `PRAGMA journal_mode = WAL` and `PRAGMA busy_timeout = 5000` across `.omsk/teia.db` and `.omsk/agent.db`.
7. **Deterministic Topological Wave Planning**: Always order tasks with Kahn's algorithm before wave packing to guarantee dependency invariants.
8. **Strict `<=350`-Line Modularity & Zero `any`**: Enforce via `@oh-my-pi/pi-vibe-toolkit` and CI checks.
9. **Complete Multi-Platform Release Parity**: Ship all 12 CLI binaries (`ohms-*` + `omsk-*`), native GUI installers, installers (`install.ps1`/`install.sh`), presets, and verified `SHA256SUMS.txt` on every `omsk-v*` release.
10. **Clean OMSK Brand Identity**: Zero user-facing upstream branding leaks while preserving internal workspace module stability.

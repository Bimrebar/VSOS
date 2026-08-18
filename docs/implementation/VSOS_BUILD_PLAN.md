# VsOS Build Plan — First Vertical Slice

Companion to `docs/architecture/VSOS_MASTER_ARCHITECTURE.md`. Nine phases,
matching the task's development order. Each phase is small enough to review
independently; later phases depend only on earlier ones being real (not
mocked).

## Technology Choices

- **Language/runtime:** TypeScript on Node.js — ordinary application code,
  no agent framework. Chosen because domain "contracts" map directly onto
  TS interfaces, and one language covers Program State, Orchestrator, and
  agent code without an FFI boundary.
- **Package manager:** npm (no reason yet to prefer pnpm/yarn).
- **Test runner:** `vitest`.
- **Program State persistence (slice 1):** an in-memory store, snapshotted
  to a JSON file, entirely behind a `ProgramStateStore` interface. No
  Postgres/Supabase project is stood up yet — nothing in slice 1 requires
  durability beyond a single process, and standing up real infrastructure
  before a concrete multi-process/multi-client requirement exists would
  violate the Minimum Technology Principle. The interface is the actual
  deliverable; the in-memory implementation is disposable and swappable for
  a Postgres/Supabase-backed one later without touching any caller.
- **AI provider (slice 1):** Anthropic Claude via `@anthropic-ai/sdk`, behind
  a `ModelProvider` interface.

### Dependencies required

- `typescript`, `@types/node`
- `vitest`
- `@anthropic-ai/sdk`

### Dependencies deliberately rejected

n8n, LangGraph, CrewAI, any agent-runtime framework, A2A, MCP server SDK,
vector DB client, Redis/queue client, ORM (Prisma/Drizzle), Supabase client,
any UI framework — all per the Minimum Technology Principle; none is required
by slice 1's actual scope. `zod` is deferred: plain TS interfaces plus small
hand-written guard functions are tried first; only added if that proves
insufficient for boundary validation.

---

## Phase 1 — Foundation / Domain Model

**Objective:** define the domain types every later phase builds on, matching
Program State's CONTEXT/DIRECTION/EXECUTION/OUTCOME/CROSS-CUTTING grouping.

**Files:** `src/domain/types.ts`, `src/domain/ids.ts` (branded ID helpers)

**Types:** `Client`, `Requirement`, `Baseline`, `StrategyOption`,
`StrategyDecision`, `ApprovedStrategy`, `WorkflowInstance`, `Task`,
`AgentRun`, `Evidence`, `PolicyDecision`, `Action`, `ActionType`
(`READ|CREATE|MODIFY|PUBLISH|SPEND|DELETE`), `AuthorityLevel`
(`DRAFT|SHIP`), `Measurement`, `OutcomeReview`, `LearningProposal`,
`Approval`, `Escalation`, `AuditEvent`.

**Dependencies:** none beyond TypeScript itself.

**Tests:** type-level only at this phase (compiles); no runtime behavior yet.

**Acceptance criteria:** every entity referenced by later phases exists as a
typed interface with the fields listed in the architecture doc; no
implementation logic lives here.

---

## Phase 2 — Program State

**Objective:** a `ProgramStateStore` interface plus one concrete in-memory
implementation, covering create/get/update for every Phase 1 entity type
slice 1 actually touches (Requirement, StrategyOption, StrategyDecision,
ApprovedStrategy, WorkflowInstance, Task, AgentRun, Evidence, PolicyDecision,
OutcomeReview, LearningProposal, AuditEvent).

**Files:** `src/program-state/store.ts` (interface),
`src/program-state/in-memory-store.ts` (implementation)

**Dependencies:** none new.

**Tests:** round-trip create/get for each entity type; AuditEvent is written
for every mutating call.

**Acceptance criteria:** nothing outside `program-state/` ever holds
authoritative state in a local variable across calls — every other module
reads/writes through this interface.

---

## Phase 3 — Strategy

**Objective:** implement Requirement → Strategy Options → Decision →
Approved Strategy as distinct Program State writes, with the
recommendation/decision separation enforced structurally (a
`StrategyDecision` references a `StrategyOption` id and records who decided
and whether it matches VitalStack's recommended option — a customer picking
a non-recommended option is a normal, valid path, not an error).

**Files:** `src/agents/strategy-agent.ts`, `src/agents/contract.ts` (Agent
Contract interface, used by every agent from here on)

**Dependencies:** `ModelProvider` interface (stubbed until Phase 6; the
Strategy Agent's provider call is the same interface the specialist agent
uses in Phase 5/6, implemented once).

**Tests:**
- Given a `Requirement`, the Strategy Agent produces 2–3 `StrategyOption`
  records, each with approach/advantages/disadvantages/risks/trade-offs/
  investment implications/dependencies/expected consequences.
- A `StrategyDecision` can only be created referencing an existing option (or
  recording a customer modification) — never auto-created from the
  recommendation.
- An `ApprovedStrategy` can only be created from a `StrategyDecision`, never
  directly from options.

**Acceptance criteria:** it is structurally impossible to reach
`ApprovedStrategy` without a recorded `StrategyDecision`.

---

## Phase 4 — Program Control Layer + Orchestrator Contract

**Objective:** implement the contract from architecture §2.1 and the
simplest concrete Orchestrator that satisfies it — plain application code,
no workflow engine.

**Files:** `src/program-control/contract.ts`,
`src/program-control/program-control.ts`,
`src/orchestrator/orchestrator.ts`

**Dependencies:** Program State (Phase 2).

**Tests:**
- Program Control Layer calls only go through the contract interface —
  a test double Orchestrator (satisfying the same interface) can be swapped
  in and the Program Control Layer's behavior is unaffected. This is the
  test that proves "Orchestrator replaceable through the contract."
- Creating a workflow from an `ApprovedStrategy` produces a
  `WorkflowInstance` in Program State.
- Assigning a task the Orchestrator can't fulfill (missing prerequisite)
  blocks rather than silently proceeding.

**Acceptance criteria:** no code outside `orchestrator/` imports
`orchestrator.ts` directly except through the contract type; Program Control
Layer has zero references to Orchestrator-specific internals.

---

## Phase 5 — One Specialist Agent

**Objective:** implement one real, non-Strategy specialist agent against the
Agent Contract (Phase 3's `contract.ts`). Proposed: a Research/Discoverability
agent performing a genuinely useful, read-only task (no PUBLISH/SPEND/DELETE
side effects in slice 1, keeping Phase-1-slice risk low while still proving
the full contract).

**Files:** `src/agents/research-agent.ts`

**Dependencies:** Agent Contract (Phase 3), Capability/Skill (Phase 6 —
built together since an agent with no capability isn't executable).

**Tests:** covered jointly with Phase 6/7 (an agent run is only meaningful
once it can call a real capability and produce evidence).

**Acceptance criteria:** the agent's declared authority, allowed
capabilities/skills/tools are enforced by the Orchestrator/Policy layer, not
just documented.

---

## Phase 6 — Capability + Skill + Tool

**Objective:** implement exactly one real capability end-to-end: capability
interface, one skill implementing it, one tool the skill uses, one provider
the tool calls.

**Files:** `src/capabilities/contract.ts`,
`src/capabilities/discoverability-research-skill.ts`,
`src/providers/model-provider.ts`, `src/providers/anthropic-provider.ts`

**Dependencies:** `@anthropic-ai/sdk`.

**Tests:**
- The skill can be invoked with a fake `ModelProvider` (proving provider
  substitutability without a real API key/network call in CI).
- A policy check runs before the capability's action executes and produces
  ALLOW/ESCALATE/BLOCK; a READ action against a fully-authorized agent is
  ALLOW; an out-of-authority action attempt is ESCALATE, never silently
  denied or silently allowed.

**Acceptance criteria:** the agent module (Phase 5) contains no
provider-specific code — all provider access goes through the skill/tool/
provider chain.

---

## Phase 7 — Evidence + Outcome Review

**Objective:** every capability execution produces an `Evidence` record
(source, capture time, provenance, finding) persisted to Program State
before any recommendation is derived from it; a subsequent `OutcomeReview`
records what was measured against what was expected.

**Files:** extends Phase 6 outputs; no new top-level modules — evidence
writes happen inside the skill's execution path, outcome review is a
Program State write invoked after the workflow's task completes.

**Dependencies:** none new.

**Tests:**
- No `Recommendation` or `Finding` is persisted without at least one linked
  `Evidence` record.
- A measurement that can't be obtained is recorded as `UNKNOWN`, not
  omitted and not fabricated.

**Acceptance criteria:** evidence is queryable independently of the agent
run that produced it (i.e. it's a first-class Program State entity, not a
blob embedded in the AgentRun record).

---

## Phase 8 — Agent Self-Analysis + Learning Proposal

**Objective:** after the AgentRun + OutcomeReview exist, run self-analysis
producing a `LearningProposal` (objective/expected/actual/worked/failed/why/
unexpected/should-improve + scope classification), persisted to Program
State. No automatic application of the proposal.

**Files:** `src/self-analysis/self-analysis.ts`

**Dependencies:** none new.

**Tests:**
- A `LearningProposal` is produced from a completed `AgentRun` +
  `OutcomeReview` pair.
- Nothing in the codebase path from `LearningProposal` back to the agent's
  own config/prompt/authority exists — i.e. there is no method that lets an
  agent or the self-analysis step mutate `AgentContract`, `Skill`, or
  `PolicyDecision` definitions. This is asserted by the absence of such a
  method, exercised by a test that confirms the `LearningProposal` type has
  no write path into agent configuration.

**Acceptance criteria:** a Learning Proposal exists in Program State in a
`pending` governance state; nothing else changes as a side effect of
creating it.

---

## Phase 9 — Tests (End-to-End Proof)

**Objective:** one end-to-end test file exercising the full slice, plus the
architecture-proving assertions from the task's Phase 7 list.

**File:** `tests/vertical-slice.test.ts`

**Covers (mirrors the 14 required proofs):**
1. Customer requirement can be created.
2. Strategy Agent produces multiple options.
3. Customer decision is a distinct record from the recommendation.
4. Approved Strategy is only created after a decision exists.
5. Program Control Layer can invoke the Orchestrator through the contract.
6. Orchestrator can assign an agent task.
7. AgentRun is persisted.
8. Evidence is persisted.
9. Self-analysis is persisted.
10. Learning Proposal is created.
11. Agent cannot silently change its own configuration (Phase 8's assertion).
12. An unauthorized/out-of-authority action escalates rather than executing.
13. Swapping the Orchestrator implementation behind the contract doesn't
    change Program Control Layer behavior (Phase 4's double-based test).
14. Swapping the `ModelProvider` implementation doesn't change skill
    behavior (Phase 6's fake-provider test).

**Acceptance criteria:** `npm test` runs the full slice with no network
calls required (real Anthropic provider is exercised only if an API key is
present in the environment; otherwise the fake provider path is used) and
all 14 proofs pass.

---

## Out of Scope for This Build Plan

Everything listed under "Explicitly NOT Being Built" in the architecture
doc. Also out of scope until a later, separately-approved phase: a second
specialist agent, a second capability, authority tiers beyond DRAFT/SHIP,
any UI beyond what's needed to run the vertical-slice test, and any
persistence beyond the in-memory/JSON-file `ProgramStateStore`.

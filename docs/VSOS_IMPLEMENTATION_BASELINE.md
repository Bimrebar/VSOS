# VsOS Implementation Baseline (Phase 0)

Date: 2026-08-18

## 1. Current Repository State

The `Bimrebar/VSOS` repository is **empty**: no commits, no branches, no files,
no `README`, no package manifest, no CI config, no `.gitignore`. Confirmed via:

- `git log --all` → no commits
- `git ls-remote origin` → no refs
- GitHub API `get_file_contents` on `/` → `409 Git Repository is empty`

There is therefore:

- no existing package manager, language, or framework to respect
- no existing database or Supabase project configuration
- no existing authentication
- no existing environment configuration
- no existing documentation
- no existing tests
- no existing code conventions

**This is a greenfield implementation.** Phase 0's "identify what can be reused"
question has no material answer beyond: nothing yet exists to reuse, and
nothing conflicts with the target architecture.

### Missing source document

The task references an attached document, *"VitalStack VsOS — Complete
Discussion Summary,"* as the primary historical/design reference. No such
document is present in this repository or session. I did not find it, and I am
not inventing its contents.

Per the task's own framing, the numbered architecture principles supplied
directly in the task instructions are described as the **current, final
architecture**, which "refines" that summary in one specific respect (the
Program Control Layer sitting above the Orchestrator). Since the current/final
version is fully specified in the task text itself, I'm treating that as
sufficient authority to begin Phase 0/1 work. I'm flagging the missing
document per Rule 15 rather than silently proceeding as if nothing were
missing — if the summary contains decisions not captured in the numbered
principles (e.g. specific Growth System sub-definitions, specific agent
domains beyond the illustrative list), those should be supplied later and will
be layered in without contradicting what's already built.

## 2. What Exists

Nothing but this baseline document (being created now) and the standard repo
scaffolding (`.git`).

## 3. What Is Missing

Everything required by Phases 1–7:

- Domain types/contracts (Program State, Requirement, Strategy Option,
  Decision, Approved Strategy, Workflow, Task, Agent Run, Evidence, Outcome
  Review, Learning Proposal, Audit/Activity events)
- A Program State store/interface
- A Program Control Layer ↔ Orchestrator contract
- A minimal concrete Orchestrator implementation
- An Agent Contract and one real specialist agent (Strategy Agent, per the
  vertical slice diagram)
- A Capability/Skill contract and one real capability/skill
- A minimal Policy/Authority (governance) layer (ALLOW / ESCALATE / BLOCK)
- Self-analysis + Learning Proposal generation
- Tests proving the architecture (the 14 items listed in Phase 7)
- `docs/architecture/`, `docs/decisions/`, `docs/implementation/` content

## 4. What I Recommend Building First

The Phase-0-mandated **thin vertical slice**, exactly as specified in the
task:

```
Customer Requirement
  → Requirement Record
  → Strategy Agent
  → 2-3 Strategy Options (with pros/cons/risks/recommendation)
  → VitalStack Recommendation
  → Human/Customer Decision
  → Approved Strategy
  → Program Control Layer
  → Orchestrator
  → One Specialist Agent execution
  → One Capability/Skill
  → Tool/Provider (Anthropic Claude, behind a provider-neutral interface)
  → Result
  → Evidence
  → Self-Analysis
  → Outcome Review
  → Learning Proposal
```

Concretely, the first specialist agent doing *real* work (not the Strategy
Agent, which is a reasoning step in the slice above it) should be a single,
genuinely useful one — I propose a **Research/Discoverability Agent**
performing one real capability (e.g. "fetch and summarize a site's current
on-page discoverability signals") since Discoverability is the first Growth
System and gives an easy, low-risk, read-only (no side effects) capability to
prove the contracts end-to-end without needing the Execution Safety /
side-effect machinery yet. This keeps Phase 1-slice risk low: everything
through "Tool/Provider" is read/generative only, no PUBLISH/SPEND/DELETE
action types are exercised in slice 1 (those get proven later once the
pattern is established).

Strategy Agent + one specialist agent is enough to prove:

- recommendation vs. decision vs. approval vs. execution are distinct
- Program State is the persistent source of truth, not the LLM or the
  Orchestrator
- the Program Control Layer ↔ Orchestrator contract is implementation-neutral
- Agent/Capability/Skill/Tool/Provider stay distinct concepts
- self-analysis produces a governed Learning Proposal, not a silent mutation

## 5. Proposed Tech Stack for the First Slice

Since there is no existing convention, I'm proposing the smallest stack that
satisfies the architecture without premature infrastructure:

- **Language/runtime:** TypeScript on Node.js. Rationale: one language for
  domain contracts, Program State, Orchestrator, Program Control Layer, and
  agent code; strong static typing suits "contracts" as literal `interface`
  types; good test tooling (`vitest`); trivial to add a thin HTTP layer later
  if/when a UI is needed. (Open question for you — see below.)
- **Persistence for Program State:** Program State is accessed only through a
  repository interface (`ProgramStateStore`), never directly. For the first
  slice I propose starting with a simple, dependency-free implementation
  (in-memory + JSON file snapshot, or SQLite via a single embedded driver)
  *behind that interface*, so:
  - Rule 6 (Program State is the source of truth, not the Orchestrator) is
    satisfied structurally, not by convention.
  - Swapping to Postgres/Supabase later — which principle 22 implies is the
    eventual production choice for the broader VitalStack ecosystem — is an
    adapter swap, not a rewrite.
  - We avoid standing up a database/cloud project before a real requirement
    (an actual second consumer, actual multi-client isolation need) demands
    it, per the Minimum Necessary Infrastructure rule.
- **AI provider for the first agent:** Anthropic Claude via the Anthropic
  SDK, called through a provider-neutral `ModelProvider` interface (no
  routing logic — a single hardcoded provider selected at construction time).
- **Testing:** `vitest` (or `node:test` if you'd rather avoid the extra
  devDependency).

## 6. Exact Files/Dirs I Intend to Create (Phase 1 start)

```
package.json, tsconfig.json, .gitignore
src/
  domain/
    types.ts            # Requirement, StrategyOption, Decision, ApprovedStrategy,
                         # Workflow, Task, AgentRun, Evidence, OutcomeReview,
                         # LearningProposal, AuditEvent, ActionType, etc.
  program-state/
    store.ts            # ProgramStateStore interface
    in-memory-store.ts  # first concrete implementation
  program-control/
    contract.ts         # ProgramControlLayer <-> Orchestrator contract (interfaces)
    program-control.ts  # concrete Program Control Layer implementation
  orchestrator/
    orchestrator.ts     # simplest concrete Orchestrator satisfying the contract
  agents/
    contract.ts         # Agent contract (identity, purpose, capabilities, authority, ...)
    strategy-agent.ts    # Strategy Agent (produces 2-3 options + recommendation)
    research-agent.ts    # First real specialist agent (Discoverability capability)
  capabilities/
    contract.ts          # Capability/Skill/Tool/Provider distinctions
    discoverability-research-skill.ts
  providers/
    model-provider.ts    # provider-neutral interface
    anthropic-provider.ts
  governance/
    policy.ts            # ALLOW/ESCALATE/BLOCK, action types
  self-analysis/
    self-analysis.ts     # produces LearningProposal from an AgentRun
tests/
  vertical-slice.test.ts # proves the Phase 7 assertions end-to-end
docs/
  architecture/vsos-architecture.md   # transcription of the agreed architecture (this task's spec)
  decisions/0001-program-state-persistence.md
  implementation/phase-1-notes.md
```

I will not create all 20 example specialist-agent domains, a registry full of
empty entries, a dashboard, a model router, or any orchestration framework.

## 7. Dependencies I Believe Are Necessary

- `typescript`, `@types/node` — language
- `vitest` — test runner proving the architecture (Phase 7)
- `@anthropic-ai/sdk` — the one provider used by the one real agent in slice 1
- `zod` (tentative — for runtime validation of Program State records at
  system boundaries, since "UNKNOWN is valid" and "do not let an LLM invent
  deterministic facts" both imply real boundary validation). I will only add
  this if plain TypeScript types + small hand-written guards turn out to be
  insufficient; flagging it now rather than silently adding it.

## 8. Dependencies I Will Deliberately NOT Add

Per Minimum Necessary Infrastructure and explicit task instructions:

- n8n, LangGraph, CrewAI, OpenAI Agents SDK, any agent-runtime framework
- A2A
- MCP server implementation (VsOS will not expose one yet)
- Vector database
- Event bus / message queue
- Model router / multi-provider routing logic
- Supabase client (until a concrete requirement — e.g. multi-session
  persistence beyond this process — demands it; see open question below)
- Any dashboard/UI framework (React, Next.js, etc.) — no UI is required for
  slice 1
- ORM (Prisma/Drizzle/etc.) — unnecessary while Program State is
  in-memory/file-backed behind an interface

## 9. Open Questions (need your decision before I write code)

See the AskUserQuestion prompt accompanying this document.

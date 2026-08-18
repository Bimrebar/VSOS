# VsOS Master Architecture

Status: implementation-ready reference for Phase 1 onward.
Source: the numbered architecture instructions supplied directly in the task
(these two task messages are the current, final, authoritative spec). The
referenced *"VitalStack VsOS — Complete Discussion Summary"* document was
never actually attached to this repository or session — this document does
not depend on it. If it surfaces later with detail not captured here (e.g.
additional Growth System sub-definitions, additional agent domains), it will
be layered in without contradicting anything below.

VsOS is a **governed, customer-led Healthcare Growth Operating System**. It is
not a generic agent platform, a chatbot, an AI-agency framework, or a wrapper
around an existing agent framework.

## 1. Architecture Layers

```
CUSTOMER / HUMAN AUTHORITY
        ↓
VsOS PROGRAM CONTROL LAYER
        ↓
ORCHESTRATOR
        ↓
SPECIALIST AGENTS
        ↓
CAPABILITIES / SKILLS
        ↓
TOOLS / PROVIDERS
        ↓
EXECUTION
        ↓
MEASUREMENT
        ↓
OUTCOME REVIEW
        ↓
AGENT SELF-ANALYSIS
        ↓
LEARNING PROPOSAL
        ↓
HUMAN GOVERNANCE
        ↓
NEXT CYCLE
```

**PROGRAM STATE** surrounds and persists the entire lifecycle. It is read and
written through defined interfaces by every layer above — never owned by any
single layer.

### Responsibilities

| Layer | Responsible for | Explicitly NOT responsible for |
|---|---|---|
| Customer / Human Authority | Objectives, constraints, budget, priorities, risk tolerance, scope; approving/rejecting/modifying strategy and consequential actions | Producing options itself |
| Program Control Layer | Wide program view (requirements, approved strategy, plans, workflows, agent activity, evidence, decisions, blockers, outcomes, risks, dependencies, learning proposals, cost/capacity); detecting when attention/escalation/replanning is needed | Replacing customer authority; depending on a specific orchestration framework |
| Orchestrator | Workflow/task creation, sequencing, dependency tracking, execution state, coordinating agents, collecting results, safe retries, blocking, escalating, reporting upward | Being the source of truth; making customer decisions |
| Specialist Agents | Domain reasoning/execution within their contract | Deciding their own authority; silently self-modifying |
| Capabilities/Skills | What VsOS can provide / how a job is done | — |
| Tools/Providers | Mechanism to reach external data/services/models | — |
| Execution → Measurement → Outcome Review → Self-Analysis → Learning Proposal → Human Governance | The continuous improvement loop (see §6) | Auto-applying learning without governance |

## 2. Contracts

### 2.1 Program Control Layer ↔ Orchestrator Contract

Implementation-neutral. The Program Control Layer never calls a specific
orchestration framework's API directly; it calls this contract, and a
concrete Orchestrator implements it. Minimum surface for slice 1:

- `getProgramState(programId)`
- `createWorkflow(programId, definition)`
- `assignTask(workflowId, task)`
- `recordResult(taskId, result)`
- `requestSpecialistExecution(agentId, input)`
- `reportOutcome(workflowId, outcome)`
- `escalate(context, reason)`
- `pauseWorkflow(workflowId)` / `resumeWorkflow(workflowId)`

Only the methods slice 1 actually calls are implemented in Phase 4; the rest
are declared in the interface as the documented eventual surface so the
contract doesn't need reshaping later.

### 2.2 Agent Contract

Every specialist agent declares:

- identity (id, name, domain)
- purpose
- capabilities (which Capability IDs it can invoke)
- allowed skills
- allowed tools
- authority (what action types it may request without escalation — see §5)
- inputs / outputs (typed)
- evidence requirements
- QA / self-analysis behavior

### 2.3 Agent / Capability / Skill / Tool / Provider

- **Agent** — who performs the work (a role with authority and a contract).
- **Capability** — what VsOS can provide (a named business-level ability,
  e.g. "discoverability research"). May be used by more than one agent; may
  support more than one Growth System.
- **Skill** — how a specific capability is carried out (an implementation:
  prompt strategy, deterministic logic, or a mix).
- **Tool** — the mechanism used to reach external data or perform an
  operation (an HTTP client, a file reader, an API wrapper).
- **Provider** — who supplies the underlying model/service/API (Anthropic,
  OpenAI, Google, a local model, a third-party API vendor).

These are kept as separate, small interfaces — not five layers of indirection
for their own sake. A capability with only one skill and one tool still gets
the three types, because the boundary is what makes the agent replaceable,
the skill swappable, and the provider substitutable independently.

## 3. Program State

Program State is the canonical source of truth, accessed only through a
`ProgramStateStore` interface (never mutated directly by the Orchestrator or
an agent). Domain grouping:

**CONTEXT** — Client, Requirement, Baseline, AccessContext
**DIRECTION** — StrategyOption, StrategyDecision, ApprovedStrategy, Plan, Initiative
**EXECUTION** — WorkflowInstance, Task, AgentRun, Finding, Recommendation, Evidence, PolicyDecision, Action, ProviderCall
**OUTCOME** — Measurement, OutcomeReview, LearningProposal
**CROSS-CUTTING** — Approval, Escalation, AuditEvent, ActivityEvent, VersionInfo, Telemetry

The database schema is a reflection of this domain model, not of any specific
agent framework's internal representation.

## 4. Growth Case File

The Growth Case File is a human-readable **projection** of Program State
(e.g. a rendered view of a Client's requirements, approved strategy, active
workflows, evidence, and outcomes). It is not a second store — it has no
state of its own that Program State doesn't already hold.

## 5. Authority Model

Current authority model (two states, deliberately minimal):

- **DRAFT** — output produced, not yet shipped/executed as a side effect.
- **SHIP** — requires the appropriate authority/approval to take effect.

Action types, used to decide whether an action needs escalation:

```
READ | CREATE | MODIFY | PUBLISH | SPEND | DELETE
```

Policy decision outcomes (deterministic, not another LLM judgment call):

```
ALLOW | ESCALATE | BLOCK
```

**Escalation is the default** when an action exceeds an agent's declared
authority. Human/customer decisions remain distinct from Policy Decisions,
which remain distinct from Agent Recommendations. Do not add authority tiers
beyond DRAFT/SHIP until a real requirement demonstrates the need.

## 6. Lifecycle (Continuous Improvement Loop)

```
EXECUTE → MEASURE → REVIEW → SELF-ANALYSE → LEARNING PROPOSAL
        → GOVERNANCE → IMPROVEMENT → NEXT CYCLE
```

Every meaningful agent run is instrumented (inputs, outputs, evidence,
timing, provider calls) from day one, even before a full evaluation platform
exists, so real evidence accumulates.

## 7. Self-Analysis & Learning Proposals

After meaningful work, the agent (or a dedicated self-analysis step) answers:
objective, expected, actual, what worked, what failed, why, what was
unexpected, what should improve — and classifies the learning's scope:

```
case-specific | workflow-specific | skill-specific | agent-specific | system-wide
```

Output: a `LearningProposal` record. Agents **must not** silently modify
their own prompt, skills, authority, policies, workflows, or the system
architecture. A Learning Proposal is input to Human Governance, not a
self-executing change.

## 8. Evidence

Evidence is first-class and recorded with: source, capture time, provenance,
finding, related recommendation/decision/outcome. `UNKNOWN` is a valid,
explicit value — never fabricated. Anything mechanically calculable or
verifiable is computed by deterministic code, not asserted by an LLM.

## 9. Provider Abstraction

A single `ModelProvider` interface is called by agents/skills; a concrete
`AnthropicProvider` implements it for slice 1. No routing logic, no
multi-provider selection heuristics — provider abstraction exists at the
interface boundary only, so a second provider can be added later as another
implementation of the same interface, not a rewrite.

## 10. Orchestrator Abstraction

The Orchestrator is one concrete implementation of the Program Control ↔
Orchestrator contract (§2.1), built from ordinary application code — no
workflow engine, no external orchestration SaaS. It can be replaced by
swapping the implementation behind the same contract.

## 11. Explicitly NOT Being Built (slice 1 and until a real requirement demands it)

- n8n, LangGraph, CrewAI, OpenAI Agents SDK, Claude Code, or any other
  orchestration framework
- A2A interoperability
- VsOS-native MCP servers (external MCPs may be *used*, not built)
- Model routing / multi-model optimization engine
- Vector database, event bus, Redis, additional queues
- Additional databases beyond what Program State needs
- A dashboard or full UI — only what's needed to exercise slice 1
- More than one real specialist agent
- More than one real capability/skill
- Authority tiers beyond DRAFT/SHIP
- The full RETRY/BLOCK/ESCALATE/REPLAN/ROLLBACK/ABANDON failure framework —
  only what slice 1's single workflow actually needs (see build plan)

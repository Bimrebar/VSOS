import { describe, expect, it } from "vitest";
import { newId } from "../../src/domain/ids.js";
import type {
  Action,
  AgentRun,
  Approval,
  ApprovedStrategy,
  AuditEvent,
  Baseline,
  Client,
  Escalation,
  Evidence,
  LearningProposal,
  Measurement,
  OutcomeReview,
  PolicyDecision,
  Requirement,
  StrategyDecision,
  StrategyOption,
  Task,
  WorkflowInstance,
} from "../../src/domain/types.js";

/**
 * Builds one valid instance of every Phase 1 entity, chained the way slice 1
 * will actually chain them. If this compiles, every entity in the domain
 * model has the fields the architecture doc and build plan require, and the
 * foreign-key relationships between entities are type-consistent end to end.
 */
function buildFixture() {
  const now = new Date().toISOString();

  const client: Client = {
    id: newId("Client"),
    name: "Example Dental Group",
    createdAt: now,
  };

  const requirement: Requirement = {
    id: newId("Requirement"),
    clientId: client.id,
    objectives: ["Increase new-patient bookings"],
    constraints: ["No paid media spend this quarter"],
    budget: "UNKNOWN",
    priorities: ["discoverability"],
    riskTolerance: "low",
    scope: "Single-location practice, organic channels only",
    createdAt: now,
  };

  const baseline: Baseline = {
    id: newId("Baseline"),
    clientId: client.id,
    requirementId: requirement.id,
    description: "Pre-engagement discoverability baseline",
    metrics: { organicSessionsLast30Days: "UNKNOWN" },
    capturedAt: now,
  };

  const recommendedOption: StrategyOption = {
    id: newId("StrategyOption"),
    requirementId: requirement.id,
    label: "Local SEO foundation first",
    approach: "Fix technical/local SEO before content investment",
    advantages: ["Lower cost", "Faster time-to-signal"],
    disadvantages: ["Slower top-of-funnel growth"],
    risks: ["Local pack volatility"],
    tradeOffs: ["Speed vs. breadth"],
    investmentImplications: "Low",
    dependencies: ["GBP access"],
    expectedConsequences: ["Improved local pack visibility within 60-90 days"],
    isVitalStackRecommendation: true,
    createdAt: now,
  };

  const alternativeOption: StrategyOption = {
    ...recommendedOption,
    id: newId("StrategyOption"),
    label: "Content-led growth",
    isVitalStackRecommendation: false,
  };

  const decision: StrategyDecision = {
    id: newId("StrategyDecision"),
    requirementId: requirement.id,
    recommendedOptionId: recommendedOption.id,
    selectedOptionId: alternativeOption.id,
    outcome: "approved_modified",
    decidedBy: "customer:jane@example.com",
    rationale: "Customer prioritizes content marketing for brand reasons",
    modifications: "Run content and local SEO in parallel",
    decidedAt: now,
  };

  const approvedStrategy: ApprovedStrategy = {
    id: newId("ApprovedStrategy"),
    requirementId: requirement.id,
    strategyDecisionId: decision.id,
    summary: "Parallel content + local SEO track, approved by customer",
    approvedAt: now,
  };

  const workflow: WorkflowInstance = {
    id: newId("WorkflowInstance"),
    approvedStrategyId: approvedStrategy.id,
    status: "running",
    createdAt: now,
    updatedAt: now,
  };

  const agentId = newId("Agent");
  const capabilityId = newId("Capability");
  const skillId = newId("Skill");

  const task: Task = {
    id: newId("Task"),
    workflowInstanceId: workflow.id,
    agentId,
    capabilityId,
    description: "Research current discoverability signals",
    status: "in_progress",
    dependsOn: [],
    createdAt: now,
    updatedAt: now,
  };

  const agentRun: AgentRun = {
    id: newId("AgentRun"),
    taskId: task.id,
    agentId,
    capabilityId,
    skillId,
    providerId: "anthropic:claude",
    input: { url: "https://example-dental.com" },
    output: null,
    status: "running",
    startedAt: now,
    completedAt: null,
  };

  const evidence: Evidence = {
    id: newId("Evidence"),
    agentRunId: agentRun.id,
    source: "https://example-dental.com",
    capturedAt: now,
    provenance: "research-agent:discoverability-research-skill",
    finding: "No structured local business schema present on homepage",
  };

  const action: Action = {
    id: newId("Action"),
    taskId: task.id,
    agentId,
    actionType: "READ",
    authorityLevel: "DRAFT",
    description: "Fetch homepage HTML for analysis",
    requestedAt: now,
  };

  const policyDecision: PolicyDecision = {
    id: newId("PolicyDecision"),
    actionId: action.id,
    outcome: "ALLOW",
    reason: "READ action within agent's declared authority",
    decidedAt: now,
  };

  const measurement: Measurement = {
    id: newId("Measurement"),
    workflowInstanceId: workflow.id,
    name: "structuredDataFindings",
    value: "UNKNOWN",
    unit: "UNKNOWN",
    measuredAt: now,
  };

  const outcomeReview: OutcomeReview = {
    id: newId("OutcomeReview"),
    workflowInstanceId: workflow.id,
    agentRunId: agentRun.id,
    measurementIds: [measurement.id],
    expected: "Identify at least one actionable discoverability finding",
    actual: "Identified missing structured data as a finding",
    reviewedAt: now,
  };

  const learningProposal: LearningProposal = {
    id: newId("LearningProposal"),
    outcomeReviewId: outcomeReview.id,
    agentRunId: agentRun.id,
    objective: "Surface a real, actionable discoverability finding",
    expected: "At least one concrete finding grounded in fetched evidence",
    actual: "One finding produced, grounded in fetched HTML",
    whatWorked: ["Direct HTML fetch was sufficient, no extra tooling needed"],
    whatFailed: [],
    why: "The site's markup was small enough to inspect directly",
    suggestedImprovement: "None needed at this scale",
    scope: "case_specific",
    governanceStatus: "pending",
    createdAt: now,
  };

  const approval: Approval = {
    id: newId("Approval"),
    subjectType: "StrategyDecision",
    subjectId: decision.id,
    approvedBy: "customer:jane@example.com",
    approvedAt: now,
  };

  const escalation: Escalation = {
    id: newId("Escalation"),
    subjectType: "Action",
    subjectId: action.id,
    reason: "example only - not actually escalated in this fixture",
    raisedAt: now,
    resolvedAt: now,
  };

  const auditEvent: AuditEvent = {
    id: newId("AuditEvent"),
    entityType: "StrategyDecision",
    entityId: decision.id,
    eventType: "created",
    actor: "customer:jane@example.com",
    occurredAt: now,
  };

  return {
    client,
    requirement,
    baseline,
    recommendedOption,
    alternativeOption,
    decision,
    approvedStrategy,
    workflow,
    task,
    agentRun,
    evidence,
    action,
    policyDecision,
    measurement,
    outcomeReview,
    learningProposal,
    approval,
    escalation,
    auditEvent,
  };
}

describe("domain model — CONTEXT", () => {
  const f = buildFixture();

  it("links Requirement and Baseline to their Client", () => {
    expect(f.requirement.clientId).toBe(f.client.id);
    expect(f.baseline.clientId).toBe(f.client.id);
    expect(f.baseline.requirementId).toBe(f.requirement.id);
  });

  it("allows UNKNOWN for unknowable facts without omitting the field", () => {
    expect(f.requirement.budget).toBe("UNKNOWN");
    expect(f.baseline.metrics.organicSessionsLast30Days).toBe("UNKNOWN");
  });
});

describe("domain model — DIRECTION", () => {
  const f = buildFixture();

  it("keeps recommendation and decision as separate records", () => {
    expect(f.recommendedOption.isVitalStackRecommendation).toBe(true);
    expect(f.decision.recommendedOptionId).toBe(f.recommendedOption.id);
    // The customer chose differently from the recommendation — a legitimate,
    // recorded business decision, not an error.
    expect(f.decision.selectedOptionId).toBe(f.alternativeOption.id);
    expect(f.decision.selectedOptionId).not.toBe(f.decision.recommendedOptionId);
    expect(f.decision.outcome).toBe("approved_modified");
  });

  it("derives ApprovedStrategy from a StrategyDecision, not directly from an option", () => {
    expect(f.approvedStrategy.strategyDecisionId).toBe(f.decision.id);
    expect(f.approvedStrategy.requirementId).toBe(f.requirement.id);
  });
});

describe("domain model — EXECUTION", () => {
  const f = buildFixture();

  it("chains WorkflowInstance to ApprovedStrategy, Task to WorkflowInstance", () => {
    expect(f.workflow.approvedStrategyId).toBe(f.approvedStrategy.id);
    expect(f.task.workflowInstanceId).toBe(f.workflow.id);
  });

  it("chains AgentRun to Task and records provider/capability/skill for reproducibility", () => {
    expect(f.agentRun.taskId).toBe(f.task.id);
    expect(f.agentRun.agentId).toBe(f.task.agentId);
    expect(f.agentRun.capabilityId).toBe(f.task.capabilityId);
    expect(f.agentRun.providerId).toBeTruthy();
    expect(f.agentRun.skillId).toBeTruthy();
  });

  it("links Evidence to the AgentRun that produced it", () => {
    expect(f.evidence.agentRunId).toBe(f.agentRun.id);
    expect(f.evidence.finding).toBeTruthy();
  });

  it("distinguishes ActionType, AuthorityLevel and PolicyOutcome as separate concerns", () => {
    expect(f.action.actionType).toBe("READ");
    expect(f.action.authorityLevel).toBe("DRAFT");
    expect(f.policyDecision.actionId).toBe(f.action.id);
    expect(f.policyDecision.outcome).toBe("ALLOW");
  });
});

describe("domain model — OUTCOME", () => {
  const f = buildFixture();

  it("allows UNKNOWN for a measurement that could not be captured", () => {
    expect(f.measurement.value).toBe("UNKNOWN");
    expect(f.measurement.workflowInstanceId).toBe(f.workflow.id);
  });

  it("links OutcomeReview to its WorkflowInstance, AgentRun and Measurements", () => {
    expect(f.outcomeReview.workflowInstanceId).toBe(f.workflow.id);
    expect(f.outcomeReview.agentRunId).toBe(f.agentRun.id);
    expect(f.outcomeReview.measurementIds).toContain(f.measurement.id);
  });

  it("classifies LearningProposal scope and starts governance as pending", () => {
    expect(f.learningProposal.outcomeReviewId).toBe(f.outcomeReview.id);
    expect(f.learningProposal.scope).toBe("case_specific");
    expect(f.learningProposal.governanceStatus).toBe("pending");
  });
});

describe("domain model — CROSS-CUTTING", () => {
  const f = buildFixture();

  it("records an Approval against a specific subject", () => {
    expect(f.approval.subjectType).toBe("StrategyDecision");
    expect(f.approval.subjectId).toBe(f.decision.id);
  });

  it("records an Escalation against a specific subject with a resolvable lifecycle", () => {
    expect(f.escalation.subjectType).toBe("Action");
    expect(f.escalation.subjectId).toBe(f.action.id);
  });

  it("records an AuditEvent for a mutating write", () => {
    expect(f.auditEvent.entityType).toBe("StrategyDecision");
    expect(f.auditEvent.entityId).toBe(f.decision.id);
  });
});

import type {
  ActionId,
  AgentId,
  AgentRunId,
  ApprovalId,
  ApprovedStrategyId,
  AuditEventId,
  BaselineId,
  CapabilityId,
  ClientId,
  EscalationId,
  EvidenceId,
  LearningProposalId,
  MeasurementId,
  OutcomeReviewId,
  PolicyDecisionId,
  RequirementId,
  SkillId,
  StrategyDecisionId,
  StrategyOptionId,
  TaskId,
  WorkflowInstanceId,
} from "./ids.js";

/**
 * Use for facts that should in principle be knowable/measurable but
 * currently aren't (budget, risk tolerance, a metric that couldn't be
 * captured). Do not use for values that simply don't exist yet or aren't
 * applicable (use `| null` for those) or for optional free text (use `?`).
 */
export type UnknownOr<T> = T | "UNKNOWN";

// ===================================================================
// CONTEXT
// ===================================================================

export interface Client {
  id: ClientId;
  name: string;
  createdAt: string;
}

export interface Requirement {
  id: RequirementId;
  clientId: ClientId;
  objectives: string[];
  constraints: string[];
  budget: UnknownOr<string>;
  priorities: string[];
  riskTolerance: UnknownOr<string>;
  scope: string;
  notes?: string;
  createdAt: string;
}

export interface Baseline {
  id: BaselineId;
  clientId: ClientId;
  requirementId: RequirementId;
  description: string;
  metrics: Record<string, UnknownOr<number>>;
  capturedAt: string;
}

// ===================================================================
// DIRECTION
// ===================================================================

export interface StrategyOption {
  id: StrategyOptionId;
  requirementId: RequirementId;
  label: string;
  approach: string;
  advantages: string[];
  disadvantages: string[];
  risks: string[];
  tradeOffs: string[];
  investmentImplications: string;
  dependencies: string[];
  expectedConsequences: string[];
  isVitalStackRecommendation: boolean;
  createdAt: string;
}

export type StrategyDecisionOutcome =
  | "approved_as_recommended"
  | "approved_modified"
  | "rejected";

export interface StrategyDecision {
  id: StrategyDecisionId;
  requirementId: RequirementId;
  recommendedOptionId: StrategyOptionId;
  selectedOptionId: StrategyOptionId | null;
  outcome: StrategyDecisionOutcome;
  decidedBy: string;
  rationale: string;
  modifications?: string;
  decidedAt: string;
}

export interface ApprovedStrategy {
  id: ApprovedStrategyId;
  requirementId: RequirementId;
  strategyDecisionId: StrategyDecisionId;
  summary: string;
  approvedAt: string;
}

// ===================================================================
// EXECUTION
// ===================================================================

export type WorkflowStatus =
  | "pending"
  | "running"
  | "blocked"
  | "escalated"
  | "completed"
  | "abandoned";

export interface WorkflowInstance {
  id: WorkflowInstanceId;
  approvedStrategyId: ApprovedStrategyId;
  status: WorkflowStatus;
  createdAt: string;
  updatedAt: string;
}

export type TaskStatus =
  | "pending"
  | "assigned"
  | "in_progress"
  | "blocked"
  | "completed"
  | "failed"
  | "escalated";

export interface Task {
  id: TaskId;
  workflowInstanceId: WorkflowInstanceId;
  agentId: AgentId;
  capabilityId: CapabilityId;
  description: string;
  status: TaskStatus;
  dependsOn: TaskId[];
  createdAt: string;
  updatedAt: string;
}

export type AgentRunStatus = "running" | "succeeded" | "failed";

export interface AgentRun {
  id: AgentRunId;
  taskId: TaskId;
  agentId: AgentId;
  capabilityId: CapabilityId;
  skillId: SkillId;
  providerId: string;
  input: unknown;
  output: unknown;
  status: AgentRunStatus;
  startedAt: string;
  completedAt: string | null;
}

export interface Evidence {
  id: EvidenceId;
  agentRunId: AgentRunId;
  source: string;
  capturedAt: string;
  provenance: string;
  finding: string;
  relatedRecommendation?: string;
}

export type ActionType = "READ" | "CREATE" | "MODIFY" | "PUBLISH" | "SPEND" | "DELETE";

export type AuthorityLevel = "DRAFT" | "SHIP";

export type PolicyOutcome = "ALLOW" | "ESCALATE" | "BLOCK";

export interface Action {
  id: ActionId;
  taskId: TaskId;
  agentId: AgentId;
  actionType: ActionType;
  authorityLevel: AuthorityLevel;
  description: string;
  requestedAt: string;
}

export interface PolicyDecision {
  id: PolicyDecisionId;
  actionId: ActionId;
  outcome: PolicyOutcome;
  reason: string;
  decidedAt: string;
}

// ===================================================================
// OUTCOME
// ===================================================================

export interface Measurement {
  id: MeasurementId;
  workflowInstanceId: WorkflowInstanceId;
  name: string;
  value: UnknownOr<number>;
  unit: UnknownOr<string>;
  measuredAt: string;
}

export interface OutcomeReview {
  id: OutcomeReviewId;
  workflowInstanceId: WorkflowInstanceId;
  agentRunId: AgentRunId;
  measurementIds: MeasurementId[];
  expected: string;
  actual: string;
  reviewedAt: string;
}

export type LearningScope =
  | "case_specific"
  | "workflow_specific"
  | "skill_specific"
  | "agent_specific"
  | "system_wide";

export type GovernanceStatus = "pending" | "approved" | "rejected";

export interface LearningProposal {
  id: LearningProposalId;
  outcomeReviewId: OutcomeReviewId;
  agentRunId: AgentRunId;
  objective: string;
  expected: string;
  actual: string;
  whatWorked: string[];
  whatFailed: string[];
  why: string;
  unexpected?: string;
  suggestedImprovement: string;
  scope: LearningScope;
  governanceStatus: GovernanceStatus;
  createdAt: string;
}

// ===================================================================
// CROSS-CUTTING
// ===================================================================

export type ApprovalSubjectType = "StrategyDecision" | "Action" | "LearningProposal";

export interface Approval {
  id: ApprovalId;
  subjectType: ApprovalSubjectType;
  subjectId: string;
  approvedBy: string;
  approvedAt: string;
  notes?: string;
}

export type EscalationSubjectType = "Action" | "Task" | "WorkflowInstance";

export interface Escalation {
  id: EscalationId;
  subjectType: EscalationSubjectType;
  subjectId: string;
  reason: string;
  raisedAt: string;
  resolvedAt: string | null;
}

export interface AuditEvent {
  id: AuditEventId;
  entityType: string;
  entityId: string;
  eventType: string;
  actor: string;
  occurredAt: string;
  details?: string;
}

import { randomUUID } from "node:crypto";

declare const idBrand: unique symbol;

export type Id<Kind extends string> = string & { readonly [idBrand]: Kind };

export function newId<Kind extends string>(kind: Kind): Id<Kind> {
  void kind;
  return randomUUID() as Id<Kind>;
}

export function asId<Kind extends string>(value: string, kind: Kind): Id<Kind> {
  void kind;
  return value as Id<Kind>;
}

export type ClientId = Id<"Client">;
export type RequirementId = Id<"Requirement">;
export type BaselineId = Id<"Baseline">;
export type StrategyOptionId = Id<"StrategyOption">;
export type StrategyDecisionId = Id<"StrategyDecision">;
export type ApprovedStrategyId = Id<"ApprovedStrategy">;
export type WorkflowInstanceId = Id<"WorkflowInstance">;
export type TaskId = Id<"Task">;
export type AgentRunId = Id<"AgentRun">;
export type EvidenceId = Id<"Evidence">;
export type PolicyDecisionId = Id<"PolicyDecision">;
export type ActionId = Id<"Action">;
export type MeasurementId = Id<"Measurement">;
export type OutcomeReviewId = Id<"OutcomeReview">;
export type LearningProposalId = Id<"LearningProposal">;
export type ApprovalId = Id<"Approval">;
export type EscalationId = Id<"Escalation">;
export type AuditEventId = Id<"AuditEvent">;

// Referenced as foreign keys by Task/AgentRun (Agent/Capability/Skill contracts
// themselves are built in Phase 3/5/6 — these are just typed references).
export type AgentId = Id<"Agent">;
export type CapabilityId = Id<"Capability">;
export type SkillId = Id<"Skill">;

export type UserRole = "staff" | "manager_admin" | "system_admin";

export type HumanDecision =
  | "MENUNGGU_PENINJAUAN"
  | "PERLU_PENDAMPINGAN"
  | "PERLU_EVALUASI_LANJUT"
  | "TIDAK_PERLU_PENDAMPINGAN";

export type WorkflowStatus =
  | "MENUNGGU_PENINJAUAN"
  | "DALAM_PENDAMPINGAN"
  | "ESKALASI"
  | "SELESAI";

export type FollowupActionType =
  | "KONSELING_AKADEMIK"
  | "RUJUKAN_BEASISWA"
  | "HUBUNGI_WALI"
  | "CATATAN_EVALUASI";

export interface ApiErrorDetail {
  field?: string;
  code?: string;
  message?: string;
  loc?: Array<string | number>;
  msg?: string;
}

export interface Branding {
  app_name: string;
  institution_name: string;
  login_tagline: string;
  primary_color: string;
  logo_data_uri: string | null;
  updated_at: string;
}

export interface User {
  id: number;
  username: string;
  full_name: string;
  role: UserRole;
  unit_id: number | null;
  unit_code: string | null;
  unit_name: string | null;
  is_active: boolean;
  must_change_password: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  must_change_password: boolean;
  user: User;
}

export interface FeatureOption {
  value: number;
  label: string;
}

export interface FeatureSchemaItem {
  column_name: string;
  label_id: string;
  dtype: "int" | "float" | "category";
  min: number;
  max: number;
  default_value: number;
  options: FeatureOption[] | null;
  constraint_note: string | null;
}

export interface SchemaResponse {
  features: FeatureSchemaItem[];
  cross_column_constraints: string[];
  is_fallback_mode: boolean;
  requires_manual_verification: boolean;
}

export interface TopFactor {
  feature: string;
  label_id: string;
  feature_value: number;
  shap_value: number;
  direction: "meningkatkan_risiko" | "menurunkan_risiko" | "netral";
}

export interface Assessment {
  id: number;
  case_code: string;
  unit_id: number;
  unit_code: string | null;
  unit_name: string | null;
  period_id: number;
  period_code: string | null;
  period_name: string | null;
  created_by_user_id: number;
  created_by_name: string | null;
  assigned_to_user_id: number;
  assigned_to_name: string | null;
  updated_by_user_id: number | null;
  features: Record<string, number>;
  baseline_risk_probability: number;
  risk_probability: number;
  prediction: number;
  risk_label: string;
  decision_threshold: number;
  active_model_name: string;
  gate_status: string;
  is_fallback_mode: boolean;
  requires_manual_verification: boolean;
  automatic_recommendation: string | null;
  artifact_hash: string;
  base_value: number;
  shap_values: Record<string, number>;
  top_factors: TopFactor[];
  human_decision: HumanDecision;
  decision_note: string | null;
  workflow_status: WorkflowStatus;
  revision_count: number;
  is_archived: boolean;
  archived_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaginatedAssessments {
  items: Assessment[];
  total: number;
  limit: number;
  offset: number;
}

export interface SimulateResponse {
  features: Record<string, number>;
  risk_probability: number;
  baseline_risk_probability: number;
  prediction: number;
  risk_label: string;
  decision_threshold: number;
  is_fallback_mode: boolean;
  requires_manual_verification: boolean;
  automatic_recommendation: string | null;
  base_value: number;
  shap_values: Record<string, number>;
  top_factors: TopFactor[];
}

export interface AssessmentSnapshot {
  features: Record<string, number>;
  prediction: number;
  risk_label: string;
  risk_probability: number;
  baseline_risk_probability: number;
  human_decision: string;
  decision_note: string | null;
  workflow_status: string;
  assigned_to_user_id: number;
  unit_id: number;
  period_id: number;
  is_archived: boolean;
  archived_reason: string | null;
  revision_count: number;
}

export interface AssessmentRevision {
  id: number;
  assessment_id: number;
  revision_number: number;
  edited_by_user_id: number;
  edited_by_name: string | null;
  edit_type: "INPUT_CORRECTION" | "DECISION_OVERRIDE" | "REASSIGNMENT" | "ARCHIVE_TOGGLE";
  reason: string;
  before_snapshot: AssessmentSnapshot;
  after_snapshot: AssessmentSnapshot;
  created_at: string;
}

export interface CaseFollowup {
  id: number;
  assessment_id: number;
  author_user_id: number;
  author_name: string | null;
  action_type: FollowupActionType;
  note: string;
  next_review_date: string | null;
  created_at: string;
}

export interface CorrectionRequest {
  id: number;
  assessment_id: number;
  case_code: string | null;
  requested_by_user_id: number;
  requested_by_name: string | null;
  requested_changes: Record<string, number>;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewed_by_user_id: number | null;
  reviewed_by_name: string | null;
  review_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

export interface UpcomingFollowupItem {
  id: number;
  case_code: string | null;
  action_type: FollowupActionType;
  note: string;
  next_review_date: string | null;
}

export interface StaffWorkloadItem {
  user_id: number;
  username: string;
  full_name: string;
  unit_name: string | null;
  active_cases: number;
  high_risk_cases: number;
  pending_decisions: number;
}

export interface DashboardSummary {
  role: UserRole;
  is_fallback_mode: boolean;
  requires_manual_verification: boolean;
  kpis: {
    total_cases: number;
    high_risk_cases: number;
    pending_decisions: number;
    due_followups?: number;
    archived_cases?: number;
    pending_correction_requests?: number;
    pending_password_resets?: number;
  };
  decision_breakdown: Record<string, number>;
  workflow_breakdown: Record<string, number>;
  recent_cases: Assessment[];
  upcoming_followups?: UpcomingFollowupItem[];
  staff_workload?: StaffWorkloadItem[];
}

export interface AcademicUnit {
  id: number;
  code: string;
  name: string;
  faculty: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AcademicPeriod {
  id: number;
  code: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PasswordResetTicket {
  id: number;
  user_id: number;
  username: string | null;
  full_name: string | null;
  user_role: UserRole | null;
  unit_name: string | null;
  note: string | null;
  status: "PENDING" | "COMPLETED" | "REJECTED";
  handled_by_user_id: number | null;
  handled_by_name: string | null;
  handled_note: string | null;
  created_at: string;
  handled_at: string | null;
}

export interface SubgroupMetric {
  label: string;
  count: number;
  selection_rate: number;
  tpr: number;
  fpr: number;
  tpr_delta_vs_baseline?: number;
}

export interface ModelComparisonEntry {
  model_id: string;
  accuracy: number;
  precision_dropout: number;
  recall_dropout: number;
  f1_score: number;
  roc_auc?: number;
  caseload_flagged: number;
  caseload_pct: number;
  dp_diff: number;
  disparate_impact: number;
  eo_tpr_diff: number;
  eo_fpr_diff: number;
  eo_diff: number;
  max_tpr_drop: number;
  eo_tpr_ci_low?: number;
  eo_tpr_ci_high?: number;
  recall_ci_low?: number;
  recall_ci_high?: number;
  subgroups: Record<string, SubgroupMetric>;
}

export interface HistoricalStats {
  total_rows: number;
  split_counts: Record<string, number>;
  by_gender: Record<
    string,
    {
      gender_code: number;
      count: number;
      dropout_count: number;
      graduate_count: number;
      dropout_rate: number;
    }
  >;
}

export interface MultiDimensionAuditEntry {
  dimension_label: string;
  baseline: {
    dp_diff: number;
    disparate_impact: number;
    eo_tpr_diff: number;
    eo_fpr_diff: number;
    subgroups: Record<string, SubgroupMetric>;
  };
  active: {
    dp_diff: number;
    disparate_impact: number;
    eo_tpr_diff: number;
    eo_fpr_diff: number;
    subgroups: Record<string, SubgroupMetric>;
  };
}

export interface AuditSummary {
  timestamp: string;
  artifact_hash: string;
  artifact_hash_valid: boolean;
  is_fallback_mode: boolean;
  gate_status: string;
  active_model_name: string;
  primary_candidate_name: string;
  accuracy: number;
  precision_dropout: number;
  recall_dropout: number;
  recall_ci_low: number;
  recall_ci_high: number;
  f1_score: number;
  caseload_flagged: number;
  caseload_pct: number;
  dp_diff: number;
  disparate_impact: number;
  eo_tpr_diff: number;
  eo_tpr_ci_low: number;
  eo_tpr_ci_high: number;
  eo_fpr_diff: number;
  eo_diff: number;
  temporal_validity_note?: string;
  proxy_disclaimer?: string;
  gate_details: {
    failure_reasons?: string[];
    validation_selection?: {
      selection_reason?: string;
      primary_candidate_id?: string;
    };
  };
  model_comparison: Record<string, ModelComparisonEntry>;
  multi_dimensional_audit?: Record<string, MultiDimensionAuditEntry>;
  historical_seed_stats: HistoricalStats;
}

export interface AuditCompare {
  active_model_name: string;
  primary_candidate_name: string;
  is_fallback_mode: boolean;
  gate_status: string;
  artifact_hash: string;
  model_comparison: Record<string, ModelComparisonEntry>;
  comparison_samples: Array<{
    sample_id: string | number;
    input_features: Record<string, number>;
    baseline_prediction: number;
    baseline_risk_prob: number;
    active_prediction: number;
    active_risk_prob: number;
    baseline_top_shap?: TopFactor[];
    active_top_shap?: TopFactor[];
  }>;
  empty_state_explanation: string;
}

export interface AuditLog {
  id: number;
  artifact_hash: string;
  active_model_name: string;
  gate_status: string;
  is_fallback_mode: boolean;
  evaluated_by_user_id: number | null;
  evaluated_by_name: string | null;
  summary: Record<string, unknown>;
  created_at: string;
}

export interface RoleMatrixItem {
  role: UserRole;
  label: string;
  description: string;
  permissions: Record<string, string[]>;
  active_user_count: number;
}

export interface ActivityLog {
  id: number;
  actor_user_id: number | null;
  actor_username: string | null;
  actor_name: string | null;
  actor_role: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

export interface PaginatedActivityLogs {
  items: ActivityLog[];
  total: number;
  limit: number;
  offset: number;
}

export interface SystemHealth {
  status: string;
  database_ok: boolean;
  database_dialect: string;
  python_version: string;
  active_model_name: string;
  gate_status: string;
  is_fallback_mode: boolean;
  artifact_hash: string;
  artifact_hash_valid: boolean;
  using_dev_jwt_secret: boolean;
  table_counts: Record<string, number>;
}

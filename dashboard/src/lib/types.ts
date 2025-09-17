export interface Model {
  id: string;
  provider: string;
  model_id: string;
  display_name: string;
  context_window?: number;
  pricing_input?: number;
  pricing_output?: number;
  created_at?: string;
}

export interface Task {
  id: string;
  phase: number;
  name: string;
  description?: string;
  difficulty?: string;
  grading_type: string;
  prompt_file?: string;
  created_at?: string;
}

export interface Run {
  id: string;
  model_id: string;
  task_id: string;
  started_at: string;
  completed_at?: string;
  status: string;
  score?: number;
  duration_ms?: number;
  tokens_in?: number;
  tokens_out?: number;
  cost_usd?: number;
  num_turns?: number;
  error_message?: string;
  session_id?: string;
  transcript_path?: string;
}

export interface Score {
  model_id: string;
  phase: number;
  avg_score?: number;
  pass_rate?: number;
  avg_duration_ms?: number;
  avg_cost_usd?: number;
  total_tasks?: number;
  tasks_passed?: number;
  updated_at?: string;
}

export interface PhaseInfo {
  id: number;
  name: string;
  description: string;
}

export interface Metric {
  id: number;
  run_id: string;
  metric_name: string;
  metric_value?: number;
  metric_text?: string;
}

export interface LeaderboardRow {
  rank: number;
  model: Model;
  overall_score: number;
  phase_scores: Record<number, number>;
  avg_cost: number;
  avg_duration: number;
  pass_rate: number;
  total_tasks: number;
  tasks_passed: number;
}

export interface ModelDetail {
  model: Model;
  overall_score: number;
  total_cost: number;
  total_duration: number;
  phase_scores: Score[];
  runs: (Run & { task_name: string; task_phase: number; task_difficulty?: string })[];
}

export interface CompareData {
  models: Model[];
  phase_scores: Record<string, Score[]>;
  task_scores: {
    task_id: string;
    task_name: string;
    phase: number;
    scores: Record<string, number | null>;
  }[];
}

export interface PhaseDetail {
  phase: PhaseInfo;
  tasks: Task[];
  model_scores: {
    model: Model;
    avg_score: number;
    pass_rate: number;
    avg_duration: number;
    avg_cost: number;
    tasks_passed: number;
    total_tasks: number;
  }[];
  task_results: {
    task: Task;
    results: {
      model: Model;
      score: number | null;
      status: string;
      duration_ms: number | null;
    }[];
  }[];
  score_distribution: number[];
}

export interface ProviderDetail {
  provider: string;
  models: Model[];
  model_scores: {
    model: Model;
    overall_score: number;
    phase_scores: Score[];
    best_phase: { phase: number; score: number } | null;
    worst_phase: { phase: number; score: number } | null;
    total_cost: number;
    cost_per_point: number;
  }[];
}

export interface CostAnalysis {
  models: {
    model: Model;
    total_cost: number;
    overall_score: number;
    cost_per_point: number;
    avg_duration: number;
    phase_costs: Record<number, number>;
  }[];
  pareto_frontier: string[];
}

export interface TranscriptTurn {
  role: string;
  content: string;
  timestamp?: string;
  tool_calls?: any[];
  [key: string]: any;
}

export interface TrendData {
  models: Model[];
  runs_over_time: {
    model_id: string;
    date: string;
    avg_score: number;
    run_count: number;
  }[];
  provider_trends: {
    provider: string;
    date: string;
    avg_score: number;
  }[];
}

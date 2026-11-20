import type { LucideIcon } from "lucide-react";

export interface StatCardData {
  id: number;
  title: string;
  value: string;
  change: string;
  trend: "up" | "down";
  icon: LucideIcon;
}

export interface AttackTrendData {
  day: string;
  attacks: number;
}

export interface ThreatDistributionData {
  name: string;
  value: number;
}

export interface RecentAlert {
  id: number;
  threat: string;
  severity: "Low" | "Medium" | "High" | "Critical" | string;
  source: string;
  ppo_action: string;
  status?: string;
  timestamp: string;
}

export interface DashboardKpi {
  total_attacks: number;
  active_threats: string;
  active_threats_note: string;
  simulated_blocks: number;
  ai_accuracy: string;
  ai_accuracy_source: string;
}

export interface DashboardApiResponse {
  total_attacks: number;
  active_threats: string;
  blocked_ips: number;
  ai_accuracy: number | null;
  kpi: DashboardKpi;
  attack_trend: AttackTrendData[];
  threat_distribution: ThreatDistributionData[];
  recent_activity: RecentAlert[];
}

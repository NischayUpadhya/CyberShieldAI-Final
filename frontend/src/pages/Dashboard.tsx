import { useEffect, useState } from "react";
import {
  Activity,
  Brain,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import StatCard from "../components/dashboard/StatCard";
import AttackTrendChart from "../components/dashboard/AttackTrendchart";
import ThreatDistributionChart from "../components/dashboard/TrheatDistributionChart";
import RecentAlerts from "../components/dashboard/RecentAlerts";

import type { DashboardApiResponse, StatCardData } from "../types/dashboard";

const API_URL = (
  import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000"
).replace(/\/$/, "");

async function fetchDashboard(): Promise<DashboardApiResponse> {
  const response = await fetch(`${API_URL}/api/dashboard/`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    let errorDetail = `HTTP ${response.status}: ${response.statusText}`;
    try {
      const errorJson = await response.json();
      if (errorJson?.detail) {
        errorDetail = typeof errorJson.detail === "string"
          ? errorJson.detail
          : JSON.stringify(errorJson.detail);
      }
    } catch {
      // Response body was not JSON
    }
    throw new Error(errorDetail);
  }

  return response.json();
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let ignore = false;

    fetchDashboard()
      .then((json) => {
        if (!ignore) {
          setData(json);
          setError("");
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          const message = err instanceof Error ? err.message : "Unknown error occurred";
          setError(
            message === "Failed to fetch" || message.includes("NetworkError")
              ? `Could not reach ${API_URL}. Ensure the CyberShield backend is running.`
              : message
          );
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const handleRefresh = async () => {
    setLoading(true);
    setError("");

    try {
      const json = await fetchDashboard();
      setData(json);
      setError("");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error occurred";
      setError(
        message === "Failed to fetch" || message.includes("NetworkError")
          ? `Could not reach ${API_URL}. Ensure the CyberShield backend is running.`
          : message
      );
    } finally {
      setLoading(false);
    }
  };

  // Construct dynamic StatCard objects from verified API response
  const kpiStats: StatCardData[] = data
    ? [
        {
          id: 1,
          title: "Total Attacks",
          value: String(data.kpi?.total_attacks ?? data.total_attacks ?? 0),
          change: "Genuine attack events",
          trend: "up",
          icon: Activity,
        },
        {
          id: 2,
          title: "Active Threats",
          value: String(data.kpi?.active_threats ?? data.active_threats ?? "N/A"),
          change: data.kpi?.active_threats_note ?? "No active sessions in ledger",
          trend: "down",
          icon: ShieldAlert,
        },
        {
          id: 3,
          title: "Simulated BLOCK Decisions",
          value: String(data.kpi?.simulated_blocks ?? data.blocked_ips ?? 0),
          change: "Autonomous PPO decisions",
          trend: "up",
          icon: ShieldCheck,
        },
        {
          id: 4,
          title: "AI Accuracy",
          value: data.kpi?.ai_accuracy ?? (data.ai_accuracy != null ? `${data.ai_accuracy}%` : "N/A"),
          change: data.kpi?.ai_accuracy_source ?? "XGBoost test benchmark recorded in model_config.json",
          trend: "up",
          icon: Brain,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Dashboard heading and controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-gray-400">
            Cyber defense analytics derived from verified historical security events
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          {loading ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      {/* Error state banner with retry */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-800 shadow-sm"
        >
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-red-900">
                Failed to load dashboard metrics
              </h3>
              <p className="mt-1 text-sm text-red-700">
                {error}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={loading}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !data && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((id) => (
            <div
              key={id}
              className="animate-pulse rounded-xl border bg-white p-6 shadow-sm"
            >
              <div className="h-4 w-24 rounded bg-gray-200" />
              <div className="mt-4 h-8 w-16 rounded bg-gray-200" />
              <div className="mt-2 h-3 w-32 rounded bg-gray-100" />
            </div>
          ))}
        </div>
      )}

      {/* KPI Cards */}
      {data && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {kpiStats.map((stat) => (
            <StatCard
              key={stat.id}
              data={stat}
            />
          ))}
        </div>
      )}

      {/* Attack Trend */}
      <AttackTrendChart data={data?.attack_trend ?? []} />

      {/* Threat Distribution */}
      <ThreatDistributionChart data={data?.threat_distribution ?? []} />

      {/* Recent Activity */}
      <RecentAlerts alerts={data?.recent_activity ?? []} />
    </div>
  );
}

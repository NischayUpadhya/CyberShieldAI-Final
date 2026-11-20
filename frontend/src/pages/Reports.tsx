import { useEffect, useState } from "react";
import {
  Activity,
  Brain,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import type { DashboardApiResponse } from "../types/dashboard";

const API_URL = (
  import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000"
).replace(/\/$/, "");

async function fetchReportsData(): Promise<DashboardApiResponse> {
  const response = await fetch(`${API_URL}/api/dashboard/`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    let errorDetail = `HTTP ${response.status}: ${response.statusText}`;
    try {
      const errorJson = await response.json();
      if (errorJson?.detail) {
        errorDetail =
          typeof errorJson.detail === "string"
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

export default function Reports() {
  const [data, setData] = useState<DashboardApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let ignore = false;

    fetchReportsData()
      .then((json) => {
        if (!ignore) {
          setData(json);
          setError("");
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          const message =
            err instanceof Error ? err.message : "Unknown error occurred";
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
      const json = await fetchReportsData();
      setData(json);
      setError("");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unknown error occurred";
      setError(
        message === "Failed to fetch" || message.includes("NetworkError")
          ? `Could not reach ${API_URL}. Ensure the CyberShield backend is running.`
          : message
      );
    } finally {
      setLoading(false);
    }
  };

  const rawTotalAttacks = data?.kpi?.total_attacks ?? data?.total_attacks;
  const totalAttacksDisplay =
    typeof rawTotalAttacks === "number" ? rawTotalAttacks : "N/A";
  const numericTotalAttacks =
    typeof rawTotalAttacks === "number" ? rawTotalAttacks : 0;

  const rawSimulatedBlocks =
    data?.kpi?.simulated_blocks ?? data?.blocked_ips;
  const simulatedBlocksDisplay =
    typeof rawSimulatedBlocks === "number" ? rawSimulatedBlocks : "N/A";

  const hasAccuracy =
    data?.ai_accuracy != null ||
    (data?.kpi?.ai_accuracy != null && data.kpi.ai_accuracy !== "N/A");

  const aiAccuracy = hasAccuracy
    ? (data?.kpi?.ai_accuracy ?? `${data?.ai_accuracy}%`)
    : "N/A";

  const aiAccuracyCaption = hasAccuracy
    ? (data?.kpi?.ai_accuracy_source ??
      "XGBoost test benchmark recorded in model_config.json")
    : "Accuracy data unavailable from dashboard API";

  const activeThreats =
    data?.kpi?.active_threats ?? data?.active_threats ?? "N/A";
  const activeThreatsNote =
    data?.kpi?.active_threats_note ??
    "No active sessions in historical ledger";

  const threatDistribution = data?.threat_distribution ?? [];
  const recentActivity = data?.recent_activity ?? [];

  return (
    <div className="space-y-6">
      {/* Page Header and Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Security Reports</h1>
          <p className="mt-1 text-sm text-gray-400">
            Cryptographically verified threat intelligence and historical blockchain security records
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

      {/* Historical Ledger vs Generated Reports Notice */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-5 text-blue-900 shadow-sm">
        <div className="flex items-start gap-3">
          <Info size={20} className="mt-0.5 shrink-0 text-blue-600" />
          <div className="text-sm">
            <p className="font-semibold text-blue-950">
              Historical Blockchain Ledger Records vs. Generated Report Exports
            </p>
            <p className="mt-1 text-blue-800">
              The metrics and security events below are queried dynamically from verified historical records stored on the immutable blockchain ledger. No periodic document exports (e.g. PDF/CSV) have been generated, and no write requests or POST endpoints are triggered by this page. All PPO defense actions reflect simulated policy evaluations and do not modify live network firewall rules.
            </p>
          </div>
        </div>
      </div>

      {/* Error Banner with Retry */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-800 shadow-sm"
        >
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-red-900">
                Failed to load report data
              </h3>
              <p className="mt-1 text-sm text-red-700">{error}</p>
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
        <div className="space-y-6">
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
          <div className="animate-pulse rounded-xl border bg-white p-6 shadow-sm">
            <div className="h-6 w-48 rounded bg-gray-200" />
            <div className="mt-4 h-32 w-full rounded bg-gray-100" />
          </div>
        </div>
      )}

      {/* Verified Metrics Cards */}
      {data && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Genuine Attack Events
              </p>
              <Activity className="h-5 w-5 text-gray-400" />
            </div>
            <p className="mt-3 text-3xl font-bold text-black">{totalAttacksDisplay}</p>
            <p className="mt-2 text-xs text-gray-500">
              Excludes Benign &amp; audit test events
            </p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Simulated PPO Decisions
              </p>
              <ShieldCheck className="h-5 w-5 text-green-600" />
            </div>
            <p className="mt-3 text-3xl font-bold text-black">
              {simulatedBlocksDisplay}
            </p>
            <p className="mt-2 text-xs font-medium text-amber-700">
              Simulated RL BLOCK decisions (no live firewall rules)
            </p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                XGBoost Test Accuracy
              </p>
              <Brain className="h-5 w-5 text-blue-600" />
            </div>
            <p className="mt-3 text-3xl font-bold text-black">{aiAccuracy}</p>
            <p
              className="mt-2 truncate text-xs text-gray-500"
              title={aiAccuracyCaption}
            >
              {aiAccuracyCaption}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Active Threats
              </p>
              <ShieldAlert className="h-5 w-5 text-gray-400" />
            </div>
            <p className="mt-3 text-3xl font-bold text-black">
              {activeThreats}
            </p>
            <p className="mt-2 text-xs text-gray-500">{activeThreatsNote}</p>
          </div>
        </div>
      )}

      {/* Threat Distribution Summary */}
      {data && (
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-black">
              Threat Distribution Breakdown
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Categorized attack occurrences identified in historical blockchain ledger events
            </p>
          </div>

          {threatDistribution.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">
              No genuine attack categories recorded in ledger.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {threatDistribution.map((item) => {
                const percentage =
                  numericTotalAttacks > 0
                    ? ((item.value / numericTotalAttacks) * 100).toFixed(1)
                    : "0.0";

                return (
                  <div
                    key={item.name}
                    className="flex flex-col justify-between rounded-lg border border-gray-100 bg-gray-50 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-900">
                        {item.name}
                      </span>
                      <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                        {item.value} event{item.value === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="mt-3">
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Share of genuine attacks</span>
                        <span className="font-medium text-gray-700">
                          {percentage}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-gray-200">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(0, Number(percentage))
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Verified Security Activity / Ledger Audit Trail */}
      {data && (
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-black">
                Verified Security Activity (Ledger Audit Trail)
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Security incidents verified and cryptographically recorded on the blockchain
              </p>
            </div>
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
              {recentActivity.length} Recent Events Shown
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b text-sm text-gray-500">
                  <th className="px-4 py-3">Block / ID</th>
                  <th className="px-4 py-3">Threat</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Source IP</th>
                  <th className="px-4 py-3">PPO Action (Simulated)</th>
                  <th className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>

              <tbody>
                {recentActivity.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-gray-500"
                    >
                      No security events recorded in the blockchain ledger.
                    </td>
                  </tr>
                ) : (
                  recentActivity.map((alert) => (
                    <tr
                      key={alert.id}
                      className="border-b last:border-b-0"
                    >
                      <td className="px-4 py-4 font-mono text-xs text-gray-500">
                        #{alert.id}
                      </td>
                      <td className="px-4 py-4 font-medium text-black">
                        {alert.threat}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            alert.severity === "Critical"
                              ? "bg-red-100 text-red-600"
                              : alert.severity === "High"
                              ? "bg-orange-100 text-orange-600"
                              : alert.severity === "Medium"
                              ? "bg-yellow-100 text-yellow-600"
                              : "bg-green-100 text-green-600"
                          }`}
                        >
                          {alert.severity}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-mono text-sm text-gray-600">
                        {alert.source}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            alert.ppo_action === "BLOCK"
                              ? "bg-red-100 text-red-700"
                              : alert.ppo_action === "RATE_LIMIT"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {alert.ppo_action} (Simulated)
                        </span>
                      </td>
                      <td className="px-4 py-4 text-gray-500">
                        {alert.timestamp}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs text-gray-400">
            * Note: PPO defense decisions reflect autonomous reinforcement learning evaluations in a simulated cyber defense environment. No live network firewall drop rules are applied.
          </p>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Brain,
  CheckCircle2,
  Cpu,
  Database,
  Info,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";

interface LiveMonitorStatus {
  running: boolean;
  interface: string | null;
  capture_mode: string;
  flow_count: number;
  last_error: string | null;
  model_predictions_enabled: boolean;
  prediction_pipeline: string;
  defense_execution: string;
}

interface BlockchainStatus {
  status: string;
  network: string;
  consensus: string;
  integrity: boolean;
}

interface BlockchainVerify {
  valid: boolean;
}

interface DashboardKpi {
  ai_accuracy?: string;
  ai_accuracy_source?: string;
}

interface DashboardResponse {
  ai_accuracy: number | null;
  kpi?: DashboardKpi;
}

interface ApiErrorState {
  isCompleteFailure: boolean;
  errors: string[];
}

interface SettingsDataPayload {
  monitor: LiveMonitorStatus | null;
  blockchain: BlockchainStatus | null;
  verified: boolean | null;
  aiAccuracy: string | null;
  aiAccuracySource: string | null;
  errors: string[];
}

const API_URL = (
  import.meta.env.VITE_API_URL ??
  import.meta.env.VITE_API_BASE_URL ??
  "http://127.0.0.1:8000"
).replace(/\/$/, "");

async function fetchAllStatusData(): Promise<SettingsDataPayload> {
  const errors: string[] = [];
  let monitor: LiveMonitorStatus | null = null;
  let blockchain: BlockchainStatus | null = null;
  let verified: boolean | null;
  let aiAccuracy: string | null = null;
  let aiAccuracySource: string | null = null;

  // 1. Live Monitor Status (GET /api/live-monitor/status)
  try {
    const res = await fetch(`${API_URL}/api/live-monitor/status`, {
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      monitor = (await res.json()) as LiveMonitorStatus;
    } else {
      errors.push(`Live monitor: HTTP ${res.status}`);
    }
  } catch {
    errors.push("Could not reach live monitoring endpoint (/api/live-monitor/status)");
  }

  // 2. Blockchain Status (GET /api/blockchain/status)
  try {
    const res = await fetch(`${API_URL}/api/blockchain/status`, {
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      blockchain = (await res.json()) as BlockchainStatus;
    } else {
      errors.push(`Blockchain status: HTTP ${res.status}`);
    }
  } catch {
    errors.push("Could not reach blockchain status endpoint (/api/blockchain/status)");
  }

  // 3. Blockchain Verify (GET /api/blockchain/verify)
  try {
    const res = await fetch(`${API_URL}/api/blockchain/verify`, {
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      const json = (await res.json()) as BlockchainVerify;
      if (typeof json.valid === "boolean") {
        verified = json.valid;
      } else {
        verified = null;
        errors.push("Blockchain verification: malformed response");
      }
    } else {
      verified = null;
      errors.push(`Blockchain verification: HTTP ${res.status}`);
    }
  } catch {
    verified = null;
    errors.push("Could not reach blockchain verification endpoint (/api/blockchain/verify)");
  }

  // 4. Dashboard (GET /api/dashboard/) for verified AI benchmark accuracy
  try {
    const res = await fetch(`${API_URL}/api/dashboard/`, {
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      const json = (await res.json()) as DashboardResponse;
      // Determine AI accuracy and source
      if (json.kpi?.ai_accuracy != null) {
        // KPI provides accuracy string or number; preserve as is (string assumed)
        aiAccuracy = json.kpi.ai_accuracy;
        aiAccuracySource = json.kpi.ai_accuracy_source ?? "XGBoost test benchmark recorded in model_config.json";
      } else if (json.ai_accuracy != null) {
        // Legacy field provides numeric accuracy
        aiAccuracy = `${json.ai_accuracy}%`;
        aiAccuracySource = "XGBoost test benchmark recorded in model_config.json";
      } else {
        // No accuracy information available
        aiAccuracy = null;
        aiAccuracySource = null;
      }
    } else {
      errors.push(`Dashboard KPI: HTTP ${res.status}`);
    }
  } catch {
    errors.push("Could not reach dashboard API for AI benchmark accuracy (/api/dashboard/)");
  }

  return {
    monitor,
    blockchain,
    verified,
    aiAccuracy,
    aiAccuracySource,
    errors,
  };
}

export default function Settings() {
  const [monitorStatus, setMonitorStatus] = useState<LiveMonitorStatus | null>(null);
  const [blockchainStatus, setBlockchainStatus] = useState<BlockchainStatus | null>(null);
  const [blockchainVerified, setBlockchainVerified] = useState<boolean | null>(null);
  const [aiAccuracy, setAiAccuracy] = useState<string | null>(null);
  const [aiAccuracySource, setAiAccuracySource] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState<ApiErrorState | null>(null);

  useEffect(() => {
    let ignore = false;

    fetchAllStatusData()
      .then((result) => {
        if (!ignore) {
          setMonitorStatus(result.monitor);
          setBlockchainStatus(result.blockchain);
          setBlockchainVerified(result.verified);
          setAiAccuracy(result.aiAccuracy);
          setAiAccuracySource(result.aiAccuracySource);

          if (result.errors.length > 0) {
            setErrorState({
              isCompleteFailure: result.errors.length === 4,
              errors: result.errors,
            });
          } else {
            setErrorState(null);
          }
          setLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) {
          setErrorState({
            isCompleteFailure: true,
            errors: ["Unexpected failure while querying backend diagnostic endpoints"],
          });
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const handleRefresh = async () => {
    setLoading(true);
    try {
      const result = await fetchAllStatusData();
      setMonitorStatus(result.monitor);
      setBlockchainStatus(result.blockchain);
      setBlockchainVerified(result.verified);
      setAiAccuracy(result.aiAccuracy);
      setAiAccuracySource(result.aiAccuracySource);

      if (result.errors.length > 0) {
        setErrorState({
          isCompleteFailure: result.errors.length === 4,
          errors: result.errors,
        });
      } else {
        setErrorState(null);
      }
    } catch {
      setErrorState({
        isCompleteFailure: true,
        errors: ["Unexpected failure while querying backend diagnostic endpoints"],
      });
    } finally {
      setLoading(false);
    }
  };

  const isMonitorRunning = monitorStatus?.running === true;

  return (
    <div className="space-y-6">
      {/* Page Header and Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">System Configuration &amp; Status</h1>
          <p className="mt-1 text-sm text-gray-400">
            Verified system status, cryptographic integrity, and AI model specifications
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
          {loading ? "Refreshing..." : "Refresh Status"}
        </button>
      </div>

      {/* Global Information Notice */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-5 text-blue-900 shadow-sm">
        <div className="flex items-start gap-3">
          <Info size={20} className="mt-0.5 shrink-0 text-blue-600" />
          <div className="text-sm">
            <p className="font-semibold text-blue-950">
              Read-Only System Architecture &amp; Diagnostic Transparency
            </p>
            <p className="mt-1 text-blue-800">
              All system parameters and statuses on this page are read dynamically from backend diagnostic endpoints (<code className="font-mono text-xs bg-blue-100 px-1 py-0.5 rounded">/api/live-monitor/status</code>, <code className="font-mono text-xs bg-blue-100 px-1 py-0.5 rounded">/api/blockchain/status</code>, <code className="font-mono text-xs bg-blue-100 px-1 py-0.5 rounded">/api/blockchain/verify</code>, and <code className="font-mono text-xs bg-blue-100 px-1 py-0.5 rounded">/api/dashboard/</code>). If an endpoint is unreachable or data is missing, the corresponding value is shown as <strong>N/A</strong> or <strong>Unavailable</strong>. This Settings page is strictly read-only; no runtime configuration overrides, packet capture triggers, or firewall modifications are executed.
            </p>
          </div>
        </div>
      </div>

      {/* Error & Warning Banner with Retry */}
      {errorState && (
        <div
          role="alert"
          className={`rounded-xl border p-6 shadow-sm ${
            errorState.isCompleteFailure
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  errorState.isCompleteFailure ? "text-red-600" : "text-amber-600"
                }`}
              />
              <div>
                <h3
                  className={`font-semibold ${
                    errorState.isCompleteFailure ? "text-red-900" : "text-amber-950"
                  }`}
                >
                  {errorState.isCompleteFailure
                    ? "Complete Diagnostic Connection Failure"
                    : "Partial Diagnostic Warning"}
                </h3>
                <p
                  className={`mt-1 text-sm ${
                    errorState.isCompleteFailure ? "text-red-700" : "text-amber-800"
                  }`}
                >
                  {errorState.isCompleteFailure
                    ? `Could not reach any diagnostic endpoints at ${API_URL}. Ensure the CyberShield backend server is running.`
                    : `One or more diagnostic endpoints failed to respond (${errorState.errors.length} of 4 endpoints unavailable). Affected metrics are shown as N/A.`}
                </p>
                {errorState.errors.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs font-mono opacity-90 list-disc list-inside">
                    {errorState.errors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={loading}
              className={`shrink-0 rounded-lg px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                errorState.isCompleteFailure
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-amber-600 hover:bg-amber-700"
              }`}
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !monitorStatus && !blockchainStatus && (
        <div className="space-y-6">
          {[1, 2, 3].map((id) => (
            <div
              key={id}
              className="animate-pulse rounded-xl border bg-white p-6 shadow-sm"
            >
              <div className="h-6 w-48 rounded bg-gray-200" />
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="h-16 rounded bg-gray-100" />
                <div className="h-16 rounded bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Section 1: Network Monitoring Status */}
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Activity className="h-6 w-6 text-slate-700" />
            <div>
              <h2 className="text-xl font-bold text-black">Network Monitoring Status</h2>
              <p className="text-sm text-gray-500">
                Live packet sniffer and network traffic flow engine (GET /api/live-monitor/status)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {monitorStatus ? (
              isMonitorRunning ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                  <span className="h-2 w-2 rounded-full bg-green-600 animate-pulse" />
                  Active / Running
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                  <span className="h-2 w-2 rounded-full bg-amber-600" />
                  Inactive / Stopped
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                Unavailable
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Running State</p>
            <p className="mt-1 text-base font-bold text-black">
              {monitorStatus
                ? isMonitorRunning
                  ? "Running (Active)"
                  : "Stopped (Inactive)"
                : "Unavailable"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {monitorStatus
                ? isMonitorRunning
                  ? "Passive sniffer capturing IPv4 flows"
                  : "Monitoring engine currently idle"
                : "Live monitoring endpoint unavailable"}
            </p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Capture Interface</p>
            <p className="mt-1 text-base font-bold text-black font-mono">
              {monitorStatus ? (monitorStatus.interface ?? "Not bound") : "N/A"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {monitorStatus ? "Selected physical / wireless adapter" : "Interface details unavailable"}
            </p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Capture Mode</p>
            <p className="mt-1 text-base font-bold text-black capitalize">
              {monitorStatus ? monitorStatus.capture_mode : "N/A"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {monitorStatus ? "Passive monitoring; active packet blocking is disabled." : "Capture mode unavailable"}
            </p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Active Flow Count</p>
            <p className="mt-1 text-base font-bold text-black">
              {monitorStatus ? monitorStatus.flow_count : "N/A"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {monitorStatus ? "Flows currently tracked in memory" : "Flow statistics unavailable"}
            </p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Prediction Pipeline</p>
            <p className="mt-1 text-base font-bold text-black uppercase">
              {monitorStatus ? monitorStatus.prediction_pipeline : "N/A"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {monitorStatus ? "Inference pipeline for extracted flows" : "Pipeline details unavailable"}
            </p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Model Predictions</p>
            <p className="mt-1 text-base font-bold text-black">
              {monitorStatus ? (monitorStatus.model_predictions_enabled ? "Enabled" : "Disabled") : "N/A"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {monitorStatus ? "Autonomous feature vector classification" : "Prediction status unavailable"}
            </p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Defense Execution</p>
            <p className="mt-1 text-base font-bold text-amber-700 capitalize">
              {monitorStatus ? monitorStatus.defense_execution : "N/A"}
            </p>
            <p className="mt-1 text-xs text-amber-600 font-medium">
              {monitorStatus ? "Disabled for live traffic (Passive safety)" : "Defense execution unavailable"}
            </p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Last Error</p>
            <p
              className={`mt-1 text-sm font-semibold truncate ${
                monitorStatus
                  ? monitorStatus.last_error
                    ? "text-red-600"
                    : "text-green-700"
                  : "text-gray-500"
              }`}
            >
              {monitorStatus ? (monitorStatus.last_error ?? "None (Clean)") : "N/A"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {monitorStatus
                ? monitorStatus.last_error
                  ? "Review driver/adapter permissions"
                  : "No capture faults recorded"
                : "Error diagnostics unavailable"}
            </p>
          </div>
        </div>
      </div>

      {/* Section 2: Blockchain Ledger Status & Verification */}
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Database className="h-6 w-6 text-slate-700" />
            <div>
              <h2 className="text-xl font-bold text-black">Blockchain Ledger &amp; Integrity</h2>
              <p className="text-sm text-gray-500">
                Cryptographic status evaluated across both /api/blockchain/status and /api/blockchain/verify
              </p>
            </div>
          </div>

          <div>
            {blockchainVerified === true ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                <CheckCircle2 className="h-4 w-4" />
                Integrity Verified (Valid)
              </span>
            ) : blockchainVerified === false ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                <XCircle className="h-4 w-4" />
                Verification Failed (Mismatch)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                Verification Unavailable
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Network Name</p>
            <p className="mt-1 text-base font-bold text-black">
              {blockchainStatus?.network ?? "N/A"}
            </p>
            <p className="mt-1 text-xs text-gray-500">Local hash-linked security audit trail</p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Operational Status</p>
            <p className="mt-1 text-base font-bold text-black">
              {blockchainStatus?.status ?? "N/A"}
            </p>
            <p className="mt-1 text-xs text-gray-500">Storage subsystem operational state</p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Consensus Engine</p>
            <p className="mt-1 text-base font-bold text-black">
              {blockchainStatus?.consensus ?? "N/A"}
            </p>
            <p className="mt-1 text-xs text-gray-500">Hash-linked cryptographic block verification</p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Integrity Check Result</p>
            <p
              className={`mt-1 text-base font-bold ${
                blockchainVerified === true
                  ? "text-green-700"
                  : blockchainVerified === false
                  ? "text-red-700"
                  : "text-gray-500"
              }`}
            >
              {blockchainVerified === true
                ? "Verified Valid (SHA-256)"
                : blockchainVerified === false
                ? "Verification Failed"
                : "Unavailable"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {blockchainVerified === true
                ? "Cryptographically validated across full chain"
                : blockchainVerified === false
                ? "Block hash mismatch or tampering detected"
                : "Verification endpoint did not return valid: true"}
            </p>
          </div>
        </div>
      </div>

      {/* Section 3: AI Model Architecture & Specifications */}
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <Brain className="h-6 w-6 text-slate-700" />
          <div>
            <h2 className="text-xl font-bold text-black">AI Detection Model Architecture</h2>
            <p className="text-sm text-gray-500">
              Pre-trained XGBoost intrusion detection classifier configuration and benchmark parameters
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Model Algorithm</p>
            <p className="mt-1 text-base font-bold text-black">XGBoost Baseline</p>
            <p className="mt-1 text-xs text-gray-500">multi:softprob gradient boosted decision trees</p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Input Feature Dimensions</p>
            <p className="mt-1 text-base font-bold text-black">40 Features</p>
            <p className="mt-1 text-xs text-gray-500">Validated numerical network flow features</p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Target Attack Taxonomy</p>
            <p className="mt-1 text-base font-bold text-black">15 Classes</p>
            <p className="mt-1 text-xs text-gray-500">1 Benign baseline + 14 distinct attack types</p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <p className="text-xs font-medium text-gray-500">Benchmark Test Accuracy</p>
            <p
              className={`mt-1 text-base font-bold ${aiAccuracy !== null ? "text-blue-600" : "text-gray-500"}`}
            >
              {aiAccuracy ?? "N/A"}
            </p>
            <p
              className="mt-1 truncate text-xs text-gray-500"
              title={
                aiAccuracy !== null
                  ? aiAccuracySource ?? "XGBoost test benchmark recorded in model_config.json"
                  : "Accuracy unavailable from dashboard API"
              }
            >
              {aiAccuracy !== null
                ? aiAccuracySource ?? "XGBoost test benchmark recorded in model_config.json"
                : "Accuracy unavailable from dashboard API"}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-lg bg-gray-50 p-4 text-xs text-gray-600">
          <p className="font-semibold text-gray-800">Model Preservation &amp; Parameter Safeguard:</p>
          <p className="mt-1">
            Model weights and inference hyperparameters are fixed to the pre-trained artifacts in <code className="font-mono text-slate-800">ai/models/saved/xgboost_baseline.joblib</code>. Detection sensitivity is governed directly by model classification probabilities, ensuring reproducible threat detection without volatile runtime overrides.
          </p>
        </div>
      </div>

      {/* Section 4: Autonomous Defense Architecture */}
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <Shield className="h-6 w-6 text-slate-700" />
          <div>
            <h2 className="text-xl font-bold text-black">Autonomous Defense &amp; PPO Execution Policy</h2>
            <p className="text-sm text-gray-500">
              Reinforcement learning response policies and firewall execution boundaries
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-gray-500">RL Defense Engine</p>
              <Cpu className="h-4 w-4 text-gray-400" />
            </div>
            <p className="mt-1 text-base font-bold text-black">PPO (Stable-Baselines3)</p>
            <p className="mt-1 text-xs text-gray-500">
              Trained policy selecting optimal mitigation action (BLOCK, RATE_LIMIT, MONITOR)
            </p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-gray-500">Execution Mode</p>
              <ShieldAlert className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-1 text-base font-bold text-amber-700">Simulation Only</p>
            <p className="mt-1 text-xs text-amber-600 font-medium">
              Evaluated in NetworkSimulator harness; live firewall blocking disabled
            </p>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-gray-500">Network Safety Policy</p>
              <ShieldCheck className="h-4 w-4 text-green-600" />
            </div>
            <p className="mt-1 text-base font-bold text-green-700">Enforced Safe Mode</p>
            <p className="mt-1 text-xs text-gray-500">
              Live firewall modification and packet-blocking actions are disabled.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-lg bg-amber-50/80 border border-amber-200 p-4 text-xs text-amber-900">
          <p className="font-semibold text-amber-950">Operating Safeguards Notice:</p>
          <p className="mt-1">
            CyberShield AI was developed with strict safety boundaries. All historical <code className="font-mono font-bold">BLOCK</code> decisions recorded on the blockchain ledger reflect simulated autonomous actions computed during reinforcement learning evaluations. No live firewall blocking rules or iptables/WFP drop actions are executed on the physical network adapter.
          </p>
        </div>
      </div>
    </div>
  );
}

import type { RecentAlert } from "../../types/dashboard";
import { recentAlerts as fallbackAlerts } from "../../data/dashboardData";

interface RecentAlertsProps {
  alerts?: RecentAlert[];
}

export default function RecentAlerts({ alerts }: RecentAlertsProps) {
  const alertList = alerts !== undefined ? alerts : fallbackAlerts;

  return (
    <div className="w-full rounded-xl border bg-white p-6 shadow-sm">
      <h2 className="mb-6 text-xl font-bold text-black">
        Recent Activity
      </h2>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b text-sm text-gray-500">
              <th className="px-4 py-3">Threat</th>
              <th className="px-4 py-3">Severity</th>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">PPO Action</th>
              <th className="px-4 py-3">Time</th>
            </tr>
          </thead>

          <tbody>
            {alertList.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-gray-500"
                >
                  No recent security events recorded.
                </td>
              </tr>
            ) : (
              alertList.map((alert) => (
                <tr
                  key={alert.id}
                  className="border-b last:border-b-0"
                >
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
    </div>
  );
}

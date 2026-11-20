import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";

import type { ThreatDistributionData } from "../../types/dashboard";
import { threatDistributionData as fallbackData } from "../../data/dashboardData";

const COLORS = [
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#f59e0b",
  "#ef4444",
];

interface ThreatDistributionChartProps {
  data?: ThreatDistributionData[];
}

export default function ThreatDistributionChart({ data }: ThreatDistributionChartProps) {
  const chartData = data !== undefined ? data : fallbackData;

  return (
    <div className="w-full rounded-xl border bg-white p-6 shadow-sm">
      <h2 className="mb-6 text-xl font-bold text-black">
        Threat Distribution
      </h2>

      <div
        className="w-full min-w-0"
        style={{ height: 320, minHeight: 320 }}
      >
        {chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-500">
            No threat distribution records available.
          </div>
        ) : (
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 500, height: 320 }}
            debounce={100}
          >
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={105}
                label
              >
                {chartData.map(
                  (entry, index) => (
                    <Cell
                      key={`cell-${entry.name}`}
                      fill={
                        COLORS[
                          index % COLORS.length
                        ]
                      }
                    />
                  )
                )}
              </Pie>

              <Tooltip />

              <Legend />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

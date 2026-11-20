import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import type { AttackTrendData } from "../../types/dashboard";
import { attackTrendData as fallbackData } from "../../data/dashboardData";

interface AttackTrendChartProps {
  data?: AttackTrendData[];
}

export default function AttackTrendChart({ data }: AttackTrendChartProps) {
  const chartData = data !== undefined ? data : fallbackData;

  return (
    <div className="w-full rounded-xl border bg-white p-6 shadow-sm">
      <h2 className="mb-6 text-xl font-bold text-black">
        Attack Trend
      </h2>

      <div
        className="w-full min-w-0"
        style={{ height: 320, minHeight: 320 }}
      >
        {chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-500">
            No attack trend records available.
          </div>
        ) : (
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 500, height: 320 }}
            debounce={100}
          >
            <LineChart
              data={chartData}
              margin={{
                top: 10,
                right: 20,
                left: 10,
                bottom: 10,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" />

              <XAxis dataKey="day" />

              <YAxis allowDecimals={false} />

              <Tooltip />

              <Line
                type="monotone"
                dataKey="attacks"
                stroke="#06b6d4"
                strokeWidth={3}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
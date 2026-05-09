import { useEffect, useState } from "react";
import StatsOverview from "../components/dashboard/StatsOverview";
import StatsCharts from "../components/dashboard/StatsCharts";
import { getStatsOverview, getUploadTrends } from "../services/api";
import type { StatsOverview as StatsOverviewType, UploadTrend } from "../types";

export default function DashboardPage() {
  const [overview, setOverview] = useState<StatsOverviewType | null>(null);
  const [trends, setTrends] = useState<UploadTrend[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getStatsOverview(), getUploadTrends(30)]).then(([ov, tr]) => {
      setOverview(ov);
      setTrends(tr);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">仪表盘</h2>
        <p className="text-sm text-gray-400 mt-1">数据可视化与统计概览</p>
      </div>

      {overview && (
        <StatsOverview
          totalFiles={overview.total_files}
          totalSizeBytes={overview.total_size_bytes}
          typeDistribution={overview.type_distribution}
        />
      )}

      <StatsCharts overview={overview} trends={trends} />

      {overview && overview.category_distribution.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <h3 className="text-sm font-medium text-gray-300 mb-3">分类占用详情</h3>
          <div className="space-y-2">
            {overview.category_distribution.map((cat) => (
              <div key={cat.category_id} className="flex items-center gap-4">
                <span className="w-24 text-sm text-gray-400 truncate">{cat.name}</span>
                <div className="flex-1 h-2 rounded-full bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500"
                    style={{
                      width: `${overview.total_files > 0 ? (cat.count / overview.total_files) * 100 : 0}%`,
                    }}
                  />
                </div>
                <span className="w-20 text-right text-sm text-gray-500">{cat.count} 文件</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

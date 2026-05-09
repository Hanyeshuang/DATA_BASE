import { useEffect, useRef } from "react";
import * as echarts from "echarts";
import type { StatsOverview, UploadTrend } from "../../types";

interface StatsChartsProps {
  overview: StatsOverview | null;
  trends: UploadTrend[];
}

const TYPE_LABELS: Record<string, string> = {
  image: "图片", video: "视频", audio: "音频", document: "文档", other: "其他",
};

export default function StatsCharts({ overview, trends }: StatsChartsProps) {
  const pieRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const pieChart = useRef<echarts.ECharts | null>(null);
  const lineChart = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!pieRef.current) return;
    if (!pieChart.current) {
      pieChart.current = echarts.init(pieRef.current, "dark");
    }
    const data = (overview?.type_distribution || []).map((d) => ({
      name: TYPE_LABELS[d.type] || d.type,
      value: d.count,
    }));
    pieChart.current.setOption({
      tooltip: { trigger: "item" },
      legend: { bottom: 0, textStyle: { color: "#9ca3af", fontSize: 12 } },
      series: [{
        type: "pie",
        radius: ["45%", "75%"],
        center: ["50%", "50%"],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 8, borderColor: "#111827", borderWidth: 3 },
        label: { show: false },
        emphasis: { label: { show: true, fontWeight: "bold" } },
        data,
      }],
    }, true);
  }, [overview]);

  useEffect(() => {
    if (!lineRef.current) return;
    if (!lineChart.current) {
      lineChart.current = echarts.init(lineRef.current, "dark");
    }
    lineChart.current.setOption({
      tooltip: { trigger: "axis" },
      grid: { left: 40, right: 20, top: 20, bottom: 30 },
      xAxis: {
        type: "category",
        data: trends.map((t) => t.date),
        axisLabel: { color: "#6b7280", fontSize: 11, rotate: 45 },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: "#6b7280", fontSize: 11 },
        splitLine: { lineStyle: { color: "#1f2937" } },
      },
      series: [{
        name: "上传数量",
        type: "line",
        data: trends.map((t) => t.count),
        smooth: true,
        symbol: "circle",
        symbolSize: 6,
        lineStyle: { color: "#3b82f6", width: 2 },
        itemStyle: { color: "#3b82f6" },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: "rgba(59,130,246,0.3)" },
            { offset: 1, color: "rgba(59,130,246,0.02)" },
          ]),
        },
      }],
    }, true);
  }, [trends]);

  useEffect(() => {
    const handleResize = () => {
      pieChart.current?.resize();
      lineChart.current?.resize();
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
        <h3 className="text-sm font-medium text-gray-300 mb-2">文件类型分布</h3>
        <div ref={pieRef} className="w-full h-72" />
      </div>
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
        <h3 className="text-sm font-medium text-gray-300 mb-2">上传趋势（近30天）</h3>
        <div ref={lineRef} className="w-full h-72" />
      </div>
    </div>
  );
}

interface StatsOverviewProps {
  totalFiles: number;
  totalSizeBytes: number;
  typeDistribution: { type: string; count: number; size: number }[];
}

const TYPE_LABELS: Record<string, string> = {
  image: "图片", video: "视频", audio: "音频", document: "文档", other: "其他",
};

const TYPE_ICONS: Record<string, string> = {
  image: "🖼️", video: "🎬", audio: "🎵", document: "📄", other: "📦",
};

export default function StatsOverview({ totalFiles, totalSizeBytes, typeDistribution }: StatsOverviewProps) {
  const formatSize = (b: number) => {
    for (const u of ["B", "KB", "MB", "GB", "TB"]) { if (b < 1024) return `${b.toFixed(1)} ${u}`; b /= 1024; }
    return `${b.toFixed(1)} PB`;
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      <div className="bg-gradient-to-br from-blue-900/30 to-blue-800/10 border border-blue-500/30 rounded-xl p-4">
        <p className="text-2xl mb-1">📁</p>
        <p className="text-2xl font-bold text-white">{totalFiles}</p>
        <p className="text-xs text-gray-400 mt-1">文件总数</p>
      </div>
      <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/10 border border-purple-500/30 rounded-xl p-4">
        <p className="text-2xl mb-1">💾</p>
        <p className="text-xl font-bold text-white">{formatSize(totalSizeBytes)}</p>
        <p className="text-xs text-gray-400 mt-1">总存储</p>
      </div>
      {typeDistribution.slice(0, 4).map((td) => (
        <div key={td.type} className="bg-gradient-to-br from-gray-800/50 to-gray-900/30 border border-gray-700/50 rounded-xl p-4">
          <p className="text-2xl mb-1">{TYPE_ICONS[td.type] || "📦"}</p>
          <p className="text-xl font-bold text-white">{td.count}</p>
          <p className="text-xs text-gray-400 mt-1">{TYPE_LABELS[td.type] || td.type}</p>
        </div>
      ))}
    </div>
  );
}

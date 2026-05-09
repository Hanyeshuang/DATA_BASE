import { useCallback, useRef } from "react";
import anime from "animejs";
import type { FileItem } from "../../types";
import { formatFileSize } from "./FileGrid";

interface FileCardProps {
  file: FileItem;
  onPreview: (id: number) => void;
  onDelete: (id: number) => void;
}

const TYPE_ICONS: Record<string, string> = {
  image: "🖼️",
  video: "🎬",
  audio: "🎵",
  document: "📄",
  other: "📦",
};

const TYPE_COLORS: Record<string, string> = {
  image: "from-green-500/20 to-emerald-500/10 border-green-500/30",
  video: "from-purple-500/20 to-pink-500/10 border-purple-500/30",
  audio: "from-yellow-500/20 to-orange-500/10 border-yellow-500/30",
  document: "from-blue-500/20 to-cyan-500/10 border-blue-500/30",
  other: "from-gray-500/20 to-slate-500/10 border-gray-500/30",
};

export default function FileCard({ file, onPreview, onDelete }: FileCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseEnter = useCallback(() => {
    anime({
      targets: cardRef.current,
      scale: 1.03,
      boxShadow: "0 20px 60px rgba(59, 130, 246, 0.25)",
      duration: 300,
      easing: "easeOutCubic",
    });
  }, []);

  const handleMouseLeave = useCallback(() => {
    anime({
      targets: cardRef.current,
      scale: 1,
      boxShadow: "0 4px 20px rgba(0, 0, 0, 0.3)",
      duration: 300,
      easing: "easeOutCubic",
    });
  }, []);

  const isImage = file.file_type === "image";

  return (
    <div
      ref={cardRef}
      onClick={() => onPreview(file.id)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative bg-gradient-to-br ${TYPE_COLORS[file.file_type] || TYPE_COLORS.other} border rounded-xl p-4 cursor-pointer transition-shadow group overflow-hidden`}
      style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.3)" }}
    >
      {/* Glow on hover */}
      <div className="absolute inset-0 bg-gradient-to-t from-blue-500/0 to-blue-500/0 group-hover:from-blue-500/5 group-hover:to-blue-500/5 transition-all duration-300 rounded-xl" />

      {/* Type icon */}
      <div className="text-4xl mb-3">{TYPE_ICONS[file.file_type]}</div>

      {/* Image thumbnail */}
      {isImage && (
        <div className="w-full h-32 rounded-lg overflow-hidden bg-gray-800 mb-3">
          <img
            src={`/api/files/${file.id}/download`}
            alt={file.original_name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
      )}

      {/* File name */}
      <h3 className="text-sm font-medium text-white truncate mb-1" title={file.original_name}>
        {file.original_name}
      </h3>

      {/* Meta */}
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <span>{formatFileSize(file.file_size)}</span>
        <span>·</span>
        <span className="uppercase">{file.extension?.replace(".", "") || "?"}</span>
      </div>

      {/* Category badge */}
      {file.category_name && (
        <span className="inline-block mt-2 px-2 py-0.5 text-xs rounded-full bg-gray-700/50 text-gray-300">
          {file.category_name}
        </span>
      )}

      {/* Delete button */}
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(file.id); }}
        className="absolute top-2 right-2 p-1.5 rounded-lg bg-gray-900/60 text-gray-500 hover:text-red-400 hover:bg-gray-900/90 opacity-0 group-hover:opacity-100 transition-all"
        title="Delete"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );
}

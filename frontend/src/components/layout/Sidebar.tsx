import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import anime from "animejs";
import { useFileStore } from "../../store/fileStore";
import { useUIStore } from "../../store/uiStore";

const TYPE_ICONS: Record<string, string> = {
  image: "🖼️",
  video: "🎬",
  audio: "🎵",
  document: "📄",
  other: "📦",
};

const TYPE_LABELS: Record<string, string> = {
  image: "图片",
  video: "视频",
  audio: "音频",
  document: "文档",
  other: "其他",
};

export default function Sidebar() {
  const { categories, selectedCategory, setCategory, selectedType, setType, fetchCategories } = useFileStore();
  const { sidebarOpen } = useUIStore();
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (!navRef.current) return;
    const items = navRef.current.querySelectorAll(".nav-item");
    anime({
      targets: items,
      translateX: [-20, 0],
      opacity: [0, 1],
      delay: anime.stagger(40),
      duration: 400,
      easing: "easeOutCubic",
    });
  }, [categories.length]);

  if (!sidebarOpen) return null;

  return (
    <aside
      ref={navRef}
      className="w-60 flex-shrink-0 border-r border-gray-800 bg-gray-900 flex flex-col overflow-y-auto"
    >
      {/* Logo */}
      <div className="p-5 border-b border-gray-800">
        <h1 className="text-lg font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
          全息资料库
        </h1>
        <p className="text-xs text-gray-500 mt-1">Personal Knowledge Base</p>
      </div>

      {/* Navigation */}
      <div className="p-3">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 mb-2">
          导航
        </p>
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `nav-item flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
              isActive ? "bg-blue-600/20 text-blue-400" : "text-gray-400 hover:bg-gray-800 hover:text-gray-200"
            }`
          }
        >
          <span>📁</span> 资料库
        </NavLink>
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `nav-item flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors mt-1 ${
              isActive ? "bg-blue-600/20 text-blue-400" : "text-gray-400 hover:bg-gray-800 hover:text-gray-200"
            }`
          }
        >
          <span>📊</span> 仪表盘
        </NavLink>
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `nav-item flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors mt-1 ${
              isActive ? "bg-blue-600/20 text-blue-400" : "text-gray-400 hover:bg-gray-800 hover:text-gray-200"
            }`
          }
        >
          <span>⚙️</span> 设置
        </NavLink>
      </div>

      {/* File type filter */}
      <div className="p-3 border-t border-gray-800">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 mb-2">
          文件类型
        </p>
        <button
          onClick={() => setType(null)}
          className={`nav-item w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors text-left ${
            !selectedType ? "bg-blue-600/20 text-blue-400" : "text-gray-400 hover:bg-gray-800"
          }`}
        >
          <span>🗂️</span> 全部
        </button>
        {Object.entries(TYPE_LABELS).map(([type, label]) => (
          <button
            key={type}
            onClick={() => setType(type)}
            className={`nav-item w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors text-left mt-0.5 ${
              selectedType === type ? "bg-blue-600/20 text-blue-400" : "text-gray-400 hover:bg-gray-800"
            }`}
          >
            <span>{TYPE_ICONS[type]}</span> {label}
          </button>
        ))}
      </div>

      {/* Categories */}
      <div className="p-3 border-t border-gray-800 flex-1">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 mb-2">
          分类
        </p>
        <button
          onClick={() => setCategory(null)}
          className={`nav-item w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors text-left ${
            !selectedCategory ? "bg-blue-600/20 text-blue-400" : "text-gray-400 hover:bg-gray-800"
          }`}
        >
          <span>🏷️</span> 全部分类
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setCategory(cat.id)}
            className={`nav-item w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors text-left mt-0.5 ${
              selectedCategory === cat.id ? "bg-blue-600/20 text-blue-400" : "text-gray-400 hover:bg-gray-800"
            }`}
          >
            <span>{cat.icon === "folder" ? "📂" : cat.icon === "book-open" ? "📖" :
              cat.icon === "globe" ? "🌐" : cat.icon === "palette" ? "🎨" :
              cat.icon === "clock" ? "🕐" : cat.icon === "map" ? "🗺️" :
              cat.icon === "newspaper" ? "📰" : "📂"}</span>
            <span className="flex-1 truncate">{cat.name}</span>
            <span className="text-xs text-gray-600">{cat.file_count}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}

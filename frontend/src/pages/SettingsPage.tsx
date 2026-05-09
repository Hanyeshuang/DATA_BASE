import { useState, useEffect } from "react";
import AISettings from "../components/ai/AISettings";
import Modal from "../components/common/Modal";
import { listCategories, createCategory, deleteCategory } from "../services/api";
import type { Category } from "../types";
import { useUIStore } from "../store/uiStore";

export default function SettingsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [showCatModal, setShowCatModal] = useState(false);
  const { addToast } = useUIStore();

  const fetchCategories = async () => {
    try {
      const data = await listCategories();
      setCategories(data);
    } catch { /* empty */ }
  };

  useEffect(() => { fetchCategories(); }, []);

  const handleCreateCategory = async () => {
    if (!newCatName.trim()) return;
    try {
      await createCategory({ name: newCatName.trim() });
      setNewCatName("");
      setShowCatModal(false);
      addToast("分类已创建", "success");
      fetchCategories();
    } catch (err: any) {
      addToast(err.message || "创建失败", "error");
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (cat.is_system) {
      addToast("系统分类不可删除", "error");
      return;
    }
    try {
      await deleteCategory(cat.id);
      addToast(`已删除分类"${cat.name}"`, "success");
      fetchCategories();
    } catch (err: any) {
      addToast(err.message || "删除失败", "error");
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-white">设置</h2>
        <p className="text-sm text-gray-400 mt-1">管理 AI 配置、自定义分类和应用偏好</p>
      </div>

      {/* AI Configuration */}
      <section className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <span>🤖</span> AI 助手配置
        </h3>
        <AISettings />
      </section>

      {/* Category Management */}
      <section className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <span>🏷️</span> 分类管理
          </h3>
          <button
            onClick={() => setShowCatModal(true)}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors"
          >
            + 新增分类
          </button>
        </div>

        <div className="space-y-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between px-4 py-3 rounded-lg bg-gray-800/50 border border-gray-700/50"
            >
              <div className="flex items-center gap-3">
                <span className="text-lg">
                  {cat.icon === "book-open" ? "📖" :
                   cat.icon === "globe" ? "🌐" :
                   cat.icon === "palette" ? "🎨" :
                   cat.icon === "clock" ? "🕐" :
                   cat.icon === "map" ? "🗺️" :
                   cat.icon === "newspaper" ? "📰" : "📂"}
                </span>
                <span className="text-sm text-gray-200">{cat.name}</span>
                {cat.is_system && (
                  <span className="px-1.5 py-0.5 text-xs rounded-full bg-blue-500/20 text-blue-400">
                    系统
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500">{cat.file_count} 文件</span>
                {!cat.is_system && (
                  <button
                    onClick={() => handleDeleteCategory(cat)}
                    className="text-sm text-red-400 hover:text-red-300 transition-colors"
                  >
                    删除
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* About */}
      <section className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-2">关于</h3>
        <p className="text-sm text-gray-400">
          个人全息资料库 v1.0.0 —— 全栈多媒体知识管理系统。
          支持图片、视频、音频、文档等多格式文件的上传、智能分类、全文检索和可视化统计。
          内置可插拔 AI 助手，支持 Ollama、DeepSeek、通义千问、小米 MiMo 等多种大语言模型。
        </p>
      </section>

      {/* New Category Modal */}
      <Modal open={showCatModal} onClose={() => setShowCatModal(false)} title="新增分类">
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">分类名称</label>
            <input
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleCreateCategory(); }}
              placeholder="输入分类名称"
              className="w-full px-3 py-2 rounded-lg bg-gray-800 border border-gray-700 text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none transition-colors"
              autoFocus
            />
          </div>
          <button
            onClick={handleCreateCategory}
            disabled={!newCatName.trim()}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            创建
          </button>
        </div>
      </Modal>
    </div>
  );
}

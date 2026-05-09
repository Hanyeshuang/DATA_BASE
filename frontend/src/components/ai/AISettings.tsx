import { useState, useEffect } from "react";
import { listAIConfigs, createAIConfig, updateAIConfig, deleteAIConfig, activateAIConfig } from "../../services/api";
import type { AIConfig } from "../../types";
import { useUIStore } from "../../store/uiStore";

const PROVIDERS = [
  { id: "ollama", name: "Ollama (本地)", defaultUrl: "http://localhost:11434", defaultModel: "llama3" },
  { id: "deepseek", name: "DeepSeek", defaultUrl: "https://api.deepseek.com", defaultModel: "deepseek-chat" },
  { id: "qwen", name: "通义千问 (Qwen)", defaultUrl: "https://dashscope.aliyuncs.com/compatible-mode", defaultModel: "qwen-turbo" },
  { id: "mimo", name: "小米 MiMo", defaultUrl: "https://api.xiaomi.com/v1", defaultModel: "mi-mo-7b" },
  { id: "custom", name: "自定义 (OpenAI兼容)", defaultUrl: "https://api.openai.com", defaultModel: "gpt-4o" },
];

export default function AISettings() {
  const [configs, setConfigs] = useState<AIConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<AIConfig> | null>(null);
  const { addToast } = useUIStore();

  const fetchConfigs = async () => {
    try {
      const data = await listAIConfigs();
      setConfigs(data);
    } catch {
      // No configs yet is fine
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchConfigs(); }, []);

  const handleCreate = async () => {
    const provider = PROVIDERS[0];
    try {
      const cfg = await createAIConfig({
        provider: provider.id,
        name: provider.name,
        api_url: provider.defaultUrl,
        api_key: "",
        model_name: provider.defaultModel,
      });
      setConfigs((prev) => [...prev, cfg]);
      addToast("AI 配置已创建", "success");
    } catch (err: any) {
      addToast(err.message || "创建失败", "error");
    }
  };

  const handleSave = async () => {
    if (!editing?.id) return;
    try {
      const updated = await updateAIConfig(editing.id, {
        provider: editing.provider,
        name: editing.name,
        api_url: editing.api_url,
        api_key: editing.api_key,
        model_name: editing.model_name,
      });
      setConfigs((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setEditing(null);
      addToast("配置已保存", "success");
    } catch (err: any) {
      addToast(err.message || "保存失败", "error");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteAIConfig(id);
      setConfigs((prev) => prev.filter((c) => c.id !== id));
      addToast("配置已删除", "success");
    } catch (err: any) {
      addToast(err.message || "删除失败", "error");
    }
  };

  const handleActivate = async (id: number) => {
    try {
      const activated = await activateAIConfig(id);
      setConfigs((prev) => prev.map((c) => ({ ...c, is_active: c.id === activated.id })));
      addToast(`已激活 ${activated.name || activated.provider}`, "success");
    } catch (err: any) {
      addToast(err.message || "激活失败", "error");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">
          配置大语言模型 API 连接，用于 AI 助手功能。支持 OpenAI 兼容接口。
        </p>
        <button
          onClick={handleCreate}
          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors"
        >
          + 添加配置
        </button>
      </div>

      {configs.length === 0 && (
        <div className="text-center py-10 text-gray-500">
          <p className="text-4xl mb-2">🤖</p>
          <p>还没有 AI 配置，点击上方按钮添加</p>
        </div>
      )}

      {configs.map((cfg) => (
        <div
          key={cfg.id}
          className={`border rounded-xl p-4 transition-colors ${
            cfg.is_active ? "border-blue-500/50 bg-blue-900/10" : "border-gray-700 bg-gray-800/30"
          }`}
        >
          {editing?.id === cfg.id ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">提供商</label>
                  <select
                    value={editing.provider || cfg.provider}
                    onChange={(e) => setEditing({ ...editing, provider: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {PROVIDERS.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">模型名称</label>
                  <input
                    value={editing.model_name || cfg.model_name}
                    onChange={(e) => setEditing({ ...editing, model_name: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">名称</label>
                <input
                  value={editing.name || cfg.name || ""}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">API 地址</label>
                <input
                  value={editing.api_url || cfg.api_url}
                  onChange={(e) => setEditing({ ...editing, api_url: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">API Key</label>
                <input
                  type="password"
                  value={editing.api_key !== undefined ? editing.api_key : cfg.api_key}
                  onChange={(e) => setEditing({ ...editing, api_key: e.target.value })}
                  placeholder="输入 API Key"
                  className="w-full px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors"
                >
                  保存
                </button>
                <button
                  onClick={() => setEditing(null)}
                  className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg text-sm transition-colors"
                >
                  取消
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white">
                      {cfg.name || cfg.provider}
                    </span>
                    {cfg.is_active && (
                      <span className="px-1.5 py-0.5 text-xs rounded-full bg-green-500/20 text-green-400">
                        已激活
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-400 mt-1 space-x-3">
                    <span>提供商: {cfg.provider}</span>
                    <span>模型: {cfg.model_name}</span>
                    <span>API: {cfg.api_url}</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  {!cfg.is_active && (
                    <button
                      onClick={() => handleActivate(cfg.id)}
                      className="px-2 py-1 text-xs bg-green-600/20 hover:bg-green-600/30 text-green-400 rounded transition-colors"
                    >
                      激活
                    </button>
                  )}
                  <button
                    onClick={() => setEditing({ ...cfg })}
                    className="px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
                  >
                    编辑
                  </button>
                  <button
                    onClick={() => handleDelete(cfg.id)}
                    className="px-2 py-1 text-xs bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded transition-colors"
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

import { useEffect, useState } from "react";
import Modal from "../common/Modal";
import type { FileItem } from "../../types";
import { getFile, updateFile } from "../../services/api";
import { useUIStore } from "../../store/uiStore";

interface FilePreviewProps {
  fileId: number;
  onClose: () => void;
}

export default function FilePreview({ fileId, onClose }: FilePreviewProps) {
  const [file, setFile] = useState<FileItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [tags, setTags] = useState("");
  const [description, setDescription] = useState("");
  const { addToast } = useUIStore();

  useEffect(() => {
    getFile(fileId).then((f) => {
      setFile(f);
      setTags(f.tags?.join(", ") || "");
      setDescription(f.description || "");
      setLoading(false);
    }).catch(() => {
      addToast("加载文件信息失败", "error");
      setLoading(false);
    });
  }, [fileId]);

  const handleSave = async () => {
    if (!file) return;
    try {
      const tagList = tags.split(",").map((t) => t.trim()).filter(Boolean);
      const updated = await updateFile(file.id, {
        tags: tagList,
        description,
      });
      setFile(updated as FileItem);
      addToast("已保存", "success");
    } catch (err: any) {
      addToast(err.message || "保存失败", "error");
    }
  };

  if (loading) {
    return (
      <Modal open onClose={onClose} title="加载中...">
        <div className="flex justify-center py-10">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </Modal>
    );
  }

  if (!file) return null;

  const isImage = file.file_type === "image";
  const isVideo = file.file_type === "video";
  const isAudio = file.file_type === "audio";

  return (
    <Modal open onClose={onClose} title={file.original_name} wide>
      <div className="space-y-6">
        {/* Preview */}
        {(isImage || isVideo || isAudio) && (
          <div className="rounded-xl overflow-hidden bg-gray-950 border border-gray-800">
            {isImage && (
              <img
                src={`/api/files/${file.id}/download`}
                alt={file.original_name}
                className="w-full max-h-96 object-contain"
              />
            )}
            {isVideo && (
              <video controls className="w-full max-h-96">
                <source src={`/api/files/${file.id}/download`} type={file.mime_type || undefined} />
              </video>
            )}
            {isAudio && (
              <div className="p-8">
                <audio controls className="w-full">
                  <source src={`/api/files/${file.id}/download`} type={file.mime_type || undefined} />
                </audio>
              </div>
            )}
          </div>
        )}

        {/* File info */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-500">类型：</span>
            <span className="text-gray-200">{file.file_type} ({file.extension})</span>
          </div>
          <div>
            <span className="text-gray-500">大小：</span>
            <span className="text-gray-200">{(file.file_size / 1024 / 1024).toFixed(2)} MB</span>
          </div>
          <div>
            <span className="text-gray-500">MIME：</span>
            <span className="text-gray-200">{file.mime_type}</span>
          </div>
          <div>
            <span className="text-gray-500">分类：</span>
            <span className="text-gray-200">{file.category_name || "未分类"}</span>
          </div>
          <div className="col-span-2">
            <span className="text-gray-500">上传时间：</span>
            <span className="text-gray-200">{new Date(file.created_at).toLocaleString("zh-CN")}</span>
          </div>
        </div>

        {/* Editable fields */}
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-400 mb-1">标签（逗号分隔）</label>
            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="例如：重要, 工作, 2024"
              className="w-full px-3 py-2 rounded-lg bg-gray-800 border border-gray-700 text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">描述</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="添加描述..."
              className="w-full px-3 py-2 rounded-lg bg-gray-800 border border-gray-700 text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none transition-colors resize-none"
            />
          </div>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            保存
          </button>
        </div>

        {/* Download link */}
        <a
          href={`/api/files/${file.id}/download`}
          download={file.original_name}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-lg text-sm transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          下载文件
        </a>
      </div>
    </Modal>
  );
}

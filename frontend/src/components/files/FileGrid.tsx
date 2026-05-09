import { useEffect, useRef } from "react";
import anime from "animejs";
import { useFileStore } from "../../store/fileStore";
import { useUIStore } from "../../store/uiStore";
import FileCard from "./FileCard";
import FileUpload from "./FileUpload";
import FilePreview from "./FilePreview";
import Modal from "../common/Modal";

export function formatFileSize(bytes: number): string {
  for (const unit of ["B", "KB", "MB", "GB", "TB"]) {
    if (bytes < 1024) return `${bytes.toFixed(1)} ${unit}`;
    bytes /= 1024;
  }
  return `${bytes.toFixed(1)} PB`;
}

export default function FileGrid() {
  const { files, total, page, totalPages, loading, setPage, deleteFile, fetchFiles } = useFileStore();
  const { uploadModalOpen, setUploadModalOpen, previewFileId, setPreviewFileId, addToast } = useUIStore();
  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch on first mount
  useEffect(() => {
    fetchFiles();
  }, []);

  // Staggered animation when files change
  useEffect(() => {
    if (!containerRef.current) return;
    const cards = containerRef.current.querySelectorAll(".file-card-wrapper");
    anime({
      targets: cards,
      opacity: [0, 1],
      translateY: [30, 0],
      scale: [0.95, 1],
      delay: anime.stagger(50),
      duration: 500,
      easing: "easeOutCubic",
    });
  }, [files]);

  const handleDelete = async (id: number) => {
    await deleteFile(id);
    addToast("文件已删除", "success");
  };

  const handleUploadComplete = () => {
    setUploadModalOpen(false);
    fetchFiles();
    addToast("上传成功", "success");
  };

  return (
    <div>
      {/* Stats bar */}
      <div className="flex items-center justify-between mb-6">
        <p className="text-sm text-gray-400">
          共 <span className="text-white font-medium">{total}</span> 个文件
          {totalPages > 1 && ` · 第 ${page}/${totalPages} 页`}
        </p>
        {totalPages > 1 && (
          <div className="flex gap-2">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page <= 1}
              className="px-3 py-1 rounded-lg bg-gray-800 text-sm text-gray-300 hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              上一页
            </button>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page >= totalPages}
              className="px-3 py-1 rounded-lg bg-gray-800 text-sm text-gray-300 hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              下一页
            </button>
          </div>
        )}
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* Empty state */}
      {!loading && files.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-gray-500">
          <span className="text-6xl mb-4">📂</span>
          <p className="text-lg mb-2">还没有文件</p>
          <p className="text-sm">点击上方"上传"按钮添加文件</p>
        </div>
      )}

      {/* Grid */}
      <div ref={containerRef} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {files.map((file) => (
          <div key={file.id} className="file-card-wrapper">
            <FileCard
              file={file}
              onPreview={setPreviewFileId}
              onDelete={handleDelete}
            />
          </div>
        ))}
      </div>

      {/* Upload Modal */}
      <Modal open={uploadModalOpen} onClose={() => setUploadModalOpen(false)} title="上传文件">
        <FileUpload onComplete={handleUploadComplete} />
      </Modal>

      {/* File Preview Modal */}
      {previewFileId && (
        <FilePreview
          fileId={previewFileId}
          onClose={() => {
            setPreviewFileId(null);
            fetchFiles(); // refresh in case of edits
          }}
        />
      )}
    </div>
  );
}

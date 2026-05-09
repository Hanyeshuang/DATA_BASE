import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { useFileStore } from "../../store/fileStore";
import { useUIStore } from "../../store/uiStore";

interface FileUploadProps {
  onComplete: () => void;
}

export default function FileUpload({ onComplete }: FileUploadProps) {
  const { uploadFiles } = useFileStore();
  const { addToast } = useUIStore();
  const [uploading, setUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const onDrop = useCallback((accepted: File[]) => {
    setSelectedFiles(accepted);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;
    setUploading(true);
    try {
      await uploadFiles(selectedFiles);
      addToast(`成功上传 ${selectedFiles.length} 个文件`, "success");
      onComplete();
    } catch (err: any) {
      addToast(err.message || "上传失败", "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
          isDragActive
            ? "border-blue-400 bg-blue-500/10"
            : "border-gray-600 hover:border-gray-500 hover:bg-gray-800/50"
        }`}
      >
        <input {...getInputProps()} />
        <div className="text-4xl mb-3">📤</div>
        <p className="text-sm text-gray-300 mb-1">
          {isDragActive ? "放开以上传文件" : "拖拽文件到此处，或点击选择"}
        </p>
        <p className="text-xs text-gray-500">
          支持图片、视频、音频、文档等所有文件格式
        </p>
      </div>

      {selectedFiles.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-gray-400">已选择 {selectedFiles.length} 个文件：</p>
          <div className="max-h-40 overflow-y-auto space-y-1">
            {selectedFiles.map((f, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-gray-300 py-1 px-2 rounded bg-gray-800/50">
                <span>📄</span>
                <span className="truncate flex-1">{f.name}</span>
                <span className="text-xs text-gray-500">
                  {(f.size / 1024 / 1024).toFixed(1)} MB
                </span>
              </div>
            ))}
          </div>
          <button
            onClick={handleUpload}
            disabled={uploading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            {uploading ? "上传中..." : "一键保存到资料库"}
          </button>
        </div>
      )}
    </div>
  );
}

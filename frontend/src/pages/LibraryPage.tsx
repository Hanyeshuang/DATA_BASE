import { useEffect } from "react";
import FileGrid from "../components/files/FileGrid";
import { useFileStore } from "../store/fileStore";

export default function LibraryPage() {
  const { fetchCategories } = useFileStore();

  useEffect(() => {
    fetchCategories();
  }, []);

  return (
    <div className="max-w-[1600px] mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">资料库</h2>
        <p className="text-sm text-gray-400 mt-1">浏览和管理你的所有数字资料</p>
      </div>
      <FileGrid />
    </div>
  );
}

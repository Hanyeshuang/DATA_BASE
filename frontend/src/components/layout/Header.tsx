import { useUIStore } from "../../store/uiStore";
import { useFileStore } from "../../store/fileStore";
import SearchBar from "../search/SearchBar";

export default function Header() {
  const { toggleSidebar, setUploadModalOpen, toggleChat } = useUIStore();
  const { setSearchQuery, fetchFiles } = useFileStore();

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query) {
      fetchFiles();
    } else {
      useFileStore.getState().fetchFiles();
    }
  };

  return (
    <header className="h-16 flex items-center gap-4 px-6 border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm flex-shrink-0">
      <button
        onClick={toggleSidebar}
        className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
        title="Toggle sidebar"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div className="flex-1 max-w-2xl">
        <SearchBar onSearch={handleSearch} />
      </div>

      <button
        onClick={() => setUploadModalOpen(true)}
        className="relative flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
      >
        <span className="absolute inset-0 rounded-lg bg-blue-400 animate-pulse-ring" />
        <svg className="w-4 h-4 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        <span className="relative z-10">上传</span>
      </button>

      <button
        onClick={toggleChat}
        className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
        title="AI Assistant"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
        </svg>
      </button>
    </header>
  );
}

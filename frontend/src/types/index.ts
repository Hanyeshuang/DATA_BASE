export interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string;
  is_system: boolean;
  created_at: string;
  file_count: number;
}

export interface FileItem {
  id: number;
  original_name: string;
  stored_name: string;
  file_type: "image" | "video" | "audio" | "document" | "other";
  mime_type: string | null;
  file_size: number;
  extension: string | null;
  category_id: number | null;
  category_name: string | null;
  tags: string[];
  description: string;
  ai_keywords: string[];
  created_at: string;
  updated_at: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface SearchResult extends FileItem {
  rank: number;
  headline: string;
}

export interface StatsOverview {
  total_files: number;
  total_size_bytes: number;
  type_distribution: { type: string; count: number; size: number }[];
  category_distribution: { category_id: number; name: string; slug: string; count: number; size: number }[];
}

export interface UploadTrend {
  date: string;
  count: number;
  total_size: number;
}

export interface AIConfig {
  id: number;
  provider: string;
  name: string | null;
  api_url: string;
  api_key: string;
  model_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ClassificationSuggestion {
  category_id: number;
  category_name: string;
  confidence: number;
}

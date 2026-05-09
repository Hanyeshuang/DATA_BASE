import type {
  FileItem, PaginatedResponse, SearchResult, StatsOverview,
  UploadTrend, AIConfig, ChatMessage, Category, ClassificationSuggestion,
} from "../types";

const BASE = "/api";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const resp = await fetch(`${BASE}${url}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ detail: resp.statusText }));
    throw new Error(err.detail || "Request failed");
  }
  return resp.json();
}

// ── Files ─────────────────────────────────────────────────

export async function uploadFiles(files: File[], categoryId?: number): Promise<FileItem[]> {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  if (categoryId) form.append("category_id", String(categoryId));

  const resp = await fetch(`${BASE}/files/upload`, { method: "POST", body: form });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ detail: resp.statusText }));
    throw new Error(err.detail || "Upload failed");
  }
  return resp.json();
}

export function listFiles(params: {
  page?: number; page_size?: number; category_id?: number;
  file_type?: string; sort_by?: string;
} = {}): Promise<PaginatedResponse<FileItem>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.page_size) sp.set("page_size", String(params.page_size));
  if (params.category_id) sp.set("category_id", String(params.category_id));
  if (params.file_type) sp.set("file_type", params.file_type);
  if (params.sort_by) sp.set("sort_by", params.sort_by);
  return request(`/files?${sp.toString()}`);
}

export function getFile(id: number): Promise<FileItem> {
  return request(`/files/${id}`);
}

export function updateFile(id: number, data: Partial<Pick<FileItem, "tags" | "description"> & { category_id: number }>): Promise<FileItem> {
  return request(`/files/${id}`, { method: "PUT", body: JSON.stringify(data) });
}

export function deleteFile(id: number): Promise<{ ok: boolean }> {
  return request(`/files/${id}`, { method: "DELETE" });
}

export function getFileDownloadUrl(id: number): string {
  return `${BASE}/files/${id}/download`;
}

export function classifyPreview(filename: string): Promise<ClassificationSuggestion> {
  const form = new FormData();
  form.append("filename", filename);
  return fetch(`${BASE}/files/classify-preview`, { method: "POST", body: form }).then(r => r.json());
}

// ── Search ────────────────────────────────────────────────

export function searchFiles(params: {
  q: string; category_id?: number; file_type?: string;
  page?: number; page_size?: number;
}): Promise<PaginatedResponse<SearchResult>> {
  const sp = new URLSearchParams();
  sp.set("q", params.q);
  if (params.category_id) sp.set("category_id", String(params.category_id));
  if (params.file_type) sp.set("file_type", params.file_type);
  if (params.page) sp.set("page", String(params.page));
  if (params.page_size) sp.set("page_size", String(params.page_size));
  return request(`/search?${sp.toString()}`);
}

// ── Categories ────────────────────────────────────────────

export function listCategories(): Promise<Category[]> {
  return request("/categories");
}

export function createCategory(data: { name: string; icon?: string }): Promise<Category> {
  return request("/categories", { method: "POST", body: JSON.stringify(data) });
}

export function updateCategory(id: number, data: { name?: string; icon?: string }): Promise<Category> {
  return request(`/categories/${id}`, { method: "PUT", body: JSON.stringify(data) });
}

export function deleteCategory(id: number): Promise<{ ok: boolean }> {
  return request(`/categories/${id}`, { method: "DELETE" });
}

// ── Stats ─────────────────────────────────────────────────

export function getStatsOverview(): Promise<StatsOverview> {
  return request("/stats/overview");
}

export function getUploadTrends(days?: number): Promise<UploadTrend[]> {
  return request(`/stats/trends${days ? `?days=${days}` : ""}`);
}

// ── AI ────────────────────────────────────────────────────

export function listAIConfigs(): Promise<AIConfig[]> {
  return request("/ai/configs");
}

export function createAIConfig(data: {
  provider: string; name?: string; api_url: string;
  api_key?: string; model_name: string;
}): Promise<AIConfig> {
  return request("/ai/configs", { method: "POST", body: JSON.stringify(data) });
}

export function updateAIConfig(id: number, data: Record<string, unknown>): Promise<AIConfig> {
  return request(`/ai/configs/${id}`, { method: "PUT", body: JSON.stringify(data) });
}

export function deleteAIConfig(id: number): Promise<{ ok: boolean }> {
  return request(`/ai/configs/${id}`, { method: "DELETE" });
}

export function activateAIConfig(id: number): Promise<AIConfig> {
  return request(`/ai/configs/${id}/activate`, { method: "POST" });
}

export async function sendChatMessage(message: string, history: ChatMessage[]): Promise<{ reply: string; provider: string; model: string }> {
  return request("/ai/chat", {
    method: "POST",
    body: JSON.stringify({ message, history }),
  });
}

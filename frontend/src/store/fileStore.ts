import { create } from "zustand";
import type { FileItem, Category } from "../types";
import * as api from "../services/api";

interface FileStore {
  files: FileItem[];
  total: number;
  page: number;
  totalPages: number;
  loading: boolean;
  categories: Category[];
  selectedCategory: number | null;
  selectedType: string | null;
  searchQuery: string;

  fetchFiles: () => Promise<void>;
  fetchCategories: () => Promise<void>;
  setPage: (p: number) => void;
  setCategory: (id: number | null) => void;
  setType: (t: string | null) => void;
  setSearchQuery: (q: string) => void;
  uploadFiles: (files: File[]) => Promise<void>;
  deleteFile: (id: number) => Promise<void>;
  refresh: () => Promise<void>;
}

export const useFileStore = create<FileStore>((set, get) => ({
  files: [],
  total: 0,
  page: 1,
  totalPages: 1,
  loading: false,
  categories: [],
  selectedCategory: null,
  selectedType: null,
  searchQuery: "",

  fetchFiles: async () => {
    const { page, selectedCategory, selectedType, searchQuery } = get();
    set({ loading: true });
    try {
      if (searchQuery) {
        const res = await api.searchFiles({
          q: searchQuery,
          category_id: selectedCategory ?? undefined,
          file_type: selectedType ?? undefined,
          page,
          page_size: 20,
        });
        set({
          files: res.items as FileItem[],
          total: res.total,
          totalPages: res.total_pages,
        });
      } else {
        const res = await api.listFiles({
          page,
          category_id: selectedCategory ?? undefined,
          file_type: selectedType ?? undefined,
        });
        set({ files: res.items, total: res.total, totalPages: res.total_pages });
      }
    } finally {
      set({ loading: false });
    }
  },

  fetchCategories: async () => {
    const cats = await api.listCategories();
    set({ categories: cats });
  },

  setPage: (p) => { set({ page: p }); get().fetchFiles(); },
  setCategory: (id) => { set({ selectedCategory: id, page: 1 }); get().fetchFiles(); },
  setType: (t) => { set({ selectedType: t, page: 1 }); get().fetchFiles(); },
  setSearchQuery: (q) => { set({ searchQuery: q, page: 1 }); },

  uploadFiles: async (files: File[]) => {
    await api.uploadFiles(files, get().selectedCategory ?? undefined);
    get().fetchFiles();
  },

  deleteFile: async (id: number) => {
    await api.deleteFile(id);
    get().fetchFiles();
  },

  refresh: async () => {
    await Promise.all([get().fetchFiles(), get().fetchCategories()]);
  },
}));

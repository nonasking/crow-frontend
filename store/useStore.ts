import { create } from "zustand";
import { Filters, SortKey, SortDir } from "@/types";
import {
  DEFAULT_FILTERS,
  applyDateFilter,
  getInitialFilters,
  nextSortDir,
} from "@/lib/expenseFilters";

export { DEFAULT_FILTERS };

// 검색어는 입력창에는 바로 반영하되, 조회는 타이핑이 멈춘 뒤 한 번만 한다.
export const SEARCH_DEBOUNCE_MS = 300;
let searchTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * 지출 화면의 조회 조건(필터·정렬·페이지).
 * 목록·요약·차트 데이터는 React Query(lib/queries/expenseQueries)가 이 조건을 키로 들고 있다.
 * 조건이 바뀌면 키가 바뀌어 다시 조회되고, 늦게 도착한 옛 응답은 옛 키에만 쌓인다.
 */
type Store = {
  /** 필터 패널에 보이는 값 */
  filters: Filters;
  /** 조회에 쓰는 값. filters와 같되 검색어만 타이핑이 멈춘 뒤 따라온다. */
  queryFilters: Filters;

  page: number;
  pageSize: number;
  sortKey: SortKey;
  sortDir: SortDir;

  setFilter: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  setFilters: (patch: Partial<Filters>) => void;
  resetFilters: () => void;
  setSort: (key: SortKey) => void;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
};

const initialFilters = getInitialFilters();

export const useStore = create<Store>((set, get) => ({
  filters: initialFilters,
  queryFilters: initialFilters,
  page: 1,
  pageSize: 20,
  sortKey: "spent_at",
  sortDir: "desc",

  setFilter: (key, value) => {
    const filters = applyDateFilter(get().filters, key, value);
    clearTimeout(searchTimer);
    if (key === "search") {
      set({ filters });
      // 페이지도 조회 조건과 함께 바꿔야 옛 검색어로 1페이지를 한 번 더 읽지 않는다.
      searchTimer = setTimeout(
        () => set({ queryFilters: get().filters, page: 1 }),
        SEARCH_DEBOUNCE_MS
      );
      return;
    }
    set({ filters, queryFilters: filters, page: 1 });
  },

  setFilters: (patch) => {
    // 여러 필터를 한 번에 바꾸고 조회도 한 번만 한다.
    clearTimeout(searchTimer);
    const filters = (Object.keys(patch) as (keyof Filters)[]).reduce(
      (acc, key) => applyDateFilter(acc, key, patch[key] as Filters[typeof key]),
      get().filters
    );
    set({ filters, queryFilters: filters, page: 1 });
  },

  resetFilters: () => {
    clearTimeout(searchTimer);
    set({ filters: DEFAULT_FILTERS, queryFilters: DEFAULT_FILTERS, page: 1 });
  },

  setSort: (key) => {
    const { sortKey, sortDir } = get();
    set({ sortKey: key, sortDir: nextSortDir(sortKey, sortDir, key), page: 1 });
  },

  setPage: (page) => set({ page }),

  setPageSize: (size) => set({ pageSize: size, page: 1 }),
}));

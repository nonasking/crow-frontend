import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SEARCH_DEBOUNCE_MS, useStore } from "@/store/useStore";
import { getInitialFilters } from "@/lib/expenseFilters";
import { Filters } from "@/types";

const INITIAL = useStore.getState();

beforeEach(() => {
  // 앞 테스트가 남긴 검색 타이머를 지운다.
  useStore.getState().resetFilters();
  const filters = getInitialFilters();
  useStore.setState({
    ...INITIAL,
    filters,
    queryFilters: filters,
    page: 1,
    pageSize: 20,
    sortKey: "spent_at",
    sortDir: "desc",
  });
});

afterEach(() => {
  vi.useRealTimers();
});

/** 조회 조건(queryFilters)이 바뀐 횟수를 센다. 바뀔 때마다 목록·요약·차트가 한 번씩 조회된다. */
function countQueryFilterChanges() {
  const changes: Filters[] = [];
  const unsubscribe = useStore.subscribe((state, prev) => {
    if (state.queryFilters !== prev.queryFilters) changes.push(state.queryFilters);
  });
  return { changes, unsubscribe };
}

describe("setSort", () => {
  it("같은 컬럼을 다시 누르면 방향만 뒤집는다", () => {
    useStore.getState().setSort("spent_at");

    expect(useStore.getState().sortDir).toBe("asc");
  });

  it("다른 컬럼을 누르면 오름차순으로 시작하고 1페이지로 돌아간다", () => {
    useStore.setState({ page: 4 });

    useStore.getState().setSort("amount");

    const state = useStore.getState();
    expect(state.sortKey).toBe("amount");
    expect(state.sortDir).toBe("asc");
    expect(state.page).toBe(1);
  });
});

describe("setFilter", () => {
  it("필터를 바꾸면 조회 조건에도 바로 반영하고 1페이지로 돌아간다", () => {
    useStore.setState({ page: 5 });

    useStore.getState().setFilter("category", ["FOOD"]);

    const state = useStore.getState();
    expect(state.filters.category).toEqual(["FOOD"]);
    expect(state.queryFilters.category).toEqual(["FOOD"]);
    expect(state.page).toBe(1);
  });

  it("여러 달에 걸친 기간을 그대로 유지한다", () => {
    useStore.getState().setFilter("spent_at_after", "2025-01-01");
    useStore.getState().setFilter("spent_at_before", "2026-08-15");

    const { filters, queryFilters } = useStore.getState();
    expect(filters.spent_at_after).toBe("2025-01-01");
    expect(filters.spent_at_before).toBe("2026-08-15");
    expect(queryFilters).toEqual(filters);
  });
});

describe("검색어 디바운스", () => {
  it("입력창에는 바로 보이고, 조회 조건은 타이핑이 멈춘 뒤 한 번만 바뀐다", async () => {
    vi.useFakeTimers();
    useStore.setState({ page: 3 });
    const { changes, unsubscribe } = countQueryFilterChanges();

    for (const q of ["스", "스타", "스타벅스"]) useStore.getState().setFilter("search", q);

    expect(useStore.getState().filters.search).toBe("스타벅스");
    expect(useStore.getState().queryFilters.search).toBe("");
    // 페이지도 조회 조건과 함께 바뀐다 (옛 검색어로 1페이지를 먼저 읽지 않게)
    expect(useStore.getState().page).toBe(3);

    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);

    expect(changes).toHaveLength(1);
    expect(useStore.getState().queryFilters.search).toBe("스타벅스");
    expect(useStore.getState().page).toBe(1);
    unsubscribe();
  });

  it("검색어를 치는 중에 다른 필터를 바꾸면 검색어도 함께 바로 반영하고 대기 중인 반영은 취소한다", async () => {
    vi.useFakeTimers();
    const { changes, unsubscribe } = countQueryFilterChanges();

    useStore.getState().setFilter("search", "커피");
    useStore.getState().setFilter("category", ["FOOD"]);
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);

    expect(changes).toHaveLength(1);
    expect(useStore.getState().queryFilters).toMatchObject({ search: "커피", category: ["FOOD"] });
    unsubscribe();
  });
});

describe("setFilters", () => {
  it("여러 필터를 바꾸고 조회 조건은 한 번만 바꾼다", () => {
    const { changes, unsubscribe } = countQueryFilterChanges();

    useStore.getState().setFilters({ category: ["food"], sub_category: ["cafe"] });

    expect(changes).toHaveLength(1);
    expect(useStore.getState().queryFilters).toMatchObject({
      category: ["food"],
      sub_category: ["cafe"],
    });
    unsubscribe();
  });
});

describe("resetFilters / 페이지네이션", () => {
  it("resetFilters는 모든 필터를 비우고 1페이지로 돌아간다", () => {
    useStore.setState({ page: 7 });

    useStore.getState().resetFilters();

    const state = useStore.getState();
    expect(state.filters.spent_at_after).toBe("");
    expect(state.filters.category).toEqual([]);
    expect(state.queryFilters).toEqual(state.filters);
    expect(state.page).toBe(1);
  });

  it("resetFilters는 대기 중인 검색어 반영을 취소한다", async () => {
    vi.useFakeTimers();

    useStore.getState().setFilter("search", "커피");
    useStore.getState().resetFilters();
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);

    expect(useStore.getState().queryFilters.search).toBe("");
  });

  it("setPage는 페이지만 바꾼다", () => {
    useStore.getState().setPage(3);

    expect(useStore.getState().page).toBe(3);
  });

  it("setPageSize는 페이지 크기를 바꾸고 1페이지로 돌아간다", () => {
    useStore.setState({ page: 6 });

    useStore.getState().setPageSize(100);

    const state = useStore.getState();
    expect(state.pageSize).toBe(100);
    expect(state.page).toBe(1);
  });
});

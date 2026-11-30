import { CategorySubcategoryMap, Filters, SortDir, SortKey } from "@/types";

/** 오늘이 속한 달의 1일 ("YYYY-MM-01") */
export function getFirstDayOfMonth(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

/** 오늘이 속한 달의 말일 ("YYYY-MM-DD") */
export function getLastDayOfMonth(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const lastDay = new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
}

/** 로컬 날짜를 "YYYY-MM-DD"로 */
function toDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export type DatePreset = "today" | "thisWeek" | "thisMonth" | "lastMonth";

export const DATE_PRESETS: { value: DatePreset; label: string }[] = [
  { value: "today", label: "오늘" },
  { value: "thisWeek", label: "이번 주" },
  { value: "thisMonth", label: "이번 달" },
  { value: "lastMonth", label: "지난 달" },
];

/**
 * 빠른 기간 선택 칩의 시작일/종료일.
 * 이번 주는 월요일~일요일, 이번 달·지난 달은 1일~말일이다.
 */
export function getDatePresetRange(
  preset: DatePreset,
  now: Date = new Date()
): Pick<Filters, "spent_at_after" | "spent_at_before"> {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  switch (preset) {
    case "today": {
      const today = toDateString(now);
      return { spent_at_after: today, spent_at_before: today };
    }
    case "thisWeek": {
      // getDay(): 일=0, 월=1 … 토=6. 월요일까지 거슬러 갈 일수
      const sinceMonday = (now.getDay() + 6) % 7;
      return {
        spent_at_after: toDateString(new Date(y, m, d - sinceMonday)),
        spent_at_before: toDateString(new Date(y, m, d - sinceMonday + 6)),
      };
    }
    case "thisMonth":
      return {
        spent_at_after: getFirstDayOfMonth(now),
        spent_at_before: getLastDayOfMonth(now),
      };
    case "lastMonth": {
      const lastMonth = new Date(y, m - 1, 1);
      return {
        spent_at_after: getFirstDayOfMonth(lastMonth),
        spent_at_before: getLastDayOfMonth(lastMonth),
      };
    }
  }
}

export const DEFAULT_FILTERS: Filters = {
  spent_at_after: "",
  spent_at_before: "",
  category: [],
  sub_category: [],
  payment_method: [],
  amount_min: "",
  amount_max: "",
  search: "",
};

/** 초기 로드용 — 당월 1일 ~ 말일 */
export function getInitialFilters(now: Date = new Date()): Filters {
  return {
    ...DEFAULT_FILTERS,
    spent_at_after: getFirstDayOfMonth(now),
    spent_at_before: getLastDayOfMonth(now),
  };
}

/**
 * 날짜 필터 하나가 바뀌었을 때 반대쪽 날짜를 보정한 새 Filters를 돌려준다.
 * 기간은 여러 달에 걸칠 수 있고, 시작일 > 종료일이 되면 반대쪽을 같은 날로 맞춘다.
 * 날짜 외 필터거나 값이 비어 있으면 그대로 반환한다.
 */
export function applyDateFilter<K extends keyof Filters>(
  filters: Filters,
  key: K,
  value: Filters[K]
): Filters {
  const next = { ...filters, [key]: value };

  if (key === "spent_at_after" && typeof value === "string" && value) {
    if (next.spent_at_before && value > next.spent_at_before) {
      next.spent_at_before = value;
    }
  }

  if (key === "spent_at_before" && typeof value === "string" && value) {
    if (next.spent_at_after && value < next.spent_at_after) {
      next.spent_at_after = value;
    }
  }

  return next;
}

/** 보이는 선택지가 하나 이상 있고, 그 전부가 골라져 있는가. 전체 선택 버튼의 상태를 정한다. */
export function isAllSelected(selected: string[], values: string[]): boolean {
  return values.length > 0 && values.every((v) => selected.includes(v));
}

/**
 * 전체 선택 버튼을 눌렀을 때의 새 선택.
 * 보이는 선택지가 이미 전부 골라져 있으면 그것들을 빼고, 아니면 빠진 것을 채운다.
 * 보이는 선택지 밖의 기존 선택은 건드리지 않는다.
 */
export function toggleAllValues(selected: string[], values: string[]): string[] {
  if (isAllSelected(selected, values)) {
    return selected.filter((v) => !values.includes(v));
  }
  return [...selected, ...values.filter((v) => !selected.includes(v))];
}

/**
 * 대분류 선택을 바꾸면서 소분류도 함께 정리한다.
 * 새 대분류 어디에도 속하지 않는 소분류는 뺀다. 대분류가 하나도 없으면 소분류 칩이
 * 보이지 않으므로 소분류 선택도 모두 비운다(화면에서 풀 수 없는 필터가 남지 않게).
 */
export function applyCategorySelection(
  filters: Filters,
  category: string[],
  categorySubcategoryMap: CategorySubcategoryMap
): Pick<Filters, "category" | "sub_category"> {
  return {
    category,
    sub_category: filters.sub_category.filter((sub) =>
      category.some((cat) => categorySubcategoryMap[cat]?.includes(sub))
    ),
  };
}

/** 필터만 담은 쿼리 파라미터(빈 값은 보내지 않는다). 목록과 차트 집계가 같은 조건을 쓰도록 공유한다. */
export function buildFilterParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.spent_at_after)
    params.set("spent_at_after", filters.spent_at_after);
  if (filters.spent_at_before)
    params.set("spent_at_before", filters.spent_at_before);

  // BaseInFilter: 쉼표로 join해서 전송
  if (filters.category.length)
    params.set("category", filters.category.join(","));
  if (filters.sub_category.length)
    params.set("sub_category", filters.sub_category.join(","));
  if (filters.payment_method.length)
    params.set("payment_method", filters.payment_method.join(","));

  if (filters.amount_min) params.set("amount_min", filters.amount_min);
  if (filters.amount_max) params.set("amount_max", filters.amount_max);
  if (filters.search) params.set("search", filters.search);

  return params;
}

/** 목록 조회용 쿼리스트링: 필터 + 페이지 + 정렬. */
export function buildQueryParams(
  filters: Filters,
  page: number,
  pageSize: number,
  sortKey: SortKey,
  sortDir: SortDir
): string {
  const params = buildFilterParams(filters);
  params.set("page", String(page));
  params.set("page_size", String(pageSize));
  params.set("ordering", sortDir === "desc" ? `-${sortKey}` : sortKey);

  return params.toString();
}

/** 예산 요약 조회용 쿼리스트링. 기준월은 시작일(없으면 오늘)에서 뽑는다. */
export function buildBudgetSummaryParams(
  filters: Filters,
  now: Date = new Date()
): string {
  const params = new URLSearchParams();

  const baseDate = filters.spent_at_after
    ? new Date(filters.spent_at_after)
    : now;
  params.set("year", String(baseDate.getFullYear()));
  params.set("month", String(baseDate.getMonth() + 1));

  if (filters.category.length)
    params.set("category", filters.category.join(","));
  if (filters.sub_category.length)
    params.set("sub_category", filters.sub_category.join(","));
  if (filters.spent_at_after)
    params.set("spent_at_after", filters.spent_at_after);
  if (filters.spent_at_before)
    params.set("spent_at_before", filters.spent_at_before);

  return params.toString();
}

/** 같은 컬럼을 다시 누르면 방향을 뒤집고, 다른 컬럼이면 오름차순부터 시작한다. */
export function nextSortDir(
  currentKey: SortKey,
  currentDir: SortDir,
  key: SortKey
): SortDir {
  if (currentKey !== key) return "asc";
  return currentDir === "asc" ? "desc" : "asc";
}

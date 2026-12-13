import { describe, expect, it } from "vitest";
import {
  DEFAULT_FILTERS,
  applyCategorySelection,
  applyDateFilter,
  buildSummaryParams,
  buildFilterParams,
  buildQueryParams,
  getDatePresetRange,
  getInitialFilters,
  isAllSelected,
  nextSortDir,
  toggleAllValues,
} from "@/lib/expenseFilters";
import { Filters } from "@/types";

const base: Filters = {
  ...DEFAULT_FILTERS,
  spent_at_after: "2026-03-01",
  spent_at_before: "2026-03-31",
};

describe("getInitialFilters", () => {
  it("주어진 날짜가 속한 달의 1일~말일로 채운다", () => {
    const filters = getInitialFilters(new Date(2026, 1, 17)); // 2026-02-17
    expect(filters.spent_at_after).toBe("2026-02-01");
    expect(filters.spent_at_before).toBe("2026-02-28");
    expect(filters.category).toEqual([]);
  });
});

describe("getDatePresetRange", () => {
  const thu = new Date(2026, 10, 12, 23, 30); // 2026-11-12 (목) 23:30

  it("오늘은 시작일과 종료일이 모두 오늘이다", () => {
    expect(getDatePresetRange("today", thu)).toEqual({
      spent_at_after: "2026-11-12",
      spent_at_before: "2026-11-12",
    });
  });

  it("이번 주는 월요일~일요일이다", () => {
    expect(getDatePresetRange("thisWeek", thu)).toEqual({
      spent_at_after: "2026-11-09",
      spent_at_before: "2026-11-15",
    });
  });

  it("일요일의 이번 주는 그 전 월요일부터다", () => {
    expect(getDatePresetRange("thisWeek", new Date(2026, 10, 15))).toEqual({
      spent_at_after: "2026-11-09",
      spent_at_before: "2026-11-15",
    });
  });

  it("이번 주가 달·해를 넘어가도 날짜가 맞다", () => {
    // 2026-12-31 (목) → 12/28(월) ~ 2027-01-03(일)
    expect(getDatePresetRange("thisWeek", new Date(2026, 11, 31))).toEqual({
      spent_at_after: "2026-12-28",
      spent_at_before: "2027-01-03",
    });
  });

  it("이번 달은 초기 필터와 같은 1일~말일이다", () => {
    const initial = getInitialFilters(thu);
    expect(getDatePresetRange("thisMonth", thu)).toEqual({
      spent_at_after: initial.spent_at_after,
      spent_at_before: initial.spent_at_before,
    });
  });

  it("지난 달은 1월이면 작년 12월이다", () => {
    expect(getDatePresetRange("lastMonth", new Date(2027, 0, 20))).toEqual({
      spent_at_after: "2026-12-01",
      spent_at_before: "2026-12-31",
    });
  });

  it("지난 달 말일을 그 달 길이대로 잡는다", () => {
    // 3/31에서 지난 달은 2월(28일)
    expect(getDatePresetRange("lastMonth", new Date(2026, 2, 31))).toEqual({
      spent_at_after: "2026-02-01",
      spent_at_before: "2026-02-28",
    });
  });
});

describe("applyDateFilter", () => {
  it("시작일을 이전 달로 바꿔도 종료일은 그대로 둔다", () => {
    const next = applyDateFilter(base, "spent_at_after", "2025-01-01");
    expect(next.spent_at_after).toBe("2025-01-01");
    expect(next.spent_at_before).toBe("2026-03-31");
  });

  it("시작일이 종료일보다 늦은 달이면 종료일을 시작일로 맞춘다", () => {
    const next = applyDateFilter(base, "spent_at_after", "2026-05-10");
    expect(next.spent_at_after).toBe("2026-05-10");
    expect(next.spent_at_before).toBe("2026-05-10");
  });

  it("같은 달 안에서 시작일이 종료일보다 늦으면 종료일을 시작일로 맞춘다", () => {
    const next = applyDateFilter(
      { ...base, spent_at_before: "2026-03-10" },
      "spent_at_after",
      "2026-03-20"
    );
    expect(next.spent_at_before).toBe("2026-03-20");
  });

  it("종료일을 다음 달 이후로 바꿔도 시작일은 그대로 둔다", () => {
    const next = applyDateFilter(base, "spent_at_before", "2026-08-15");
    expect(next.spent_at_after).toBe("2026-03-01");
    expect(next.spent_at_before).toBe("2026-08-15");
  });

  it("종료일이 시작일보다 이른 달이면 시작일을 종료일로 맞춘다", () => {
    const next = applyDateFilter(base, "spent_at_before", "2026-01-20");
    expect(next.spent_at_after).toBe("2026-01-20");
    expect(next.spent_at_before).toBe("2026-01-20");
  });

  it("날짜가 아닌 필터는 그대로 반영하고 날짜는 건드리지 않는다", () => {
    const next = applyDateFilter(base, "category", ["food", "cafe"]);
    expect(next.category).toEqual(["food", "cafe"]);
    expect(next.spent_at_after).toBe("2026-03-01");
    expect(next.spent_at_before).toBe("2026-03-31");
  });

  it("원본 필터를 변경하지 않는다", () => {
    applyDateFilter(base, "spent_at_after", "2026-05-10");
    expect(base.spent_at_after).toBe("2026-03-01");
    expect(base.spent_at_before).toBe("2026-03-31");
  });
});

describe("buildQueryParams", () => {
  it("빈 값은 쿼리에 넣지 않는다", () => {
    const query = buildQueryParams(DEFAULT_FILTERS, 1, 20, "spent_at", "desc");
    const params = new URLSearchParams(query);
    expect([...params.keys()]).toEqual(["page", "page_size", "ordering"]);
  });

  it("배열 필터는 쉼표로 join한다", () => {
    const query = buildQueryParams(
      { ...base, category: ["food", "cafe"], payment_method: ["card"] },
      2,
      50,
      "amount",
      "asc"
    );
    const params = new URLSearchParams(query);
    expect(params.get("category")).toBe("food,cafe");
    expect(params.get("payment_method")).toBe("card");
    expect(params.get("page")).toBe("2");
    expect(params.get("page_size")).toBe("50");
  });

  it("내림차순은 ordering 앞에 -를 붙인다", () => {
    const asc = new URLSearchParams(
      buildQueryParams(base, 1, 20, "amount", "asc")
    );
    const desc = new URLSearchParams(
      buildQueryParams(base, 1, 20, "amount", "desc")
    );
    expect(asc.get("ordering")).toBe("amount");
    expect(desc.get("ordering")).toBe("-amount");
  });
});

describe("buildSummaryParams", () => {
  it("시작일에서 기준 연/월을 뽑는다", () => {
    const params = new URLSearchParams(buildSummaryParams(base));
    expect(params.get("year")).toBe("2026");
    expect(params.get("month")).toBe("3");
    expect(params.get("spent_at_before")).toBe("2026-03-31");
  });

  it("시작일이 없으면 오늘을 기준으로 한다", () => {
    const params = new URLSearchParams(
      buildSummaryParams(DEFAULT_FILTERS, new Date(2026, 10, 5))
    );
    expect(params.get("year")).toBe("2026");
    expect(params.get("month")).toBe("11");
    expect(params.has("spent_at_after")).toBe(false);
  });

  it("소분류를 고르면 대분류와 함께 보낸다", () => {
    const params = new URLSearchParams(
      buildSummaryParams({
        ...base,
        category: ["ALLOWANCE"],
        sub_category: ["ALLOWANCE_MS", "ALLOWANCE_MK"],
      })
    );
    expect(params.get("category")).toBe("ALLOWANCE");
    expect(params.get("sub_category")).toBe("ALLOWANCE_MS,ALLOWANCE_MK");
  });

  it("결제방식·금액·검색도 목록과 같이 보낸다 (합계가 표·차트와 어긋나지 않게)", () => {
    const filters = {
      ...base,
      payment_method: ["WOORI"],
      amount_min: "1000",
      amount_max: "50000",
      search: "스타벅스",
    };
    const summary = new URLSearchParams(buildSummaryParams(filters));
    const list = buildFilterParams(filters);

    for (const [key, value] of list) {
      expect(summary.get(key)).toBe(value);
    }
    expect(summary.get("payment_method")).toBe("WOORI");
    expect(summary.get("search")).toBe("스타벅스");
  });
});

describe("nextSortDir", () => {
  it("같은 컬럼을 다시 누르면 방향을 뒤집는다", () => {
    expect(nextSortDir("spent_at", "asc", "spent_at")).toBe("desc");
    expect(nextSortDir("spent_at", "desc", "spent_at")).toBe("asc");
  });

  it("다른 컬럼이면 오름차순부터 시작한다", () => {
    expect(nextSortDir("spent_at", "desc", "amount")).toBe("asc");
  });
});


describe("buildFilterParams", () => {
  it("필터만 담고 페이지·정렬은 담지 않는다 (차트 집계와 목록이 공유)", () => {
    const params = buildFilterParams({ ...DEFAULT_FILTERS, category: ["FOOD", "TRANSPORT"], amount_min: "1000" });
    expect(params.get("category")).toBe("FOOD,TRANSPORT");
    expect(params.get("amount_min")).toBe("1000");
    expect(params.has("page")).toBe(false);
    expect(params.has("page_size")).toBe(false);
    expect(params.has("ordering")).toBe(false);
  });

  it("목록 쿼리는 같은 필터에 페이지·정렬을 더한다", () => {
    const filters = { ...DEFAULT_FILTERS, search: "커피" };
    const list = new URLSearchParams(buildQueryParams(filters, 2, 20, "amount", "desc"));
    const only = buildFilterParams(filters);
    for (const [k, v] of only) expect(list.get(k)).toBe(v);
    expect(list.get("ordering")).toBe("-amount");
  });
});

describe("isAllSelected", () => {
  it("보이는 선택지가 전부 골라져 있으면 true", () => {
    expect(isAllSelected(["CARD", "CASH"], ["CASH", "CARD"])).toBe(true);
  });

  it("하나라도 빠지면 false", () => {
    expect(isAllSelected(["CARD"], ["CARD", "CASH"])).toBe(false);
  });

  it("선택지가 없으면 false (빈 목록을 '전부 골랐다'로 보지 않는다)", () => {
    expect(isAllSelected([], [])).toBe(false);
    expect(isAllSelected(["CARD"], [])).toBe(false);
  });
});

describe("toggleAllValues", () => {
  it("일부만 골랐으면 빠진 것을 채운다", () => {
    expect(toggleAllValues(["CASH"], ["CARD", "CASH", "TRANSFER"])).toEqual([
      "CASH",
      "CARD",
      "TRANSFER",
    ]);
  });

  it("아무것도 안 골랐으면 전부 고른다", () => {
    expect(toggleAllValues([], ["CARD", "CASH"])).toEqual(["CARD", "CASH"]);
  });

  it("전부 골라져 있으면 전부 뺀다", () => {
    expect(toggleAllValues(["CARD", "CASH"], ["CARD", "CASH"])).toEqual([]);
  });

  it("보이는 선택지 밖의 기존 선택은 건드리지 않는다", () => {
    expect(toggleAllValues(["CAFE"], ["MEAL", "SNACK"])).toEqual(["CAFE", "MEAL", "SNACK"]);
    expect(toggleAllValues(["CAFE", "MEAL", "SNACK"], ["MEAL", "SNACK"])).toEqual(["CAFE"]);
  });
});

describe("applyCategorySelection", () => {
  const map = {
    FOOD: ["MEAL", "CAFE"],
    TRANSPORT: ["TAXI", "BUS"],
  };

  it("새 대분류에 속하는 소분류만 남긴다", () => {
    const filters = { ...DEFAULT_FILTERS, category: ["FOOD", "TRANSPORT"], sub_category: ["CAFE", "TAXI"] };
    expect(applyCategorySelection(filters, ["FOOD"], map)).toEqual({
      category: ["FOOD"],
      sub_category: ["CAFE"],
    });
  });

  it("대분류를 추가하면 기존 소분류는 그대로 둔다", () => {
    const filters = { ...DEFAULT_FILTERS, category: ["FOOD"], sub_category: ["CAFE"] };
    expect(applyCategorySelection(filters, ["FOOD", "TRANSPORT"], map)).toEqual({
      category: ["FOOD", "TRANSPORT"],
      sub_category: ["CAFE"],
    });
  });

  it("대분류가 하나도 없으면 소분류도 비운다 (화면에서 풀 수 없는 필터가 남지 않게)", () => {
    const filters = { ...DEFAULT_FILTERS, category: ["FOOD"], sub_category: ["CAFE", "MEAL"] };
    expect(applyCategorySelection(filters, [], map)).toEqual({
      category: [],
      sub_category: [],
    });
  });

  it("대분류 전체 해제도 같은 규칙으로 소분류를 비운다", () => {
    const filters = { ...DEFAULT_FILTERS, category: ["FOOD", "TRANSPORT"], sub_category: ["CAFE", "BUS"] };
    const next = toggleAllValues(filters.category, ["FOOD", "TRANSPORT"]);
    expect(applyCategorySelection(filters, next, map)).toEqual({
      category: [],
      sub_category: [],
    });
  });

  it("맵에 없는 대분류는 소분류를 하나도 살리지 않는다", () => {
    const filters = { ...DEFAULT_FILTERS, category: ["FOOD"], sub_category: ["CAFE"] };
    expect(applyCategorySelection(filters, ["UNKNOWN"], map).sub_category).toEqual([]);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createExpense,
  deleteExpenses,
  fetchExpenseBreakdown,
  fetchExpenseSummary,
  fetchExpenses,
} from "@/lib/api/expenses";
import { getInitialFilters } from "@/lib/expenseFilters";

/** 호출 URL을 기록하는 fetch 스텁. 모든 응답은 200 + body. */
function stubFetch(body: unknown = {}) {
  const spy = vi.fn<typeof fetch>(async () => Response.json(body));
  vi.stubGlobal("fetch", spy);
  return spy;
}

function calledParams(spy: ReturnType<typeof stubFetch>) {
  const url = String(spy.mock.calls[0][0]);
  return { path: url.split("?")[0], params: new URLSearchParams(url.split("?")[1] ?? "") };
}

const FILTERS = {
  ...getInitialFilters(new Date(2026, 2, 15)),
  category: ["FOOD"],
  payment_method: ["WOORI"],
  search: "커피",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchExpenses", () => {
  it("필터·페이지·정렬을 쿼리로 실어 보낸다", async () => {
    const spy = stubFetch({ count: 0, next: null, previous: null, results: [] });

    await fetchExpenses({ filters: FILTERS, page: 2, pageSize: 50, sortKey: "amount", sortDir: "desc" });

    const { path, params } = calledParams(spy);
    expect(path).toBe("/api/expenses/expenses/");
    expect(params.get("category")).toBe("FOOD");
    expect(params.get("spent_at_after")).toBe("2026-03-01");
    expect(params.get("page")).toBe("2");
    expect(params.get("page_size")).toBe("50");
    expect(params.get("ordering")).toBe("-amount");
  });
});

describe("fetchExpenseSummary", () => {
  it("목록과 같은 필터에 기준 연/월을 덧붙인다", async () => {
    const spy = stubFetch();

    await fetchExpenseSummary(FILTERS);

    const { path, params } = calledParams(spy);
    expect(path).toBe("/api/expenses/expenses/summary/");
    expect(params.get("payment_method")).toBe("WOORI");
    expect(params.get("search")).toBe("커피");
    expect(params.get("year")).toBe("2026");
    expect(params.get("month")).toBe("3");
  });
});

describe("fetchExpenseBreakdown", () => {
  it("목록과 같은 필터만 보내고 페이지·정렬은 보내지 않는다", async () => {
    const spy = stubFetch({ total: 0, count: 0, by_category: [], by_month: [] });

    await fetchExpenseBreakdown(FILTERS);

    const { path, params } = calledParams(spy);
    expect(path).toBe("/api/expenses/expenses/breakdown/");
    expect(params.get("category")).toBe("FOOD");
    expect(params.get("search")).toBe("커피");
    expect(params.has("page")).toBe(false);
    expect(params.has("ordering")).toBe(false);
  });
});

describe("createExpense", () => {
  it("실패하면 백엔드 오류 본문을 ApiError에 담아 던진다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ amount: ["This field is required."] }, { status: 400 }))
    );

    await expect(
      createExpense({
        spent_at: "2026-03-01",
        category: "FOOD",
        sub_category: "BEVERAGE",
        item: "라떼",
        payment_method: "CASH",
        amount: 0,
        memo: "",
      })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 400,
      body: { amount: ["This field is required."] },
    });
  });
});

describe("deleteExpenses", () => {
  it("id마다 DELETE를 보낸다", async () => {
    const spy = vi.fn<typeof fetch>(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", spy);

    await deleteExpenses([1, 2]);

    expect(spy.mock.calls.map(([url, init]) => [String(url), init?.method])).toEqual([
      ["/api/expenses/expenses/1/", "DELETE"],
      ["/api/expenses/expenses/2/", "DELETE"],
    ]);
  });

  it("일부가 실패해도 나머지는 보내고, 실패한 id를 담아 던진다", async () => {
    const spy = vi.fn<typeof fetch>(async (url) =>
      String(url).endsWith("/2/")
        ? Response.json({ detail: "nope" }, { status: 500 })
        : new Response(null, { status: 204 })
    );
    vi.stubGlobal("fetch", spy);

    await expect(deleteExpenses([1, 2, 3])).rejects.toThrow("1건 삭제 실패 (id: 2)");
    expect(spy).toHaveBeenCalledTimes(3);
  });
});

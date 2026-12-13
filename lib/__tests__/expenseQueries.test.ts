import { describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { expenseKeys } from "@/lib/queries/expenseQueries";
import { getInitialFilters } from "@/lib/expenseFilters";

const filters = getInitialFilters(new Date(2026, 2, 15));
const listKey = expenseKeys.list({ filters, page: 1, pageSize: 20, sortKey: "spent_at", sortDir: "desc" });

/** 목록·요약·차트·선택지 캐시를 채운 QueryClient */
function seededClient() {
  const client = new QueryClient();
  client.setQueryData(listKey, { count: 0, next: null, previous: null, results: [] });
  client.setQueryData(expenseKeys.summary(filters), { total_spent: 0 });
  client.setQueryData(expenseKeys.breakdown(filters), { total: 0 });
  client.setQueryData(expenseKeys.options, { categories: [] });
  return client;
}

const invalidated = (client: QueryClient, key: readonly unknown[]) =>
  client.getQueryState(key)?.isInvalidated;

describe("expenseKeys", () => {
  it("지출이 바뀌면 목록·요약·차트를 한 번에 무효화하고, 선택지는 건드리지 않는다", async () => {
    const client = seededClient();

    await client.invalidateQueries({ queryKey: expenseKeys.all });

    expect(invalidated(client, listKey)).toBe(true);
    expect(invalidated(client, expenseKeys.summary(filters))).toBe(true);
    expect(invalidated(client, expenseKeys.breakdown(filters))).toBe(true);
    expect(invalidated(client, expenseKeys.options)).toBe(false);
  });

  it("예산이 바뀌면 요약만 무효화한다 (목록·차트는 예산과 무관)", async () => {
    const client = seededClient();

    await client.invalidateQueries({ queryKey: expenseKeys.summaries() });

    expect(invalidated(client, expenseKeys.summary(filters))).toBe(true);
    expect(invalidated(client, listKey)).toBe(false);
    expect(invalidated(client, expenseKeys.breakdown(filters))).toBe(false);
  });

  it("필터·페이지·정렬이 다르면 다른 키다 (늦게 온 옛 응답이 새 결과를 덮지 않는다)", () => {
    const other = expenseKeys.list({ filters, page: 2, pageSize: 20, sortKey: "spent_at", sortDir: "desc" });
    const client = seededClient();

    expect(client.getQueryData(other)).toBeUndefined();
    expect(client.getQueryData(listKey)).toBeDefined();
  });
});

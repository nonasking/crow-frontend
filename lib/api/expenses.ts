import {
  BudgetSummary,
  Expense,
  ExpenseBreakdown,
  ExpenseCreatePayload,
  ExpenseListResponse,
  ExpenseOptions,
  ExpenseUpdatePayload,
  Filters,
  SortDir,
  SortKey,
} from "@/types";
import { apiFetch } from "@/lib/api/client";
import { buildFilterParams, buildQueryParams, buildSummaryParams } from "@/lib/expenseFilters";

/** 목록 조회 조건: 필터 + 페이지 + 정렬 */
export type ExpenseListParams = {
  filters: Filters;
  page: number;
  pageSize: number;
  sortKey: SortKey;
  sortDir: SortDir;
};

export function fetchExpenses({
  filters,
  page,
  pageSize,
  sortKey,
  sortDir,
}: ExpenseListParams): Promise<ExpenseListResponse> {
  const query = buildQueryParams(filters, page, pageSize, sortKey, sortDir);
  return apiFetch(`/api/expenses/expenses/?${query}`);
}

/** 상단 합계·예산 카드. 합계는 목록과 같은 필터로 센다. */
export function fetchExpenseSummary(filters: Filters, now?: Date): Promise<BudgetSummary> {
  return apiFetch(`/api/expenses/expenses/summary/?${buildSummaryParams(filters, now)}`);
}

/** 차트 집계: 현재 페이지가 아니라 필터에 맞는 전체 지출. 페이지·정렬은 보내지 않는다. */
export function fetchExpenseBreakdown(filters: Filters): Promise<ExpenseBreakdown> {
  return apiFetch(`/api/expenses/expenses/breakdown/?${buildFilterParams(filters)}`);
}

export function fetchExpenseOptions(): Promise<ExpenseOptions> {
  return apiFetch("/api/expenses/expenses/options/");
}

export function createExpense(payload: ExpenseCreatePayload): Promise<Expense> {
  return apiFetch("/api/expenses/expenses/", { method: "POST", body: payload });
}

export function updateExpense(id: number, payload: ExpenseUpdatePayload): Promise<Expense> {
  return apiFetch(`/api/expenses/expenses/${id}/`, { method: "PATCH", body: payload });
}

/** 여러 건 삭제. 일부가 실패해도 나머지는 지우고, 실패한 id를 담아 던진다. */
export async function deleteExpenses(ids: number[]): Promise<void> {
  const results = await Promise.allSettled(
    ids.map((id) => apiFetch(`/api/expenses/expenses/${id}/`, { method: "DELETE" }))
  );
  const failed = ids.filter((_, i) => results[i].status === "rejected");
  if (failed.length) {
    throw new Error(`${failed.length}건 삭제 실패 (id: ${failed.join(", ")})`);
  }
}

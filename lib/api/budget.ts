import { Budget, BudgetCreatePayload, BudgetUpdatePayload, BudgetListResponse, BudgetFilters } from "@/types";
import { apiFetch } from "@/lib/api/client";

export function fetchBudgets(filters: BudgetFilters): Promise<BudgetListResponse> {
  const params = new URLSearchParams();
  params.set("year", String(filters.year));
  params.set("month", String(filters.month));
  if (filters.category) params.set("category", filters.category);
  if (filters.sub_category) params.set("sub_category", filters.sub_category);
  if (filters.ordering) params.set("ordering", filters.ordering);
  params.set("page", String(filters.page ?? 1));
  params.set("page_size", String(filters.page_size ?? 20));

  return apiFetch(`/api/expenses/budget/?${params.toString()}`);
}

export function createBudget(payload: BudgetCreatePayload): Promise<Budget> {
  return apiFetch("/api/expenses/budget/", { method: "POST", body: payload });
}

export function updateBudget(id: number, payload: BudgetUpdatePayload): Promise<Budget> {
  return apiFetch(`/api/expenses/budget/${id}/`, { method: "PATCH", body: payload });
}

export function deleteBudget(id: number): Promise<void> {
  return apiFetch(`/api/expenses/budget/${id}/`, { method: "DELETE" });
}

export function fetchExpenseOptions(): Promise<{
  categories: { value: string; label: string }[];
  sub_categories: { value: string; label: string }[];
  payment_methods: { value: string; label: string }[];
  category_subcategory_map: Record<string, string[]>;
}> {
  return apiFetch("/api/expenses/expenses/options/");
}

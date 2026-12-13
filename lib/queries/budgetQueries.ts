import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
} from "@/lib/api/budget";
import { expenseKeys } from "@/lib/queries/expenseQueries";
import { BudgetCreatePayload, BudgetUpdatePayload } from "@/types";

export function useBudgets(year: number, month: number, page: number = 1, ordering?: string) {
  return useQuery({
    queryKey: ["budgets", year, month, page, ordering],
    queryFn: () => fetchBudgets({ year, month, page, page_size: 20, ordering }),
  });
}

export function useBudgetMutations(year: number, month: number) {
  const queryClient = useQueryClient();

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["budgets", year, month] }),
      // 지출 화면 상단 카드의 예산·일할 예산도 예산에서 나온다.
      queryClient.invalidateQueries({ queryKey: expenseKeys.summaries() }),
    ]);

  const create = useMutation({
    mutationFn: (payload: BudgetCreatePayload) => createBudget(payload),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: BudgetUpdatePayload }) =>
      updateBudget(id, payload),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (ids: number[]) => Promise.all(ids.map(deleteBudget)),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}

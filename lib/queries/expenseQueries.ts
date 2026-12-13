import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ExpenseListParams,
  createExpense,
  deleteExpenses,
  fetchExpenseBreakdown,
  fetchExpenseOptions,
  fetchExpenseSummary,
  fetchExpenses,
  updateExpense,
} from "@/lib/api/expenses";
import { useStore } from "@/store/useStore";
import { CategorySubcategoryMap, ExpenseUpdatePayload, Filters, OptionItem } from "@/types";

/** 목록·요약·차트는 모두 ["expenses"] 아래에 두어, 지출이 바뀌면 한 번에 무효화한다. */
export const expenseKeys = {
  all: ["expenses"] as const,
  list: (params: ExpenseListParams) => [...expenseKeys.all, "list", params] as const,
  summary: (filters: Filters) => [...expenseKeys.all, "summary", filters] as const,
  summaries: () => [...expenseKeys.all, "summary"] as const,
  breakdown: (filters: Filters) => [...expenseKeys.all, "breakdown", filters] as const,
  options: ["expense-options"] as const,
};

/** 지출 목록 (현재 필터·페이지·정렬) */
export function useExpenseList() {
  const filters = useStore((s) => s.queryFilters);
  const page = useStore((s) => s.page);
  const pageSize = useStore((s) => s.pageSize);
  const sortKey = useStore((s) => s.sortKey);
  const sortDir = useStore((s) => s.sortDir);
  const params: ExpenseListParams = { filters, page, pageSize, sortKey, sortDir };

  return useQuery({
    queryKey: expenseKeys.list(params),
    queryFn: () => fetchExpenses(params),
  });
}

/** 상단 합계·예산 카드. 필터를 바꾸는 동안에는 이전 값을 그대로 보여 준다. */
export function useExpenseSummary() {
  const filters = useStore((s) => s.queryFilters);
  return useQuery({
    queryKey: expenseKeys.summary(filters),
    queryFn: () => fetchExpenseSummary(filters),
    placeholderData: keepPreviousData,
  });
}

/** 차트 집계: 현재 페이지가 아니라 필터에 맞는 전체 지출. 실패하면 isError로 알린다. */
export function useExpenseBreakdown() {
  const filters = useStore((s) => s.queryFilters);
  return useQuery({
    queryKey: expenseKeys.breakdown(filters),
    queryFn: () => fetchExpenseBreakdown(filters),
    placeholderData: keepPreviousData,
  });
}

/** 분류·결제방식 선택지. 서버 enum이라 세션 동안 다시 읽지 않는다. */
export function useExpenseOptions() {
  return useQuery({
    queryKey: expenseKeys.options,
    queryFn: fetchExpenseOptions,
    staleTime: Infinity,
  });
}

const NO_OPTIONS: OptionItem[] = [];
const NO_MAP: CategorySubcategoryMap = {};

/** 선택지 목록. 불러오기 전에는 빈 목록이다. */
export function useOptionLists() {
  const { data } = useExpenseOptions();
  return {
    categoryOptions: data?.categories ?? NO_OPTIONS,
    subCategoryOptions: data?.sub_categories ?? NO_OPTIONS,
    paymentMethodOptions: data?.payment_methods ?? NO_OPTIONS,
    categorySubcategoryMap: data?.category_subcategory_map ?? NO_MAP,
  };
}

/**
 * 지출 생성·수정·삭제. 끝나면 목록·요약·차트를 다시 읽는다.
 * 무효화 promise를 돌려주므로 mutateAsync는 재조회가 끝난 뒤에 풀린다(모달은 갱신된 표 위에서 닫힌다).
 */
export function useExpenseMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: expenseKeys.all });

  const create = useMutation({ mutationFn: createExpense, onSuccess: invalidate });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ExpenseUpdatePayload }) =>
      updateExpense(id, payload),
    onSuccess: invalidate,
  });

  // 일부만 실패해도 지워진 건은 반영되도록 성공·실패 모두 다시 읽는다.
  const remove = useMutation({ mutationFn: deleteExpenses, onSettled: invalidate });

  return { create, update, remove };
}

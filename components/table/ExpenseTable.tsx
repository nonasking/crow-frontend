"use client";

import { useState } from "react";
import { useStore } from "@/store/useStore";
import { useExpenseList, useExpenseMutations, useOptionLists } from "@/lib/queries/expenseQueries";
import { Expense, SortKey } from "@/types";
import ExpenseFormModal from "@/components/table/ExpenseFormModal";
import DeleteToast from "@/components/table/DeleteToast";
import Pagination from "@/components/common/Pagination";
import { SelectBox, useRowSelection } from "@/components/common/RowSelection";

const COLUMNS: { key: SortKey; label: string; align?: "right" }[] = [
  { key: "spent_at", label: "날짜" },
  { key: "category", label: "대분류" },
  { key: "sub_category", label: "소분류" },
  { key: "item", label: "항목" },
  { key: "payment_method", label: "결제방식" },
  { key: "amount", label: "금액", align: "right" },
  { key: "memo", label: "비고" },
];

export default function ExpenseTable() {
  const { page, pageSize, sortKey, sortDir, setSort, setPage } = useStore();
  const { data } = useExpenseList();
  const { remove } = useExpenseMutations();
  const { categoryOptions, subCategoryOptions } = useOptionLists();
  const expenses = data?.results ?? [];
  const totalCount = data?.count ?? 0;

  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const selection = useRowSelection(expenses.map((e) => e.id));

  const categoryLabel = (value: string) =>
    categoryOptions.find((o) => o.value === value)?.label ?? value;
  const subCategoryLabel = (value: string) =>
    subCategoryOptions.find((o) => o.value === value)?.label ?? value;

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const rangeStart = ((page - 1) * pageSize + 1).toLocaleString();
  const rangeEnd = Math.min(page * pageSize, totalCount).toLocaleString();

  const handleDelete = async () => {
    await remove.mutateAsync(Array.from(selection.selected));
  };

  return (
    <>
      <div className="flex flex-col h-full">
        {/* 추가 버튼 */}
        <div className="flex justify-end px-4 py-2 border-b border-[#1a1a1e] flex-shrink-0">
          <button
            onClick={() => setShowCreateModal(true)}
            className="text-[9px] font-mono px-3 py-1.5 border border-[#c9a96e40] text-[#c9a96e] hover:bg-[#c9a96e10] tracking-widest uppercase transition-colors"
          >
            + 추가
          </button>
        </div>

        <div className="overflow-auto flex-1">
          <table className="w-full text-xs border-collapse min-w-[800px]">
            <thead className="sticky top-0 bg-[#0e0e10] z-10">
              <tr>
                {/* 전체 선택 체크박스 */}
                <th className="px-4 py-3 border-b border-[#1a1a1e] w-8">
                  <button onClick={selection.toggleAll} className="block" aria-label="전체 선택">
                    <SelectBox checked={selection.allSelected} />
                  </button>
                </th>
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    onClick={() => setSort(col.key)}
                    className={`px-4 py-3 border-b border-[#1a1a1e] font-normal text-[9px] tracking-widest uppercase cursor-pointer select-none transition-colors font-mono whitespace-nowrap ${
                      col.align === "right" ? "text-right" : "text-left"
                    } ${
                      sortKey === col.key
                        ? "text-[#c9a96e]"
                        : "text-[#c0bbb4] hover:text-[#555]"
                    }`}
                  >
                    {col.label}
                    {sortKey === col.key && (
                      <span className="ml-1 opacity-60">
                        {sortDir === "asc" ? "↑" : "↓"}
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {expenses.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="text-center py-24 text-[#222] text-[10px] tracking-widest font-mono"
                  >
                    조건에 맞는 데이터가 없습니다
                  </td>
                </tr>
              ) : (
                expenses.map((e) => {
                  const isSelected = selection.selected.has(e.id);
                  return (
                    <tr
                      key={e.id}
                      onClick={() => setEditingExpense(e)}
                      className={`border-b border-[#111] transition-colors group cursor-pointer ${
                        isSelected
                          ? "bg-[#c9a96e08] hover:bg-[#c9a96e10]"
                          : "hover:bg-[#141418]"
                      }`}
                    >
                      <td
                        className="px-4 py-2.5 w-8"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          selection.toggle(e.id);
                        }}
                      >
                        <SelectBox checked={isSelected} />
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#444] tabular-nums whitespace-nowrap">
                        {e.spent_at}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="font-mono text-[10px] text-[#666] border border-[#222] px-1.5 py-0.5">
                          {categoryLabel(e.category)}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#444]">
                        {subCategoryLabel(e.sub_category)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#e0ddd8] group-hover:text-[#e8e4dc] transition-colors">
                        {e.item}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#3a3a3e]">
                        {e.payment_method}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                        <span className="text-[#e8e4dc]">{e.amount.toLocaleString()}</span>
                        <span className="text-[#2a2a2e] ml-0.5">원</span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#c0bbb4] max-w-[180px] truncate">
                        {e.memo || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          summary={`${rangeStart}–${rangeEnd} / ${totalCount.toLocaleString()}건`}
        />
      </div>

      {editingExpense && (
        <ExpenseFormModal
          mode="edit"
          expense={editingExpense}
          onClose={() => setEditingExpense(null)}
        />
      )}

      {showCreateModal && (
        <ExpenseFormModal
          mode="create"
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {selection.selected.size > 0 && (
        <DeleteToast
          selectedCount={selection.selected.size}
          onDelete={handleDelete}
          onDismiss={selection.clear}
        />
      )}
    </>
  );
}
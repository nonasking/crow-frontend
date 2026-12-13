"use client";

import { ReactNode } from "react";
import {
  DATE_PRESETS,
  applyCategorySelection,
  getDatePresetRange,
  isAllSelected,
  toggleAllValues,
} from "@/lib/expenseFilters";
import { useStore } from "@/store/useStore";
import { useOptionLists } from "@/lib/queries/expenseQueries";
import { OptionItem } from "@/types";

function Chip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`text-[10px] px-2 py-1 border transition-all font-mono ${
        active
          ? "border-[#c9a96e] text-[#c9a96e] bg-[#c9a96e10]"
          : "border-[#222] text-[#444] hover:border-[#3a3a3e] hover:text-[#666]"
      }`}
    >
      {label}
    </button>
  );
}

function Section({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between text-[9px] tracking-widest uppercase text-[#c0bbb4] font-mono pt-4 pb-2 border-t border-[#1a1a1e] mt-2">
      <span>{title}</span>
      {action}
    </div>
  );
}

/** 섹션 제목 오른쪽의 전체 선택/해제 토글. 고를 칩이 없으면 그리지 않는다. */
function SelectAllButton({
  options,
  selected,
  onToggle,
}: {
  options: OptionItem[];
  selected: string[];
  onToggle: (values: string[]) => void;
}) {
  if (options.length === 0) return null;
  const values = options.map((opt) => opt.value);
  return (
    <button
      onClick={() => onToggle(values)}
      className="text-[#666] hover:text-[#c9a96e] transition-colors"
    >
      {isAllSelected(selected, values) ? "전체 해제" : "전체 선택"}
    </button>
  );
}

export default function FilterPanel() {
  const { filters, setFilter, setFilters, resetFilters } = useStore();
  const { categoryOptions, subCategoryOptions, paymentMethodOptions, categorySubcategoryMap } =
    useOptionLists();

  const toggleMulti = (
    key: "sub_category" | "payment_method",
    val: string
  ) => {
    const curr = filters[key];
    setFilter(key, curr.includes(val) ? curr.filter((v) => v !== val) : [...curr, val]);
  };

  const toggleAll = (
    key: "sub_category" | "payment_method",
    values: string[]
  ) => {
    setFilter(key, toggleAllValues(filters[key], values));
  };

  // 대분류가 바뀌면 새 대분류에 속하는 소분류만 남긴다 (대분류가 없으면 소분류도 비움)
  const selectCategories = (next: string[]) => {
    setFilters(applyCategorySelection(filters, next, categorySubcategoryMap));
  };

  const toggleCategory = (val: string) => {
    const curr = filters.category;
    selectCategories(curr.includes(val) ? curr.filter((v) => v !== val) : [...curr, val]);
  };

  const visibleSubCategories = filters.category.length
  ? subCategoryOptions.filter((opt) =>
      filters.category.some((cat) =>
        categorySubcategoryMap[cat]?.includes(opt.value)
      )
    )
  : []; // ← 대분류 미선택 시 빈 배열

  const activeCount = [
    filters.spent_at_after || filters.spent_at_before,
    filters.category.length,
    filters.sub_category.length,
    filters.payment_method.length,
    filters.amount_min || filters.amount_max,
    filters.search,
  ].filter(Boolean).length;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 py-4 flex items-center justify-between border-b border-[#1a1a1e] flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[9px] tracking-widest uppercase text-[#444] font-mono">필터</span>
          {activeCount > 0 && (
            <span className="text-[9px] px-1.5 py-0.5 bg-[#c9a96e20] text-[#c9a96e] font-mono border border-[#c9a96e40]">
              {activeCount}
            </span>
          )}
        </div>
        <button
          onClick={resetFilters}
          className="text-[9px] tracking-widest uppercase text-[#c0bbb4] hover:text-[#c9a96e] font-mono transition-colors"
        >
          초기화
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-2 space-y-0.5">
        {/* Date */}
        <Section title="날짜" />
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="text-[9px] text-[#c0bbb4] font-mono block mb-1">시작일</label>
            <input
              type="date"
              value={filters.spent_at_after}
              onChange={(e) => setFilter("spent_at_after", e.target.value)}
              className="w-full bg-transparent border border-[#222] text-[#888] text-[10px] px-2 py-1.5 font-mono focus:outline-none focus:border-[#444]"
            />
          </div>
          <div className="flex-1">
            <label className="text-[9px] text-[#c0bbb4] font-mono block mb-1">종료일</label>
            <input
              type="date"
              value={filters.spent_at_before}
              onChange={(e) => setFilter("spent_at_before", e.target.value)}
              className="w-full bg-transparent border border-[#222] text-[#888] text-[10px] px-2 py-1.5 font-mono focus:outline-none focus:border-[#444]"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-2">
          {DATE_PRESETS.map((preset) => {
            const range = getDatePresetRange(preset.value);
            return (
              <Chip
                key={preset.value}
                label={preset.label}
                active={
                  filters.spent_at_after === range.spent_at_after &&
                  filters.spent_at_before === range.spent_at_before
                }
                onClick={() => setFilters(range)}
              />
            );
          })}
        </div>

        {/* Categories */}
        <Section
          title="대분류"
          action={
            <SelectAllButton
              options={categoryOptions}
              selected={filters.category}
              onToggle={(values) => selectCategories(toggleAllValues(filters.category, values))}
            />
          }
        />
        <div className="flex flex-wrap gap-1.5">
          {categoryOptions.map((opt) => (
            <Chip
              key={opt.value}
              label={opt.label}
              active={filters.category.includes(opt.value)}
              onClick={() => toggleCategory(opt.value)}  // toggleMulti → toggleCategory
            />
          ))}
        </div>

        {/* Sub Categories */}
        <Section
          title="소분류"
          action={
            <SelectAllButton
              options={visibleSubCategories}
              selected={filters.sub_category}
              onToggle={(values) => toggleAll("sub_category", values)}
            />
          }
        />
        <div className="flex flex-wrap gap-1.5">
          {visibleSubCategories.length === 0 ? (
            <span className="text-[9px] text-[#2a2a2e] font-mono">
              대분류를 먼저 선택하세요
            </span>
          ) : (
            visibleSubCategories.map((opt) => (
              <Chip
                key={opt.value}
                label={opt.label}
                active={filters.sub_category.includes(opt.value)}
                onClick={() => toggleMulti("sub_category", opt.value)}
              />
            ))
          )}
        </div>

        {/* Payment methods */}
        <Section
          title="결제방식"
          action={
            <SelectAllButton
              options={paymentMethodOptions}
              selected={filters.payment_method}
              onToggle={(values) => toggleAll("payment_method", values)}
            />
          }
        />
        <div className="flex flex-wrap gap-1.5">
          {paymentMethodOptions.map((opt) => (
            <Chip
              key={opt.value}
              label={opt.label}
              active={filters.payment_method.includes(opt.value)}
              onClick={() => toggleMulti("payment_method", opt.value)}
            />
          ))}
        </div>

        {/* Amount */}
        <Section title="금액 범위" />
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="최소"
            value={filters.amount_min}
            onChange={(e) => setFilter("amount_min", e.target.value)}
            className="w-full bg-transparent border border-[#222] text-[#888] text-[10px] px-2 py-1.5 font-mono focus:outline-none focus:border-[#444] placeholder-[#2a2a2e]"
          />
          <input
            type="number"
            placeholder="최대"
            value={filters.amount_max}
            onChange={(e) => setFilter("amount_max", e.target.value)}
            className="w-full bg-transparent border border-[#222] text-[#888] text-[10px] px-2 py-1.5 font-mono focus:outline-none focus:border-[#444] placeholder-[#2a2a2e]"
          />
        </div>

        {/* Search */}
        <Section title="검색 (항목 / 비고)" />
        <input
          type="text"
          placeholder="검색어..."
          value={filters.search}
          onChange={(e) => setFilter("search", e.target.value)}
          className="w-full bg-transparent border border-[#222] text-[#888] text-[10px] px-2 py-1.5 font-mono focus:outline-none focus:border-[#444] placeholder-[#2a2a2e]"
        />

        <div className="h-8" />
      </div>
    </div>
  );
}
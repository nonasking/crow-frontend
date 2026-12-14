import { useState } from "react";

/**
 * 표의 행 선택 상태.
 * 전체 선택 여부는 지금 보이는 행이 모두 골라졌는지로 정한다
 * (다른 페이지에서 고른 개수가 우연히 같아도 체크로 보이지 않게).
 */
export function useRowSelection(rowIds: number[]) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const allSelected = rowIds.length > 0 && rowIds.every((id) => selected.has(id));

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rowIds));

  const clear = () => setSelected(new Set());

  return { selected, allSelected, toggle, toggleAll, clear };
}

/** 선택 체크박스 모양. 클릭은 감싸는 요소가 처리한다. */
export function SelectBox({ checked }: { checked: boolean }) {
  return (
    <span
      className={`w-3.5 h-3.5 border flex items-center justify-center transition-colors ${
        checked ? "border-[#555] bg-[#555]" : "border-[#333] bg-transparent hover:border-[#555]"
      }`}
    >
      {checked && <span className="text-[#0e0e10] text-[8px] leading-none">✓</span>}
    </span>
  );
}

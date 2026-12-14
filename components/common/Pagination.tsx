import { ReactNode } from "react";

type Props = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** 왼쪽에 보여 줄 건수 요약 */
  summary: ReactNode;
};

const buttonClass = (padding: "px-2" | "px-3") =>
  `text-[9px] font-mono ${padding} py-1 border border-[#1a1a1e] text-[#c0bbb4] hover:border-[#2a2a2e] hover:text-[#555] disabled:opacity-20 disabled:cursor-not-allowed transition-colors`;

/** 표 아래 페이지 이동 바: « PREV n / N NEXT » */
export default function Pagination({ page, totalPages, onPageChange, summary }: Props) {
  const isFirst = page === 1;
  const isLast = page === totalPages;

  return (
    <div className="flex items-center justify-between border-t border-[#1a1a1e] px-4 py-3 flex-shrink-0">
      <span className="text-[9px] font-mono text-[#c0bbb4] tabular-nums">{summary}</span>
      <div className="flex items-center gap-1">
        <button onClick={() => onPageChange(1)} disabled={isFirst} className={buttonClass("px-2")}>
          «
        </button>
        <button onClick={() => onPageChange(page - 1)} disabled={isFirst} className={buttonClass("px-3")}>
          PREV
        </button>
        <span className="text-[9px] font-mono text-[#c0bbb4] tabular-nums px-3">
          {page} / {totalPages}
        </span>
        <button onClick={() => onPageChange(page + 1)} disabled={isLast} className={buttonClass("px-3")}>
          NEXT
        </button>
        <button onClick={() => onPageChange(totalPages)} disabled={isLast} className={buttonClass("px-2")}>
          »
        </button>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import AppHeader from "@/components/layout/AppHeader";
import BudgetStatsCards from "@/components/budget/BudgetStatsCards";
import BudgetTable from "@/components/budget/BudgetTable";

export default function BudgetPageClient() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const currentYear = now.getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 3 + i);

  const selectClass =
    "text-[9px] font-mono bg-transparent border border-[#1a1a1e] text-[#c0bbb4] px-2 py-1 focus:outline-none";

  return (
    <div className="min-h-screen bg-[#0e0e10] text-[#e8e4dc] flex flex-col">
      <AppHeader
        actions={
          <>
            {/* 연도/월 드롭다운 */}
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className={selectClass}
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}년
                </option>
              ))}
            </select>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className={selectClass}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {m}월
                </option>
              ))}
            </select>
          </>
        }
      />

      {/* Stats bar */}
      <div className="flex-shrink-0">
        <BudgetStatsCards year={year} month={month} />
      </div>

      {/* Main content */}
      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <BudgetTable year={year} month={month} />
      </main>
    </div>
  );
}

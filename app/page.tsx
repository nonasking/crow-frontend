"use client";

import { useState } from "react";
import { useExpenseList } from "@/lib/queries/expenseQueries";
import AppHeader, { tabClass } from "@/components/layout/AppHeader";
import LoadingIndicator from "@/components/common/LoadingIndicator";
import FilterPanel from "@/components/filters/FilterPanel";
import ExpenseTable from "@/components/table/ExpenseTable";
import StatsCards from "@/components/ui/StatsCards";
import CategoryPieChart from "@/components/charts/CategoryPieChart";
import MonthlyBarChart from "@/components/charts/MonthlyBarChart";

const VIEWS = [
  { value: "table", label: "표" },
  { value: "charts", label: "차트" },
] as const;

export default function Home() {
  // 목록·요약·차트·선택지는 각 컴포넌트의 쿼리가 알아서 불러온다. 여기서는 목록 상태만 본다.
  const { isPending: loading, error } = useExpenseList();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [view, setView] = useState<(typeof VIEWS)[number]["value"]>("table");

  return (
    <div className="min-h-screen bg-[#0e0e10] text-[#e8e4dc] flex flex-col">
      <AppHeader
        leading={
          <button
            onClick={() => setSidebarOpen((p) => !p)}
            className="text-[#c0bbb4] hover:text-[#666] transition-colors font-mono text-sm"
            title="필터 토글"
          >
            ☰
          </button>
        }
        actions={
          <div className="flex items-center gap-1">
            {VIEWS.map((v) => (
              <button key={v.value} onClick={() => setView(v.value)} className={tabClass(view === v.value)}>
                {v.label}
              </button>
            ))}
          </div>
        }
      />

      {/* Stats bar */}
      <div className="flex-shrink-0">
        <StatsCards />
      </div>

      {/* Body */}
      <div className="flex flex-1 min-h-0">
        {/* Sidebar */}
        {sidebarOpen && (
          <aside className="w-64 flex-shrink-0 border-r border-[#1a1a1e] overflow-hidden flex flex-col">
            <FilterPanel />
          </aside>
        )}

        {/* Main content */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <LoadingIndicator label="Loading" />
            </div>
          ) : error ? (
            <div className="flex-1 flex items-center justify-center text-[#553333] text-xs font-mono">
              백엔드 연결 오류: {error.message}
            </div>
          ) : view === "table" ? (
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              <ExpenseTable />
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-auto p-6">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-px bg-[#1a1a1e] h-full min-h-[600px]">
                <div className="bg-[#0e0e10] p-6 flex flex-col min-h-[300px]">
                  <CategoryPieChart />
                </div>
                <div className="bg-[#0e0e10] p-6 flex flex-col min-h-[300px]">
                  <MonthlyBarChart />
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

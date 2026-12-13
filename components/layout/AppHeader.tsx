"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";

/** 헤더의 탭 모양 링크·버튼 (화면 이동 탭, 표/차트 전환) */
export function tabClass(active: boolean) {
  return `text-[9px] font-mono px-3 py-1.5 border tracking-widest uppercase transition-all ${
    active
      ? "border-[#c9a96e] text-[#c9a96e]"
      : "border-[#1a1a1e] text-[#c0bbb4] hover:border-[#2a2a2e] hover:text-[#555]"
  }`;
}

const NAV = [
  { href: "/", label: "EXPENSE" },
  { href: "/budget", label: "BUDGET" },
];

type Props = {
  /** 로고 왼쪽 (지출 화면의 필터 토글) */
  leading?: ReactNode;
  /** 사용자 정보 왼쪽 (표/차트 전환, 연·월 선택 등) */
  actions?: ReactNode;
};

/** 모든 화면 공통 상단 바: 로고, 화면 탭, 화면별 동작, 사용자, 로그아웃 */
export default function AppHeader({ leading, actions }: Props) {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <header className="flex-shrink-0 border-b border-[#1a1a1e] flex items-center justify-between px-6 h-12">
      <div className="flex items-center gap-4">
        {leading}
        <span className="font-serif text-base text-[#e0ddd8] tracking-wide">
          ACCOUNT BOOK
        </span>
        <div className="flex items-center gap-1">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className={tabClass(pathname === item.href)}>
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {actions}

        {/* 구분선 + 유저 정보 + 로그아웃 */}
        <div className="h-4 w-px bg-[#2a2a2e]" />
        {user && (
          <span className="text-[9px] font-mono text-[#555] tracking-widest hidden sm:block">
            {user.username}
          </span>
        )}
        <button
          onClick={handleLogout}
          className="text-[9px] font-mono text-[#c0bbb4] hover:text-[#c9a96e] tracking-widest uppercase transition-colors"
        >
          Logout
        </button>
      </div>
    </header>
  );
}

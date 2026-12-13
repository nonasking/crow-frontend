/** 금색 막대 세 개가 깜빡이는 로딩 표시 */
export default function LoadingIndicator({ label }: { label?: string }) {
  return (
    <div className="text-center">
      {label && (
        <div className="text-[#222] text-[9px] font-mono tracking-widest uppercase mb-4">
          {label}
        </div>
      )}
      <div className="flex gap-1 justify-center">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-1 h-4 bg-[#c9a96e] opacity-40 animate-pulse"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

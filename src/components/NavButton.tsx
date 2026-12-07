import type { ReactNode } from "react";

type Props = {
  icon: ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
};

export function NavButton({ icon, label, isActive, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={`flex items-center gap-1.5 px-3 lg:px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-current cursor-pointer ${
        isActive
          ? "bg-black text-white dark:bg-white dark:text-black"
          : "bg-white text-black hover:bg-black hover:text-white dark:bg-black dark:text-white dark:hover:bg-white dark:hover:text-black"
      }`}
    >
      <span className="shrink-0">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

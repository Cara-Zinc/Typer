import type { ReactNode } from "react";

type Props = {
  icon?: ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
};

export function NavButton({ icon, label, isActive, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-current={isActive ? "page" : undefined}
      className={`app-nav-button ${isActive ? "is-active" : ""}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="app-nav-label min-w-0 truncate">{label}</span>
    </button>
  );
}

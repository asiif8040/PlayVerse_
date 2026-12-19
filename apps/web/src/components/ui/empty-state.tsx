import * as React from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E7E5E4] bg-[#FAFAF9] px-6 py-12 text-center",
        className
      )}
    >
      {icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#F7F7F5] border border-[#E7E5E4] text-[#737373]">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[#171717]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[#737373]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

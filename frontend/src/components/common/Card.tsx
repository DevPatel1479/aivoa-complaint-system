import type{ ReactNode } from "react";
import { cn } from "../../utils/helpers";

interface CardProps {
  children: ReactNode;
  className?: string;
}

export default function Card({
  children,
  className,
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-white shadow-card p-6",
        className
      )}
    >
      {children}
    </div>
  );
}
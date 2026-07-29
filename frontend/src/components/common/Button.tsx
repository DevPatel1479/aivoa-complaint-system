import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../utils/helpers";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
}

export default function Button({
  variant = "primary",
  className,
  ...props
}: Props) {
  return (
    <button
      {...props}
      className={cn(
        "rounded-xl px-5 py-3 font-medium transition-all duration-200",
        variant === "primary"
          ? "bg-primary text-white hover:opacity-90"
          : "border border-border bg-white hover:bg-gray-50",
        className
      )}
    />
  );
}
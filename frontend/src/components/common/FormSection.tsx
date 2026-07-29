import type { ReactNode } from "react";

interface Props {
  title: string;
  children: ReactNode;
}

export default function FormSection({ title, children }: Props) {
  return (
    <div className="space-y-5">
      <h3 className="text-lg font-semibold text-text">{title}</h3>
      <div className="grid gap-5 md:grid-cols-2">{children}</div>
    </div>
  );
}
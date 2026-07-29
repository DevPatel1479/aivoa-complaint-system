import { Bot, User } from "lucide-react";

interface Props {
  role: "assistant" | "user";
  content: string;
}

export default function MessageBubble({
  role,
  content,
}: Props) {
  return (
    <div
      className={`flex gap-3 ${
        role === "user"
          ? "justify-end"
          : "justify-start"
      }`}
    >
      {role === "assistant" && (
        <Bot
          size={28}
          className="text-primary"
        />
      )}

      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-6 ${
          role === "assistant"
            ? "bg-slate-100"
            : "bg-primary text-white"
        }`}
      >
        {content}
      </div>

      {role === "user" && (
        <User
          size={28}
          className="text-primary"
        />
      )}
    </div>
  );
}
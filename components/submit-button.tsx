"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  label,
  pendingLabel,
  variant = "primary",
  className = "",
}: {
  label: string;
  pendingLabel?: string;
  variant?: "primary" | "outline" | "ghost";
  className?: string;
}) {
  const { pending } = useFormStatus();
  const cls = variant === "primary" ? "btn-primary" : variant === "outline" ? "btn-outline" : "btn-ghost";
  return (
    <button type="submit" disabled={pending} className={`${cls} w-full ${className}`}>
      {pending ? pendingLabel ?? label : label}
    </button>
  );
}

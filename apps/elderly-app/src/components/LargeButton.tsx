import type { ButtonHTMLAttributes, ReactNode } from "react";

type LargeButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  tone?: "primary" | "secondary" | "quiet";
};

export function LargeButton({
  children,
  tone = "primary",
  className = "",
  ...props
}: LargeButtonProps) {
  const tones = {
    primary: "bg-olive-primary text-white shadow-button active:bg-olive-deep",
    secondary: "bg-surface-2 text-olive-primary border-2 border-olive-primary",
    quiet: "bg-surface-2 text-warm-charcoal border-2 border-warm-border",
  };
  return (
    <button
      className={`pressable flex min-h-tap-lg w-full items-center justify-center rounded-control px-3 py-3 text-center text-[0.95em] font-semibold leading-tight whitespace-normal break-words ${tones[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

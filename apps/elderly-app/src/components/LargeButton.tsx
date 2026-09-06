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
    primary: "bg-olive-primary text-white shadow-button",
    secondary: "bg-white text-olive-primary border-2 border-olive-primary",
    quiet: "bg-white text-warm-charcoal border-2 border-warm-border",
  };
  return (
    <button
      className={`pressable min-h-tap-lg w-full rounded-3xl px-6 py-4 text-button-label ${tones[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

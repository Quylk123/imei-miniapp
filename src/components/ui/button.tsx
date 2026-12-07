import { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "soft" | "secondary" | "ghost" | "danger" | "inverse";
type Size = "md" | "sm" | "xs" | "pill";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClass: Record<Variant, string> = {
  primary:
    "bg-brand text-white active:bg-brand-active disabled:bg-brand-disabled disabled:text-white",
  soft: "bg-brand-soft text-brand active:bg-brand-soft/75 disabled:opacity-50",
  secondary:
    "bg-surface text-ink border border-hairline active:bg-surface-subtle disabled:opacity-50",
  ghost: "bg-transparent text-ink active:bg-surface-subtle disabled:opacity-50",
  danger: "bg-danger-bg text-danger-text border border-danger-text/20 active:opacity-80 disabled:opacity-50",
  inverse: "bg-surface text-brand active:bg-brand-soft disabled:opacity-60",
};

const sizeClass: Record<Size, string> = {
  md: "h-12 px-5 rounded-[14px] text-[15px] font-semibold",
  sm: "h-10 px-4 rounded-[12px] text-[14px] font-semibold",
  xs: "h-8 px-3 rounded-[10px] text-[12px] font-semibold",
  pill: "h-10 px-5 rounded-full text-[14px] font-semibold",
};

export default function Button({
  variant = "primary",
  size = "md",
  fullWidth,
  leftIcon,
  rightIcon,
  className = "",
  children,
  ...rest
}: Props) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-sm leading-[1.25] transition-colors disabled:cursor-not-allowed ${variantClass[variant]} ${sizeClass[size]} ${fullWidth ? "w-full" : ""} ${className}`}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  );
}

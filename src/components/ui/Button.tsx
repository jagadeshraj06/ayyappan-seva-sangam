import { ButtonHTMLAttributes, forwardRef } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";
type Size = "sm" | "md";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-white hover:bg-accent-hover hover:shadow-md border border-transparent disabled:opacity-50 disabled:shadow-none",
  secondary:
    "bg-white text-foreground border border-border-strong hover:bg-surface hover:shadow-sm disabled:opacity-50 disabled:shadow-none",
  danger:
    "bg-danger text-white hover:bg-red-800 hover:shadow-md border border-transparent disabled:opacity-50 disabled:shadow-none",
  ghost:
    "bg-transparent text-muted hover:text-foreground hover:bg-surface border border-transparent",
};

const sizes: Record<Size, string> = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2.5 text-sm",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    { className = "", variant = "primary", size = "md", type = "button", ...props },
    ref
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-md font-medium transition-[colors,transform,box-shadow] duration-200 ease-out hover:scale-[1.04] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:hover:scale-100 disabled:active:scale-100 ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      />
    );
  }
);

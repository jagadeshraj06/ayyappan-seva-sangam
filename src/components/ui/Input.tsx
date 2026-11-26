import { InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  function Input({ className = "", label, error, hint, id, ...props }, ref) {
    const inputId = id || props.name;
    return (
      <label className="flex flex-col gap-1.5 text-sm">
        {label && (
          <span className="font-medium text-foreground">
            {label}
            {props.required && <span className="text-accent"> *</span>}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`w-full rounded-md border border-border-strong bg-white px-3 py-2.5 text-foreground placeholder:text-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:bg-surface ${error ? "border-danger" : ""} ${className}`}
          {...props}
        />
        {hint && !error && <span className="text-xs text-muted">{hint}</span>}
        {error && <span className="text-xs text-danger">{error}</span>}
      </label>
    );
  }
);

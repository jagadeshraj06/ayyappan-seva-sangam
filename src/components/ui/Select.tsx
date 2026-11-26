import { SelectHTMLAttributes, forwardRef } from "react";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select({ className = "", label, error, options, id, ...props }, ref) {
    const selectId = id || props.name;
    return (
      <label className="flex flex-col gap-1.5 text-sm">
        {label && <span className="font-medium text-foreground">{label}</span>}
        <select
          ref={ref}
          id={selectId}
          className={`w-full rounded-md border border-border-strong bg-white px-3 py-2.5 text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 ${error ? "border-danger" : ""} ${className}`}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && <span className="text-xs text-danger">{error}</span>}
      </label>
    );
  }
);

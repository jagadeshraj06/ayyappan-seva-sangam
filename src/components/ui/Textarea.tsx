import { TextareaHTMLAttributes, forwardRef } from "react";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ className = "", label, error, id, ...props }, ref) {
    const areaId = id || props.name;
    return (
      <label className="flex flex-col gap-1.5 text-sm">
        {label && <span className="font-medium text-foreground">{label}</span>}
        <textarea
          ref={ref}
          id={areaId}
          className={`min-h-[88px] w-full rounded-md border border-border-strong bg-white px-3 py-2.5 text-foreground placeholder:text-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 ${error ? "border-danger" : ""} ${className}`}
          {...props}
        />
        {error && <span className="text-xs text-danger">{error}</span>}
      </label>
    );
  }
);

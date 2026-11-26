export function Alert({
  variant = "error",
  children,
}: {
  variant?: "error" | "success" | "info";
  children: React.ReactNode;
}) {
  const styles = {
    error: "bg-danger-soft text-danger border-red-200",
    success: "bg-success-soft text-success border-green-200",
    info: "bg-surface text-foreground border-border",
  }[variant];

  return (
    <div className={`rounded-md border px-4 py-3 text-sm ${styles}`} role="alert">
      {children}
    </div>
  );
}

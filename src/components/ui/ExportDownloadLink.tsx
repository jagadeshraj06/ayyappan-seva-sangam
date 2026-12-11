"use client";

import type { MouseEvent, ReactNode } from "react";

function filenameFromDisposition(header: string | null): string | null {
  if (!header) return null;
  const quoted = header.match(/filename="([^"]+)"/i);
  if (quoted?.[1]) return quoted[1];
  const unquoted = header.match(/filename=([^;\s]+)/i);
  return unquoted?.[1] ?? null;
}

/** Fetches export files as blobs so mobile browsers do not navigate to raw API HTML/JSON. */
export function ExportDownloadLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  const onClick = async (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    try {
      const res = await fetch(href, { credentials: "same-origin" });
      if (!res.ok) {
        const text = await res.text();
        let message = "Download failed";
        try {
          const json = JSON.parse(text) as { error?: string };
          if (json.error) message = json.error;
        } catch {
          if (text && !text.includes("<html")) message = text.slice(0, 200);
        }
        window.alert(message);
        return;
      }

      const blob = await res.blob();
      const name =
        filenameFromDisposition(res.headers.get("Content-Disposition")) ??
        (href.includes("format=csv") ? "export.csv" : "export.xlsx");
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = name;
      anchor.rel = "noopener";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      window.alert("Download failed. Check your connection and try again.");
    }
  };

  return (
    <a href={href} className={className} onClick={onClick}>
      {children}
    </a>
  );
}
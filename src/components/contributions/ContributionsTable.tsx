"use client";

import { useState, useTransition } from "react";
import { AppLink } from "@/lib/client-nav";
import { ContributionStatusBadge, TypeBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ActionsMenu } from "@/components/ui/ActionsMenu";
import { DeleteContributionButton } from "./DeleteContributionButton";
import { updateContributionStatus } from "@/actions/contributions";
import { useDataStore } from "@/lib/data-store";
import type { ContributionWithRelations } from "@/lib/types";
import {
  formatAmountOrItems,
  formatDate,
  formatPhone,
} from "@/lib/format";

export function ContributionsTable({
  contributions,
  showActions = true,
}: {
  contributions: ContributionWithRelations[];
  showActions?: boolean;
}) {
  const { refresh } = useDataStore();
  const [pending, startTransition] = useTransition();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  if (contributions.length === 0) {
    return (
      <EmptyState
        title="No contributions found"
        description="Try adjusting filters or add a new contribution."
        action={
          <AppLink
            href="/contributions/new"
            className="text-sm font-medium text-accent hover:underline"
          >
            + Add Contribution
          </AppLink>
        }
      />
    );
  }

  const markPaid = (id: string) => {
    startTransition(async () => {
      const result = await updateContributionStatus(id, "paid");
      if (result.success) await refresh();
    });
  };

  const deleting = contributions.find((c) => c.id === deleteId);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
            <th className="px-4 py-3 font-medium">Date</th>
            <th className="px-4 py-3 font-medium">Contributor</th>
            <th className="px-4 py-3 font-medium">Phone</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Amount / Item</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Notes</th>
            {showActions && (
              <th className="px-4 py-3 font-medium">Actions</th>
            )}
          </tr>
        </thead>
        <tbody>
          {contributions.map((c) => {
            const status = c.status ?? "paid";
            return (
              <tr
                key={c.id}
                className="border-b border-border last:border-0 hover:bg-surface/60"
              >
                <td className="whitespace-nowrap px-4 py-3 text-foreground">
                  {formatDate(c.contribution_date)}
                </td>
                <td className="px-4 py-3">
                  <AppLink
                    href={`/contributors/${c.contributor_id}`}
                    className="font-medium text-foreground hover:text-accent hover:underline"
                  >
                    {c.contributors.name}
                  </AppLink>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted">
                  {formatPhone(c.contributors.phone)}
                </td>
                <td className="px-4 py-3">
                  <TypeBadge type={c.contribution_type} />
                </td>
                <td className="max-w-[220px] px-4 py-3 text-foreground">
                  {formatAmountOrItems(
                    c.contribution_type,
                    c.amount != null ? Number(c.amount) : null,
                    c.contribution_items ?? []
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <ContributionStatusBadge status={status} />
                </td>
                <td className="max-w-[180px] truncate px-4 py-3 text-muted">
                  {c.notes || "—"}
                </td>
                {showActions && (
                  <td className="whitespace-nowrap px-4 py-3">
                    <ActionsMenu
                      title={c.contributors.name}
                      items={[
                        {
                          label: "View",
                          href: `/contributions/${c.id}`,
                        },
                        {
                          label: "Edit",
                          href: `/contributions/${c.id}/edit`,
                        },
                        ...(status === "pending"
                          ? [
                              {
                                label: pending ? "Updating…" : "Mark as paid",
                                tone: "accent" as const,
                                disabled: pending,
                                onClick: () => markPaid(c.id),
                              },
                            ]
                          : []),
                        {
                          label: "Delete",
                          tone: "danger" as const,
                          onClick: () => setDeleteId(c.id),
                        },
                      ]}
                    />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {deleting && (
        <DeleteContributionButton
          id={deleting.id}
          contributorName={deleting.contributors.name}
          hideTrigger
          open={!!deleteId}
          onOpenChange={(open) => {
            if (!open) setDeleteId(null);
          }}
        />
      )}
    </div>
  );
}

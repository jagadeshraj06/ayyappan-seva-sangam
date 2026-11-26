import { AppLink } from "@/lib/client-nav";
import { TypeBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { DeleteContributionButton } from "./DeleteContributionButton";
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

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
            <th className="px-4 py-3 font-medium">Date</th>
            <th className="px-4 py-3 font-medium">Contributor</th>
            <th className="px-4 py-3 font-medium">Phone</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Amount / Item</th>
            <th className="px-4 py-3 font-medium">Notes</th>
            {showActions && (
              <th className="px-4 py-3 font-medium">Actions</th>
            )}
          </tr>
        </thead>
        <tbody>
          {contributions.map((c) => (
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
              <td className="max-w-[180px] truncate px-4 py-3 text-muted">
                {c.notes || "—"}
              </td>
              {showActions && (
                <td className="whitespace-nowrap px-4 py-3">
                  <div className="flex items-center gap-2 text-sm">
                    <AppLink
                      href={`/contributions/${c.id}`}
                      className="text-muted hover:text-foreground hover:underline"
                    >
                      View
                    </AppLink>
                    <span className="text-border-strong">·</span>
                    <AppLink
                      href={`/contributions/${c.id}/edit`}
                      className="text-muted hover:text-foreground hover:underline"
                    >
                      Edit
                    </AppLink>
                    <span className="text-border-strong">·</span>
                    <DeleteContributionButton
                      id={c.id}
                      contributorName={c.contributors.name}
                    />
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

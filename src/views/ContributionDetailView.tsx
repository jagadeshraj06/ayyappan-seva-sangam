"use client";

import { AppLink, useParams } from "@/lib/client-nav";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { ContributionStatusBadge, TypeBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DeleteContributionButton } from "@/components/contributions/DeleteContributionButton";
import { useDataStore } from "@/lib/data-store";
import {
  formatAmountOrItems,
  formatDate,
  formatPhone,
} from "@/lib/format";

export function ContributionDetailView() {
  const params = useParams<{ id: string }>();
  const { getContribution } = useDataStore();
  const contribution = getContribution(params.id);

  if (!contribution) {
    return (
      <div className="space-y-2">
        <p className="font-medium">Contribution not found</p>
        <AppLink href="/contributions" className="text-sm text-accent hover:underline">Back to contributions</AppLink>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Contribution details"
        description={formatDate(contribution.contribution_date)}
        actions={
          <>
            <AppLink
              href={`/contributions/${params.id}/edit`}
              className="inline-block cursor-pointer"
            >
              <Button variant="secondary">Edit</Button>
            </AppLink>
            <DeleteContributionButton
              id={params.id}
              contributorName={contribution.contributors.name}
              variant="button"
            />
          </>
        }
      />

      <Card className="max-w-2xl space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <TypeBadge type={contribution.contribution_type} />
          <ContributionStatusBadge status={contribution.status ?? "paid"} />
        </div>

        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">
              Contributor
            </dt>
            <dd className="mt-1">
              <AppLink
                href={`/contributors/${contribution.contributor_id}`}
                className="font-medium text-accent hover:underline"
              >
                {contribution.contributors.name}
              </AppLink>
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Phone</dt>
            <dd className="mt-1">
              {formatPhone(contribution.contributors.phone)}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Date</dt>
            <dd className="mt-1">{formatDate(contribution.contribution_date)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">
              Amount / Items
            </dt>
            <dd className="mt-1 font-medium">
              {formatAmountOrItems(
                contribution.contribution_type,
                contribution.amount != null ? Number(contribution.amount) : null,
                contribution.contribution_items ?? []
              )}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase tracking-wide text-muted">Notes</dt>
            <dd className="mt-1">{contribution.notes || "—"}</dd>
          </div>
        </dl>

        {contribution.contribution_type === "goods" &&
          (contribution.contribution_items?.length ?? 0) > 0 && (
            <div className="border-t border-border pt-4">
              <h3 className="text-sm font-medium">Item breakdown</h3>
              <ul className="mt-3 space-y-2">
                {contribution.contribution_items.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-md border border-border px-3 py-2 text-sm"
                  >
                    {item.item_name}
                    {item.quantity != null ? ` × ${item.quantity}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}
      </Card>
    </div>
  );
}

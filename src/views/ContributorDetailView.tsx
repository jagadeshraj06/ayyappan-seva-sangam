"use client";

import { AppLink, useParams } from "@/lib/client-nav";
import { useMemo } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard, Card } from "@/components/ui/Card";
import { ContributionsTable } from "@/components/contributions/ContributionsTable";
import { EditContributorForm } from "@/components/contributors/EditContributorForm";
import { useDataStore } from "@/lib/data-store";
import { selectContributorDetail } from "@/lib/data-selectors";
import { formatCurrency, formatDate, formatPhone } from "@/lib/format";

export function ContributorDetailView() {
  const params = useParams<{ id: string }>();
  const { contributors, contributions } = useDataStore();

  const data = useMemo(
    () => selectContributorDetail(params.id, contributors, contributions),
    [params.id, contributors, contributions]
  );

  if (!data) {
    return (
      <div className="space-y-2">
        <p className="font-medium">Contributor not found</p>
        <AppLink
          href="/contributors"
          className="text-sm text-accent hover:underline"
        >
          Back to contributors
        </AppLink>
      </div>
    );
  }

  const { contributor, contributions: list, totalMoney, goodsLabels } = data;
  const moneyCount = list.filter((c) => c.contribution_type === "money").length;
  const goodsCount = list.filter((c) => c.contribution_type === "goods").length;
  const dates = list.map((c) => c.contribution_date).sort();
  const first = dates[0];
  const latest = dates[dates.length - 1];

  return (
    <div>
      <PageHeader
        title={contributor.name}
        description={`Phone: ${formatPhone(contributor.phone)}`}
        actions={
          <>
            <EditContributorForm
              id={contributor.id}
              name={contributor.name}
              phone={contributor.phone}
            />
            <a
              href={`/api/export?format=xlsx&scope=contributor&contributorId=${contributor.id}`}
              className="inline-flex items-center justify-center rounded-md border border-border-strong bg-white px-4 py-2.5 text-sm font-medium hover:bg-surface"
            >
              Export history
            </a>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Money Contributed"
          value={formatCurrency(totalMoney)}
          hint={`${moneyCount} money contribution${moneyCount === 1 ? "" : "s"}`}
        />
        <StatCard
          label="Goods Contributed"
          value={String(goodsCount)}
          hint={goodsLabels.length ? goodsLabels.join(", ") : "No goods yet"}
        />
        <StatCard
          label="First / Latest"
          value={first ? formatDate(first).split(" ").slice(0, 2).join(" ") : "—"}
          hint={
            first && latest
              ? `${formatDate(first)} · ${formatDate(latest)}`
              : undefined
          }
        />
        <StatCard
          label="Total contributions"
          value={String(list.length)}
          hint="All records linked to this person"
        />
      </div>

      <Card className="mt-6 overflow-hidden sm:mt-8">
        <div className="border-b border-border px-4 py-4 sm:px-5">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold">
            All contributions
          </h2>
        </div>
        <ContributionsTable contributions={list} />
      </Card>

      <p className="mt-4 text-sm text-muted">
        <AppLink href="/contributors" className="text-accent hover:underline">
          ← Back to contributors
        </AppLink>
      </p>
    </div>
  );
}

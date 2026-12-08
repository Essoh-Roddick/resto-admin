
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/useFetch";
import { dateTime, fcfa, shortId } from "@/lib/format";
import type { ModerationPage, ModerationReport, RestaurantPage, RestaurantStatus } from "@/lib/types";
import {
  Badge,
  Button,
  Card,
  ErrorBox,
  FormDialog,
  Input,
  Loading,
  PageHeader,
  Pagination,
  Select,
  TableWrap,
  Textarea,
  td,
  th,
} from "@/components/ui";

export default function ModerationPage() {
  const [tab, setTab] = useState<"reports" | "restaurants">("reports");

  return (
    <>
      <PageHeader title="Moderation & Restaurants" />
      <div className="mb-4 flex flex-wrap gap-2">
        <Button variant={tab === "reports" ? "primary" : "secondary"} onClick={() => setTab("reports")}>
          Moderation reports
        </Button>
        <Button variant={tab === "restaurants" ? "primary" : "secondary"} onClick={() => setTab("restaurants")}>
          Restaurants
        </Button>
      </div>
      {tab === "reports" ? <ReportsTab /> : <RestaurantsTab />}
    </>
  );
}

function ReportsTab() {
  const [status, setStatus] = useState<"OPEN" | "RESOLVED" | "">("OPEN");
  const [page, setPage] = useState(1);
  const [resolving, setResolving] = useState<ModerationReport | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");

  useEffect(() => {
    setPage(1);
  }, [status]);

  const { data, error, loading, reload } = useFetch<ModerationPage>("/admin/moderation/reports", {
    status: status || undefined,
    page,
    limit: 20,
  });

  function openResolve(report: ModerationReport) {
    setResolutionNote(report.resolutionNote ?? "");
    setResolving(report);
  }

  async function submitResolve(idempotencyKey: string) {
    if (!resolving) return;
    await api(`/admin/moderation/reports/${resolving.id}/resolve`, {
      method: "POST",
      idempotencyKey,
      body: { resolutionNote: resolutionNote.trim() || undefined },
    });
    reload();
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-3">
        <Select
          label="Report status"
          value={status}
          onChange={(e) => setStatus(e.target.value as "OPEN" | "RESOLVED" | "")}
        >
          <option value="">All</option>
          <option value="OPEN">Open</option>
          <option value="RESOLVED">Resolved</option>
        </Select>
      </div>

      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data && <Loading />}

      {data && (
        <>
          <TableWrap>
            <thead>
              <tr>
                <th className={th}>Target</th>
                <th className={th}>Reason</th>
                <th className={th}>Status</th>
                <th className={th}>Reported</th>
                <th className={th}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.reports.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                    No moderation reports found.
                  </td>
                </tr>
              )}
              {data.reports.map((rep) => (
                <tr key={rep.id}>
                  <td className={td}>
                    <div className="font-medium">
                      {rep.targetType}: {rep.target?.name ?? shortId(rep.targetId)}
                    </div>
                    {rep.target?.restaurant && (
                      <Link href={`/restaurants/${rep.target.restaurant.id}`} className="text-xs underline">
                        Restaurant: {rep.target.restaurant.name}
                      </Link>
                    )}
                    {rep.targetType === "RESTAURANT" && (
                      <Link href={`/restaurants/${rep.targetId}`} className="block text-xs underline">
                        Open restaurant
                      </Link>
                    )}
                    {typeof rep.target?.priceFcfa === "number" && (
                      <div className="text-xs text-slate-500">{fcfa(rep.target.priceFcfa)}</div>
                    )}
                  </td>
                  <td className={td}>
                    <div>{rep.reason}</div>
                    {rep.resolutionNote && (
                      <div className="mt-1 text-xs text-slate-500">Resolution: {rep.resolutionNote}</div>
                    )}
                  </td>
                  <td className={td}>
                    <Badge value={rep.status} />
                  </td>
                  <td className={`${td} whitespace-nowrap text-xs text-slate-500`}>{dateTime(rep.createdAt)}</td>
                  <td className={td}>
                    {rep.status === "OPEN" ? (
                      <Button onClick={() => openResolve(rep)}>Resolve</Button>
                    ) : (
                      <span className="text-xs text-slate-400">Resolved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onPage={setPage} />
        </>
      )}

      {resolving && (
        <FormDialog title="Resolve moderation report" onClose={() => setResolving(null)} onSubmit={submitResolve}>
          <p className="text-sm text-slate-600">Reason reported: {resolving.reason}</p>
          <Textarea
            label="Resolution note (optional)"
            value={resolutionNote}
            onChange={(e) => setResolutionNote(e.target.value)}
            placeholder="Describe what action was taken..."
          />
        </FormDialog>
      )}
    </>
  );
}

function RestaurantsTab() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<RestaurantStatus | "">("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  const { data, error, loading, reload } = useFetch<RestaurantPage>("/admin/restaurants", {
    q: search.trim() || undefined,
    status: status || undefined,
    page,
    limit: 20,
  });

  return (
    <>
      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Search restaurant name or category"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="e.g. Ndole or Grill..."
          />
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as RestaurantStatus | "")}
          >
            <option value="">All statuses</option>
            <option value="APPROVED">Approved</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="PENDING">Pending</option>
          </Select>
        </div>
      </Card>

      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data && <Loading />}

      {data && (
        <>
          <TableWrap>
            <thead>
              <tr>
                <th className={th}>Restaurant</th>
                <th className={th}>Owner</th>
                <th className={th}>Commission</th>
                <th className={th}>Counts</th>
                <th className={th}>Status</th>
                <th className={th}>Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.restaurants.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                    No restaurants match those filters.
                  </td>
                </tr>
              )}
              {data.restaurants.map((r) => (
                <tr key={r.id}>
                  <td className={td}>
                    <div className="font-medium">{r.name}</div>
                    <div className="text-xs text-slate-500">
                      {r.category} · {r.address}
                    </div>
                  </td>
                  <td className={td}>
                    {r.owner ? (
                      <Link href={`/users/${r.owner.id}`} className="underline">
                        {r.owner.fullName}
                      </Link>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{r.commissionPercent}%</td>
                  <td className={`${td} whitespace-nowrap text-xs text-slate-500`}>
                    {r._count ? `${r._count.menuItems} items · ${r._count.orders} orders` : "-"}
                  </td>
                  <td className={td}>
                    <Badge value={r.status} />
                  </td>
                  <td className={td}>
                    <Link href={`/restaurants/${r.id}`} className="text-sm font-medium underline">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onPage={setPage} />
        </>
      )}
    </>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { SUPPORT_ROLES, canSee } from "@/lib/roles";
import { useFetch } from "@/lib/useFetch";
import { dateTime, shortId } from "@/lib/format";
import type {
  Application,
  ApplicationPage,
  ApplicationType,
  ReviewStatus,
  UserPage,
  UserStatus,
  UserType,
} from "@/lib/types";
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

export default function ApplicationsPage() {
  const { user } = useAuth();
  const canVerify = canSee(user?.adminRole, ["SUPER_ADMIN", "VERIFIER"]);
  const canSupport = canSee(user?.adminRole, SUPPORT_ROLES);

  const [tab, setTab] = useState<"merchant" | "rider" | "users">("merchant");

  return (
    <>
      <PageHeader title="Applications & Users" />
      <div className="mb-4 flex flex-wrap gap-2">
        {canVerify && (
          <>
            <Button variant={tab === "merchant" ? "primary" : "secondary"} onClick={() => setTab("merchant")}>
              Merchant applications
            </Button>
            <Button variant={tab === "rider" ? "primary" : "secondary"} onClick={() => setTab("rider")}>
              Rider applications
            </Button>
          </>
        )}
        {canSupport && (
          <Button variant={tab === "users" ? "primary" : "secondary"} onClick={() => setTab("users")}>
            Users
          </Button>
        )}
      </div>

      {tab === "users" ? <UsersTab /> : <ApplicationsTab type={tab} />}
    </>
  );
}

function ApplicationsTab({ type }: { type: ApplicationType }) {
  const [status, setStatus] = useState<ReviewStatus | "">("PENDING");
  const [page, setPage] = useState(1);
  const [review, setReview] = useState<{ app: Application; decision: "APPROVED" | "REJECTED" } | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    setPage(1);
  }, [type, status]);

  const { data, error, loading, reload } = useFetch<ApplicationPage>(`/admin/applications/${type}`, {
    status: status || undefined,
    page,
    limit: 20,
  });

  function openReview(app: Application, decision: "APPROVED" | "REJECTED") {
    setNote("");
    setReview({ app, decision });
  }

  async function submitReview(idempotencyKey: string) {
    if (!review) return;
    const trimmed = note.trim();
    if (review.decision === "REJECTED" && !trimmed) {
      throw new ApiError(400, "A reason is required when rejecting.");
    }
    await api(`/admin/applications/${type}/${review.app.id}/decision`, {
      method: "POST",
      idempotencyKey,
      body: { decision: review.decision, decisionNote: trimmed || undefined },
    });
    reload();
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-3">
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as ReviewStatus | "")}>
          <option value="">All</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </Select>
      </div>

      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data && <Loading />}

      {data && (
        <>
          <TableWrap>
            <thead>
              <tr>
                <th className={th}>{type === "merchant" ? "Restaurant" : "Applicant"}</th>
                <th className={th}>Contact</th>
                <th className={th}>{type === "merchant" ? "Category & Address" : "Vehicle & Docs"}</th>
                <th className={th}>Status</th>
                <th className={th}>Submitted</th>
                <th className={th}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.applications.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                    No applications found.
                  </td>
                </tr>
              )}
              {data.applications.map((app) => (
                <tr key={app.id}>
                  <td className={td}>
                    <div className="font-medium">
                      {type === "merchant" ? app.restaurantName ?? "-" : app.user?.fullName ?? shortId(app.userId)}
                    </div>
                    {app.user && (
                      <Link href={`/users/${app.user.id}`} className="text-xs text-slate-600 underline">
                        User: {app.user.fullName}
                      </Link>
                    )}
                    {app.decisionNote && <div className="mt-1 text-xs text-slate-500">Note: {app.decisionNote}</div>}
                  </td>
                  <td className={td}>
                    <div>{app.phone ?? app.user?.phone ?? "-"}</div>
                    <div className="text-xs text-slate-500">{app.user?.email ?? ""}</div>
                  </td>
                  <td className={td}>
                    {type === "merchant" ? (
                      <>
                        <div>{app.category ?? "-"}</div>
                        <div className="text-xs text-slate-500">{app.address ?? ""}</div>
                        <div className="mt-1 flex flex-wrap gap-2 text-xs">
                          {app.businessPermitUrl && (
                            <a href={app.businessPermitUrl} target="_blank" rel="noreferrer" className="underline">
                              Permit
                            </a>
                          )}
                          {app.taxIdUrl && (
                            <a href={app.taxIdUrl} target="_blank" rel="noreferrer" className="underline">
                              Tax ID
                            </a>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <div>{app.vehicleType ?? "-"}</div>
                        <div className="mt-1 flex flex-wrap gap-2 text-xs">
                          {app.nationalIdUrl && (
                            <a href={app.nationalIdUrl} target="_blank" rel="noreferrer" className="underline">
                              National ID
                            </a>
                          )}
                          {app.licenceUrl && (
                            <a href={app.licenceUrl} target="_blank" rel="noreferrer" className="underline">
                              Licence
                            </a>
                          )}
                          {app.bikeRegistrationUrl && (
                            <a href={app.bikeRegistrationUrl} target="_blank" rel="noreferrer" className="underline">
                              Bike reg
                            </a>
                          )}
                        </div>
                      </>
                    )}
                  </td>
                  <td className={td}>
                    <Badge value={app.status} />
                  </td>
                  <td className={`${td} whitespace-nowrap text-xs text-slate-500`}>{dateTime(app.createdAt)}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    {app.status === "PENDING" ? (
                      <div className="flex gap-2">
                        <Button onClick={() => openReview(app, "APPROVED")}>Approve</Button>
                        <Button variant="danger" onClick={() => openReview(app, "REJECTED")}>
                          Reject
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Reviewed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onPage={setPage} />
        </>
      )}

      {review && (
        <FormDialog
          title={`${review.decision === "APPROVED" ? "Approve" : "Reject"} ${type} application`}
          submitLabel={review.decision === "APPROVED" ? "Approve" : "Reject"}
          danger={review.decision === "REJECTED"}
          onClose={() => setReview(null)}
          onSubmit={submitReview}
        >
          <p className="text-sm text-slate-600">
            {review.decision === "APPROVED"
              ? "Approving will activate the account and create their profile."
              : "Provide a clear reason so the applicant knows what to fix."}
          </p>
          <Textarea
            label={review.decision === "REJECTED" ? "Reason (required)" : "Decision note (optional)"}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            required={review.decision === "REJECTED"}
          />
        </FormDialog>
      )}
    </>
  );
}

function UsersTab() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<UserType | "">("");
  const [statusFilter, setStatusFilter] = useState<UserStatus | "">("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [search, typeFilter, statusFilter]);

  const { data, error, loading, reload } = useFetch<UserPage>("/admin/users", {
    q: search.trim() || undefined,
    type: typeFilter || undefined,
    status: statusFilter || undefined,
    page,
    limit: 20,
  });

  return (
    <>
      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            label="Search name, email, or phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="e.g. Jean or +237..."
          />
          <Select label="Account type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as UserType | "")}>
            <option value="">All types</option>
            <option value="CUSTOMER">Customer</option>
            <option value="MERCHANT">Merchant</option>
            <option value="RIDER">Rider</option>
            <option value="ADMIN">Admin</option>
          </Select>
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as UserStatus | "")}
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="BANNED">Banned</option>
            <option value="DELETED">Deleted</option>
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
                <th className={th}>User</th>
                <th className={th}>Contact</th>
                <th className={th}>Type</th>
                <th className={th}>Status</th>
                <th className={th}>Joined</th>
                <th className={th}>Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.users.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                    No users match those filters.
                  </td>
                </tr>
              )}
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className={td}>
                    <div className="font-medium">{u.fullName}</div>
                    <div className="font-mono text-xs text-slate-400">{shortId(u.id)}</div>
                  </td>
                  <td className={td}>
                    <div>{u.email ?? "-"}</div>
                    <div className="text-xs text-slate-500">{u.phone ?? "-"}</div>
                  </td>
                  <td className={td}>
                    <div>{u.type}</div>
                    {u.adminRole && <div className="text-xs text-slate-500">{u.adminRole}</div>}
                  </td>
                  <td className={td}>
                    <Badge value={u.status} />
                  </td>
                  <td className={`${td} whitespace-nowrap text-xs text-slate-500`}>{dateTime(u.createdAt)}</td>
                  <td className={td}>
                    <Link href={`/users/${u.id}`} className="text-sm font-medium underline">
                      Inspect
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
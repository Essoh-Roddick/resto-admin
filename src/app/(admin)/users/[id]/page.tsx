
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { useStepUp } from "@/components/StepUp";
import { useFetch } from "@/lib/useFetch";
import { dateTime, fcfa } from "@/lib/format";
import type { UserDetail, UserStatus } from "@/lib/types";
import { Badge, Button, Card, ErrorBox, FormDialog, Loading, PageHeader, Select, Textarea } from "@/components/ui";

export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const askStepUp = useStepUp();
  const { data: user, error, loading, reload } = useFetch<UserDetail>(`/admin/users/${id}`);

  const [statusModal, setStatusModal] = useState(false);
  const [nextStatus, setNextStatus] = useState<UserStatus>("SUSPENDED");
  const [reason, setReason] = useState("");
  const [unlocking, setUnlocking] = useState(false);

  function openStatusDialog() {
    setNextStatus(user?.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED");
    setReason("");
    setStatusModal(true);
  }

  async function submitStatus(idempotencyKey: string) {
    const token = nextStatus === "BANNED" ? await askStepUp() : undefined;
    await api(`/admin/users/${id}/status`, {
      method: "PATCH",
      token,
      idempotencyKey,
      body: { status: nextStatus, reason: reason.trim() },
    });
    reload();
  }

  async function unlockAccount() {
    setUnlocking(true);
    try {
      await api(`/admin/users/${id}/unlock`, { method: "POST" });
      reload();
    } finally {
      setUnlocking(false);
    }
  }

  return (
    <>
      <PageHeader title={user ? user.fullName : "User detail"}>
        <Button variant="secondary" onClick={openStatusDialog} disabled={!user}>
          Change status
        </Button>
        {user?.lockedUntil && (
          <Button variant="secondary" onClick={unlockAccount} disabled={unlocking}>
            {unlocking ? "Unlocking..." : "Unlock login"}
          </Button>
        )}
      </PageHeader>

      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !user && <Loading />}

      {user && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="space-y-2 text-sm">
            <h2 className="font-semibold text-slate-900">Account</h2>
            <div>
              <Badge value={user.status} /> · <span className="font-medium">{user.type}</span>
              {user.adminRole && <span className="text-slate-500"> ({user.adminRole})</span>}
            </div>
            <div>Email: {user.email ?? "-"}</div>
            <div>Phone: {user.phone ?? "-"}</div>
            <div>Locale: {user.locale.toUpperCase()}</div>
            <div>Joined: {dateTime(user.createdAt)}</div>
            <div>Updated: {dateTime(user.updatedAt)}</div>
            {typeof user.failedAttempts === "number" && <div>Failed login attempts: {user.failedAttempts}</div>}
            {user.lockedUntil && <div className="text-red-700">Locked until: {dateTime(user.lockedUntil)}</div>}
          </Card>

          <Card className="space-y-3 text-sm">
            <h2 className="font-semibold text-slate-900">Activity & Wallet</h2>
            {user._count && (
              <div className="space-y-1">
                <div>Customer orders: {user._count.customerOrders}</div>
                <div>Rider deliveries: {user._count.riderOrders}</div>
                <div>Restaurants owned: {user._count.restaurants}</div>
              </div>
            )}
            {user.wallet ? (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Wallet balance</div>
                <div className="text-lg font-semibold">{fcfa(user.wallet.balanceFcfa)}</div>
                <Link href={`/wallets/${user.wallet.id}`} className="mt-1 inline-block text-xs underline">
                  Open wallet & ledger
                </Link>
              </div>
            ) : (
              <p className="text-slate-500">No wallet on file.</p>
            )}
          </Card>
        </div>
      )}

      {statusModal && (
        <FormDialog
          title="Change user status"
          submitLabel={nextStatus === "BANNED" ? "Ban account" : "Save status"}
          danger={nextStatus === "BANNED" || nextStatus === "SUSPENDED"}
          onClose={() => setStatusModal(false)}
          onSubmit={submitStatus}
        >
          <Select label="New status" value={nextStatus} onChange={(e) => setNextStatus(e.target.value as UserStatus)}>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="BANNED">Banned (requires 2FA step-up)</option>
          </Select>
          <Textarea
            label="Reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
            placeholder="Explain why this status change is being made..."
          />
        </FormDialog>
      )}
    </>
  );
}


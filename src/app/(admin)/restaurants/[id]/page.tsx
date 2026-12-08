
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/useFetch";
import { dateTime, fcfa } from "@/lib/format";
import type { MenuItem, ModerationStatus, RestaurantDetail, RestaurantStatus } from "@/lib/types";
import {
  Badge,
  Button,
  Card,
  ErrorBox,
  FormDialog,
  Input,
  Loading,
  PageHeader,
  Select,
  TableWrap,
  Textarea,
  td,
  th,
} from "@/components/ui";

export default function RestaurantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: resto, error, loading, reload } = useFetch<RestaurantDetail>(`/admin/restaurants/${id}`);

  const [statusOpen, setStatusOpen] = useState(false);
  const [nextStatus, setNextStatus] = useState<RestaurantStatus>("SUSPENDED");
  const [statusReason, setStatusReason] = useState("");

  const [commissionOpen, setCommissionOpen] = useState(false);
  const [commission, setCommission] = useState("");
  const [commissionReason, setCommissionReason] = useState("");

  const [modItem, setModItem] = useState<MenuItem | null>(null);
  const [modStatus, setModStatus] = useState<ModerationStatus>("VISIBLE");
  const [modNote, setModNote] = useState("");

  function openStatus() {
    setNextStatus(resto?.status === "SUSPENDED" ? "APPROVED" : "SUSPENDED");
    setStatusReason("");
    setStatusOpen(true);
  }

  async function saveStatus(idempotencyKey: string) {
    await api(`/admin/restaurants/${id}/status`, {
      method: "PATCH",
      idempotencyKey,
      body: { status: nextStatus, reason: statusReason.trim() },
    });
    reload();
  }

  function openCommission() {
    setCommission(resto ? String(resto.commissionPercent) : "15");
    setCommissionReason("");
    setCommissionOpen(true);
  }

  async function saveCommission(idempotencyKey: string) {
    await api(`/admin/restaurants/${id}/commission`, {
      method: "PATCH",
      idempotencyKey,
      body: { commissionPercent: Number(commission), reason: commissionReason.trim() },
    });
    reload();
  }

  function openItemMod(item: MenuItem) {
    setModItem(item);
    setModStatus(item.moderationStatus === "HIDDEN" ? "VISIBLE" : "HIDDEN");
    setModNote(item.moderationNote ?? "");
  }

  async function saveItemMod(idempotencyKey: string) {
    if (!modItem) return;
    await api(`/admin/menu-items/${modItem.id}/moderation`, {
      method: "PATCH",
      idempotencyKey,
      body: { moderationStatus: modStatus, moderationNote: modNote.trim() || undefined },
    });
    reload();
  }

  return (
    <>
      <PageHeader title={resto ? resto.name : "Restaurant detail"}>
        <Button variant="secondary" onClick={openStatus} disabled={!resto}>
          Change status
        </Button>
        <Button variant="secondary" onClick={openCommission} disabled={!resto}>
          Set commission
        </Button>
      </PageHeader>

      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !resto && <Loading />}

      {resto && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="space-y-2 text-sm">
              <h2 className="font-semibold text-slate-900">Restaurant info</h2>
              <div className="flex flex-wrap items-center gap-2">
                <Badge value={resto.status} />
                <Badge value={resto.isOpen ? "VISIBLE" : "HIDDEN"} />
                <span className="text-xs text-slate-500">{resto.isOpen ? "Open now" : "Closed"}</span>
              </div>
              <div>Category: {resto.category}</div>
              <div>Phone: {resto.phone}</div>
              <div>Address: {resto.address}</div>
              <div>
                Commission rate: <strong>{resto.commissionPercent}%</strong>
              </div>
              <div>Created: {dateTime(resto.createdAt)}</div>
            </Card>

            <Card className="space-y-2 text-sm">
              <h2 className="font-semibold text-slate-900">Owner</h2>
              {resto.owner ? (
                <>
                  <div>
                    <Link href={`/users/${resto.owner.id}`} className="font-medium underline">
                      {resto.owner.fullName}
                    </Link>
                    {resto.owner.status && (
                      <span className="ml-2">
                        <Badge value={resto.owner.status} />
                      </span>
                    )}
                  </div>
                  <div>Email: {resto.owner.email ?? "-"}</div>
                  <div>Phone: {resto.owner.phone ?? "-"}</div>
                </>
              ) : (
                <p className="text-slate-500">Owner info unavailable.</p>
              )}
            </Card>
          </div>

          <div>
            <h2 className="mb-3 text-lg font-semibold text-slate-900">Menu items ({resto.menuItems.length})</h2>
            <TableWrap>
              <thead>
                <tr>
                  <th className={th}>Item</th>
                  <th className={th}>Price</th>
                  <th className={th}>Availability</th>
                  <th className={th}>Moderation</th>
                  <th className={th}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {resto.menuItems.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                      No menu items listed yet.
                    </td>
                  </tr>
                )}
                {resto.menuItems.map((item) => (
                  <tr key={item.id}>
                    <td className={td}>
                      <div className="font-medium">{item.name}</div>
                      {item.moderationNote && (
                        <div className="text-xs text-slate-500">Note: {item.moderationNote}</div>
                      )}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>{fcfa(item.priceFcfa)}</td>
                    <td className={td}>{item.isAvailable ? "Available" : "Unavailable"}</td>
                    <td className={td}>
                      <Badge value={item.moderationStatus} />
                    </td>
                    <td className={td}>
                      <Button variant="secondary" onClick={() => openItemMod(item)}>
                        Moderate
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          </div>
        </div>
      )}

      {statusOpen && (
        <FormDialog
          title="Change restaurant status"
          danger={nextStatus === "SUSPENDED"}
          onClose={() => setStatusOpen(false)}
          onSubmit={saveStatus}
        >
          <Select
            label="New status"
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value as RestaurantStatus)}
          >
            <option value="APPROVED">Approved</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="PENDING">Pending</option>
          </Select>
          <Textarea
            label="Reason"
            value={statusReason}
            onChange={(e) => setStatusReason(e.target.value)}
            required
            placeholder="Reason for status change..."
          />
        </FormDialog>
      )}

      {commissionOpen && (
        <FormDialog title="Set commission rate" onClose={() => setCommissionOpen(false)} onSubmit={saveCommission}>
          <Input
            label="Commission percent (0 - 100)"
            type="number"
            step="0.1"
            min={0}
            max={100}
            value={commission}
            onChange={(e) => setCommission(e.target.value)}
            required
          />
          <Textarea
            label="Reason"
            value={commissionReason}
            onChange={(e) => setCommissionReason(e.target.value)}
            required
            placeholder="Why is the commission rate changing?"
          />
        </FormDialog>
      )}

      {modItem && (
        <FormDialog
          title={`Moderate "${modItem.name}"`}
          danger={modStatus === "HIDDEN"}
          onClose={() => setModItem(null)}
          onSubmit={saveItemMod}
        >
          <Select
            label="Moderation status"
            value={modStatus}
            onChange={(e) => setModStatus(e.target.value as ModerationStatus)}
          >
            <option value="VISIBLE">Visible</option>
            <option value="FLAGGED">Flagged</option>
            <option value="HIDDEN">Hidden</option>
          </Select>
          <Textarea
            label="Moderation note (optional)"
            value={modNote}
            onChange={(e) => setModNote(e.target.value)}
            placeholder="Optional note explaining visibility..."
          />
        </FormDialog>
      )}
    </>
  );
}


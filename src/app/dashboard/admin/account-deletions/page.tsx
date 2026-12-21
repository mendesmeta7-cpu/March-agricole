import { redirect } from "next/navigation";
import { UserX } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import DataUnavailableNotice from "@/components/ui/DataUnavailableNotice";
import { AdminBackLink } from "@/components/admin/AdminListParts";
import AccountDeletionActions from "@/components/admin/AccountDeletionActions";
import { formatAdminDate } from "@/components/admin/adminFormat";
import { getAdminAccess } from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Administration · Suppressions de compte — Radiza" };

export const dynamic = "force-dynamic";

const BASE_PATH = "/dashboard/admin/account-deletions";

const ROLE_LABELS: Record<string, string> = {
  company: "Société",
  reseller: "Revendeur",
  admin: "Administration",
};

const STATUS_DISPLAY: Record<string, { label: string; variant: "warning" | "success" | "neutral" | "danger" }> = {
  pending: { label: "En attente", variant: "warning" },
  processed: { label: "Compte supprimé", variant: "success" },
  rejected: { label: "Refusée", variant: "danger" },
  cancelled: { label: "Annulée par l'utilisateur", variant: "neutral" },
};

interface DeletionRequestRow {
  id: string;
  status: string;
  reason: string | null;
  requested_at: string;
  processed_at: string | null;
  admin_note: string | null;
  profile: { full_name: string | null; role: string | null } | { full_name: string | null; role: string | null }[] | null;
}

/**
 * D-23 (ADR-106, 2026-12-18) : demandes de suppression de compte. Lecture soumise à la RLS
 * (administration seule) ; traitement par process_account_deletion (migration 051).
 */
export default async function AdminAccountDeletionsPage() {
  const access = await getAdminAccess();
  if (access === "unauthenticated") redirect(`/login?redirect=${BASE_PATH}`);
  if (access === "forbidden") redirect("/unauthorized");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("account_deletion_requests")
    .select(
      "id, status, reason, requested_at, processed_at, admin_note, profile:profiles!account_deletion_requests_user_id_fkey(full_name, role)"
    )
    .order("requested_at", { ascending: false })
    .limit(200);

  if (error) {
    console.error("Lecture des demandes de suppression impossible:", error.message);
  }

  const rows = ((data ?? []) as DeletionRequestRow[]).map((row) => {
    const profile = Array.isArray(row.profile) ? row.profile[0] : row.profile;
    return { ...row, fullName: profile?.full_name ?? null, role: profile?.role ?? null };
  });
  const pending = rows.filter((r) => r.status === "pending");
  const history = rows.filter((r) => r.status !== "pending");

  return (
    <div className="space-y-6">
      <AdminBackLink />

      <PageHeader
        title="Suppressions de compte"
        description="Demandes envoyées par les utilisateurs depuis leur espace. La suppression anonymise les données personnelles et bloque la connexion ; l'historique commercial est conservé."
        badge={<Badge variant="warning">{pending.length} en attente</Badge>}
      />

      {error ? (
        <DataUnavailableNotice title="Demandes de suppression indisponibles">
          La liste n&apos;a pas pu être chargée. Réessayez dans un instant. Si le problème persiste, la
          fonctionnalité n&apos;est peut-être pas encore installée sur ce serveur.
        </DataUnavailableNotice>
      ) : rows.length === 0 ? (
        <EmptyState
          title="Aucune demande de suppression"
          description="Les demandes apparaîtront ici dès qu'un utilisateur en enverra une depuis son espace."
          icon={<UserX className="w-8 h-8 text-gray-500" />}
        />
      ) : (
        <>
          <section aria-labelledby="demandes-en-attente" className="space-y-3">
            <h2 id="demandes-en-attente" className="text-sm font-bold text-gray-900">
              En attente de traitement
            </h2>
            {pending.length === 0 ? (
              <p className="text-xs text-gray-500">Aucune demande en attente.</p>
            ) : (
              <ul className="space-y-3">
                {pending.map((row) => {
                  const label = row.fullName || "Compte sans nom";
                  return (
                    <li
                      key={row.id}
                      className="p-4 rounded-2xl bg-white border border-amber-200 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                    >
                      <div className="space-y-1 text-xs text-gray-600 min-w-0">
                        <p className="text-sm font-semibold text-gray-950 break-words">
                          {label}{" "}
                          <span className="font-normal text-gray-500">
                            · {ROLE_LABELS[row.role ?? ""] ?? "Rôle inconnu"}
                          </span>
                        </p>
                        <p>Demande du {formatAdminDate(row.requested_at)}</p>
                        {row.reason && <p className="italic break-words">« {row.reason} »</p>}
                      </div>
                      <AccountDeletionActions requestId={row.id} accountLabel={label} />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="demandes-traitees" className="space-y-3">
            <h2 id="demandes-traitees" className="text-sm font-bold text-gray-900">
              Historique
            </h2>
            {history.length === 0 ? (
              <p className="text-xs text-gray-500">Aucune demande traitée pour le moment.</p>
            ) : (
              <ul className="space-y-2">
                {history.map((row) => {
                  const display = STATUS_DISPLAY[row.status] ?? { label: row.status, variant: "neutral" as const };
                  return (
                    <li key={row.id} className="p-3 rounded-xl bg-white border border-gray-200 text-xs text-gray-600 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-gray-900 break-words">
                          {row.fullName || "Compte sans nom"}
                        </span>
                        <Badge variant={display.variant} size="sm">
                          {display.label}
                        </Badge>
                      </div>
                      <p>
                        Demande du {formatAdminDate(row.requested_at)}
                        {row.processed_at ? ` · clôturée le ${formatAdminDate(row.processed_at)}` : ""}
                      </p>
                      {row.admin_note && <p className="break-words">Note : {row.admin_note}</p>}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

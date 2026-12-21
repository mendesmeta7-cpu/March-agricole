import { createClient } from "@/lib/supabase/server";
import { countAdminEffectiveActiveCampaigns } from "@/lib/queries/admin";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import { Alert } from "@/components/ui/Alert";
import {
  Building2,
  Store,
  Package,
  Tractor,
  TrendingUp,
  Megaphone,
  ShoppingBag,
  CheckCircle2,
  ArrowRight,
  UserX,
} from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

// Lot UX/UI 6B (NAV-04) : titre d'onglet propre à la page.
export const metadata: Metadata = { title: "Administration · Tableau de bord — Radiza" };

type CountResult = { count: number | null; error: unknown };

/** Un comptage en erreur reste `null` (affiché « — ») au lieu d'être présenté comme 0. */
function countOrNull(res: CountResult): number | null {
  if (res.error) {
    console.error("[admin:dashboard.count]", res.error);
    return null;
  }
  return res.count ?? 0;
}

function display(value: number | null): string | number {
  return value === null ? "—" : value;
}

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  // Comptages réels depuis la base de données
  const [
    companiesRes,
    pendingCompaniesRes,
    resellersRes,
    productsRes,
    productionsRes,
    demandsRes,
    ordersRes,
    activeCampaignsCount,
    pendingDeletionsRes,
  ] = await Promise.all([
    supabase.from("companies").select("id", { count: "exact", head: true }),
    supabase
      .from("companies")
      .select("id", { count: "exact", head: true })
      .eq("verification_status", "pending"),
    supabase.from("resellers").select("id", { count: "exact", head: true }),
    supabase.from("products").select("id", { count: "exact", head: true }),
    supabase.from("productions").select("id", { count: "exact", head: true }),
    supabase.from("demands").select("id", { count: "exact", head: true }),
    supabase.from("orders").select("id", { count: "exact", head: true }),
    // FUN-10 : seules les campagnes EFFECTIVEMENT actives sont comptées.
    countAdminEffectiveActiveCampaigns(),
    // D-23 (migration 051) : demandes de suppression de compte en attente.
    supabase
      .from("account_deletion_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);

  const companiesCount = countOrNull(companiesRes);
  const pendingCompaniesCount = countOrNull(pendingCompaniesRes);
  const resellersCount = countOrNull(resellersRes);
  const productsCount = countOrNull(productsRes);
  const productionsCount = countOrNull(productionsRes);
  const demandsCount = countOrNull(demandsRes);
  const ordersCount = countOrNull(ordersRes);
  const pendingDeletionsCount = countOrNull(pendingDeletionsRes);

  const hasCountError = [
    companiesCount,
    pendingCompaniesCount,
    resellersCount,
    productsCount,
    productionsCount,
    demandsCount,
    ordersCount,
    activeCampaignsCount,
  ].some((value) => value === null);

  // Lot UX 8 (ADM-04) : ce qui attend une décision de l'administration, en tête de page.
  const workQueue = [
    {
      href: "/dashboard/admin/companies?status=pending",
      label: "Sociétés à vérifier",
      count: pendingCompaniesCount,
      icon: <Building2 className="w-5 h-5 text-forest-700" aria-hidden="true" />,
    },
    {
      href: "/dashboard/admin/account-deletions",
      label: "Demandes de suppression de compte",
      count: pendingDeletionsCount,
      icon: <UserX className="w-5 h-5 text-rose-700" aria-hidden="true" />,
    },
  ];

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <PageHeader
        title="Tableau de bord"
        description="Ce qui attend une décision, puis les chiffres de la plateforme, issus de la base de données."
        badge={<Badge variant="forest">Super-Admin</Badge>}
      />

      {hasCountError && (
        <Alert variant="warning" title="Certains indicateurs sont indisponibles">
          Un ou plusieurs comptages n&apos;ont pas pu être chargés. Les valeurs concernées sont
          affichées « — » plutôt que 0. Rechargez la page pour réessayer.
        </Alert>
      )}

      {/* File de travail */}
      <section aria-labelledby="admin-a-traiter" className="space-y-3">
        <h2 id="admin-a-traiter" className="text-base font-bold text-gray-900">
          À traiter
        </h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {workQueue.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-gray-200 hover:border-forest-300 hover:shadow-xs transition-all group"
              >
                <span className="flex items-center gap-3 min-w-0">
                  {item.icon}
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-gray-900">{item.label}</span>
                    <span className="block text-xs text-gray-500">
                      {item.count === null
                        ? "Comptage indisponible"
                        : item.count === 0
                        ? "Rien à traiter"
                        : `${item.count} en attente`}
                    </span>
                  </span>
                </span>
                <span className="flex items-center gap-2 shrink-0">
                  {item.count !== null && item.count > 0 && (
                    <Badge variant="warning" size="sm">
                      {item.count}
                    </Badge>
                  )}
                  <ArrowRight
                    className="w-4 h-4 text-gray-400 group-hover:text-forest-700 group-hover:translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Compteurs : 2 colonnes sur téléphone, sans sous-titre qui répète le chiffre */}
      <section aria-labelledby="admin-chiffres" className="space-y-3">
        <h2 id="admin-chiffres" className="text-base font-bold text-gray-900">
          La plateforme en chiffres
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          <StatCard
            label="Sociétés"
            value={display(companiesCount)}
            icon={<Building2 className="w-5 h-5 text-forest-700" />}
            variant="forest"
          />
          <StatCard
            label="Revendeurs"
            value={display(resellersCount)}
            icon={<Store className="w-5 h-5 text-earth-700" />}
            variant="earth"
          />
          <StatCard
            label="Produits du catalogue"
            value={display(productsCount)}
            icon={<Package className="w-5 h-5 text-gray-700" />}
            variant="default"
          />
          <StatCard
            label="Commandes"
            value={display(ordersCount)}
            icon={<ShoppingBag className="w-5 h-5 text-amber-700" />}
            variant="amber"
          />
          <StatCard
            label="Productions"
            value={display(productionsCount)}
            helper="Tous statuts confondus"
            icon={<Tractor className="w-5 h-5 text-forest-600" />}
            variant="default"
          />
          <StatCard
            label="Demandes"
            value={display(demandsCount)}
            helper="Tous statuts confondus"
            icon={<TrendingUp className="w-5 h-5 text-earth-600" />}
            variant="default"
          />
          <StatCard
            label="Campagnes ouvertes"
            value={display(activeCampaignsCount)}
            helper="Échéances prises en compte"
            icon={<Megaphone className="w-5 h-5 text-amber-600" />}
            variant="default"
          />
        </div>
      </section>

      {companiesCount === 0 && resellersCount === 0 && (
        <EmptyState
          title="Aucun compte professionnel inscrit pour le moment"
          description="Les sociétés et les revendeurs apparaîtront ici dès leur inscription via les formulaires officiels."
          icon={<CheckCircle2 className="w-8 h-8 text-forest-700" />}
        />
      )}

      <p className="text-xs text-gray-500 leading-relaxed">
        Les listes du menu sont en lecture seule, sauf la vérification des sociétés, le catalogue,
        les catégories, les bannières et les demandes de suppression de compte.
      </p>
    </div>
  );

}

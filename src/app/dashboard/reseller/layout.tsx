import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import ResellerDashboardLayout from "@/components/reseller/ResellerDashboardLayout";
import { getUnreadNotificationCount } from "@/lib/queries/notifications";
import { joinLocation } from "@/lib/utils/accountDisplay";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ResellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/dashboard/reseller");
  }

  // Vérifier rôle profil et avatar
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, avatar_url")
    .eq("id", user.id)
    .single();

  // Isolation stricte : seul le rôle "reseller" est admis dans cet espace.
  // Un admin ne doit JAMAIS être présenté comme revendeur, même via navigation arrière.
  if (profile?.role !== "reseller") {
    redirect("/unauthorized");
  }

  // Récupérer le revendeur lié et le nombre de notifications non lues
  const [resellerRes, unreadCount] = await Promise.all([
    supabase
      .from("resellers")
      .select("business_name, provinces(name), countries(name)")
      .eq("id", user.id)
      .maybeSingle(),
    getUnreadNotificationCount(user.id),
  ]);

  const reseller = resellerRes.data;
  const locationInfo = reseller
    ? joinLocation((reseller as any).provinces?.name, (reseller as any).countries?.name) ?? undefined
    : undefined;

  return (
    <ResellerDashboardLayout
      businessName={reseller?.business_name}
      userName={profile?.full_name}
      userEmail={user.email}
      locationInfo={locationInfo}
      unreadNotificationsCount={unreadCount}
      avatarUrl={profile?.avatar_url}
    >
      {children}
    </ResellerDashboardLayout>
  );
}

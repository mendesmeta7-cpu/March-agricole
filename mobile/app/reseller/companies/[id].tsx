import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Building2, Calendar, CheckCircle2, MapPin, ShieldCheck, Sprout } from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { Chip, DetailSection, DetailState, MediaImage } from "@/components/reseller";
import { AppText, Card, Screen, Skeleton, StatusNotice } from "@/components/ui";
import { joinLocation, type CompanyProduction, type CompanyProfile } from "@/domain/reseller";
import { useCompanyProductions, useCompanyProfile } from "@/hooks/reseller";
import { formatDate, formatQuantityWithUnit } from "@/lib/format";
import { formatSeasonalPeriod } from "@/lib/season";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { forest, gray, radius, spacing } from "@/theme";

/** Fiche publique d'une société (CompanyPublicProfileView du Web) et ses productions publiques. */
export default function ResellerCompanyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const companyId = String(id ?? "");
  const profile = useCompanyProfile(companyId);

  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      <DetailState
        state={profile.state}
        onRetry={profile.reload}
        unavailableTitle="Fiche de la société indisponible"
        notFoundTitle="Société introuvable"
      >
        {(company) => (
          <>
            <CompanyHeader company={company} />
            <CompanyProductions companyId={company.id} />
            <StatusNotice
              appear={false}
              variant="info"
              title="Cadre informatif & découplage commercial"
              description="Les fiches affichées sur ce profil constituent des déclarations de productions prévisionnelles. Aucune commande ni réservation directe de stock n'est possible sans campagne active."
            />
          </>
        )}
      </DetailState>
    </Screen>
  );
}

function CompanyHeader({ company }: { company: CompanyProfile }) {
  const location = joinLocation(company.city, company.provinceName, company.countryName);
  return (
    <Card padding="lg">
      <View style={styles.header}>
        <View style={styles.logo}>
          {company.logoUrl ? (
            <MediaImage uri={company.logoUrl} label={`Logo de ${company.name}`} compact style={StyleSheet.absoluteFill} />
          ) : (
            <Building2 size={30} color={forest[700]} />
          )}
        </View>
        <AppText variant="title" accessibilityRole="header">
          {company.name}
        </AppText>
        {company.verified ? (
          <Chip label="Société vérifiée" tone="forest" icon={(c) => <CheckCircle2 size={12} color={c} />} />
        ) : (
          <Chip label="Société inscrite sur la plateforme" icon={(c) => <ShieldCheck size={12} color={c} />} />
        )}
        {location ? (
          <View style={styles.meta}>
            <MapPin size={14} color={gray[500]} />
            <AppText variant="small" tone="secondary">
              {location}
            </AppText>
          </View>
        ) : null}
        {company.createdAt ? (
          <View style={styles.meta}>
            <Calendar size={14} color={gray[500]} />
            <AppText variant="small" tone="secondary">
              Membre depuis {formatDate(company.createdAt, "monthYear")}
            </AppText>
          </View>
        ) : null}
        <AppText variant="small" tone={company.description ? "secondary" : "muted"}>
          {company.description || "Aucune présentation descriptive supplémentaire enregistrée pour cette société."}
        </AppText>
      </View>
    </Card>
  );
}

/** Productions publiques : lecture distincte, une panne n'est jamais présentée comme « aucune production ». */
function CompanyProductions({ companyId }: { companyId: string }) {
  const { state, reload } = useCompanyProductions(companyId);
  const count = state.status === "success" ? state.data.length : null;

  return (
    <DetailSection
      title="Productions & récoltes publiques"
      icon={<Sprout size={18} color={forest[700]} />}
      aside={
        count !== null ? (
          <AppText variant="caption" tone="muted">
            {count} {count > 1 ? "productions déclarées" : "production déclarée"}
          </AppText>
        ) : null
      }
    >
      {state.status === "loading" ? (
        <View style={styles.list} accessible accessibilityLabel="Chargement en cours" accessibilityState={{ busy: true }}>
          <Skeleton height={64} />
          <Skeleton height={64} />
        </View>
      ) : state.status === "error" ? (
        state.error.code === "NOT_CONNECTED" ? (
          <StatusNotice variant="notConnected" title="Productions indisponibles" description={state.error.message} />
        ) : (
          <StatusNotice
            variant="unavailable"
            title="Productions indisponibles"
            description="Les productions de cette société n'ont pas pu être chargées. Cela ne signifie pas qu'elle n'en a aucune : réessayez dans un instant."
            onRetry={reload}
          />
        )
      ) : state.data.length === 0 ? (
        <AppText variant="small" tone="muted">
          Aucune production publique disponible : cette société n'a encore aucune production publique.
        </AppText>
      ) : (
        <View style={styles.list}>
          {state.data.map((production) => (
            <ProductionRow key={production.id} production={production} />
          ))}
        </View>
      )}
    </DetailSection>
  );
}

function ProductionRow({ production }: { production: CompanyProduction }) {
  const router = useRouter();
  const harvest = formatSeasonalPeriod(production.season.harvestStart, production.season.harvestEnd);
  return (
    <Card
      padding="sm"
      onPress={() => router.push(resellerRoutes.production(production.id))}
      accessibilityLabel={`${production.productName}, ${production.title}`}
      accessibilityHint="Ouvre la fiche de la production"
    >
      <View style={styles.row}>
        <MediaImage uri={production.imageUrl} label={production.title} compact style={styles.thumb} />
        <View style={styles.rowTexts}>
          <AppText variant="label" numberOfLines={1}>
            {production.productName}
          </AppText>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {formatQuantityWithUnit(production.expectedQuantity, production.unit)}
            {harvest ? ` • Récolte : ${harvest}` : ""}
          </AppText>
          <StatusBadge entity="production" status={production.status} />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.sm, alignItems: "flex-start" },
  logo: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  meta: { flexDirection: "row", alignItems: "center", gap: spacing.xs + 2 },
  list: { gap: spacing.sm },
  row: { flexDirection: "row", gap: spacing.md, alignItems: "center" },
  thumb: { width: 56, height: 56, borderRadius: radius.md },
  rowTexts: { flex: 1, gap: 3 },
});

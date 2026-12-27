import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Building2, ChevronRight, ShieldCheck } from "lucide-react-native";

import { AppText, PressableScale } from "@/components/ui";
import { joinLocation, type CompanySummary } from "@/domain/reseller";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { colors, forest, gray, radius, spacing, touchTarget } from "@/theme";
import { MediaImage } from "./MediaImage";

export interface CompanyLineProps {
  company: CompanySummary;
  /** `compact` : nom seul sur une ligne (cartes) ; `full` : logo, nom, lieu et lien (fiches). */
  variant?: "compact" | "full";
  /** Ouvre la fiche de la société (par défaut). */
  linked?: boolean;
}

/** Société productrice : logo, nom et marque « vérifiée » (BR-ADM-01), lien vers sa fiche. */
export function CompanyLine({ company, variant = "compact", linked = true }: CompanyLineProps) {
  const router = useRouter();
  const full = variant === "full";
  const location = joinLocation(company.city, company.provinceName, company.countryName);

  const content = (
    <>
      <View style={[styles.logo, full ? styles.logoFull : null]}>
        {company.logoUrl ? (
          <MediaImage uri={company.logoUrl} label={`Logo de ${company.name}`} compact style={StyleSheet.absoluteFill} />
        ) : (
          <Building2 size={full ? 22 : 12} color={forest[700]} />
        )}
      </View>
      <View style={styles.texts}>
        <View style={styles.nameRow}>
          <AppText
            variant={full ? "label" : "caption"}
            weight="semibold"
            tone={full ? "default" : "muted"}
            numberOfLines={1}
            style={styles.name}
          >
            {company.name}
          </AppText>
          {company.verified ? <ShieldCheck size={full ? 16 : 12} color={forest[600]} /> : null}
        </View>
        {full && location ? (
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {location}
          </AppText>
        ) : null}
      </View>
      {full && linked ? <ChevronRight size={18} color={colors.placeholder} /> : null}
    </>
  );

  const label = `${company.name}${company.verified ? ", société vérifiée" : ""}${full && location ? `, ${location}` : ""}`;

  if (!linked) {
    return (
      <View accessible accessibilityLabel={label} style={[styles.row, full ? styles.rowFull : null]}>
        {content}
      </View>
    );
  }

  return (
    <PressableScale
      feedback="opacity"
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityHint="Ouvre la fiche de la société"
      onPress={() => router.push(resellerRoutes.company(company.id))}
      hitSlop={full ? 0 : 6}
      style={[styles.row, full ? styles.rowFull : null]}
    >
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.xs + 2, alignSelf: "flex-start", maxWidth: "100%" },
  rowFull: { alignSelf: "stretch", gap: spacing.md, minHeight: touchTarget },
  logo: {
    width: 18,
    height: 18,
    borderRadius: radius.xs - 1,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logoFull: { width: 44, height: 44, borderRadius: radius.md, borderColor: gray[200] },
  texts: { flexShrink: 1, flexGrow: 1, gap: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  name: { flexShrink: 1 },
});

import { useCallback, useRef } from "react";
import { Alert, Linking, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  Activity,
  Calendar,
  ChevronRight,
  FileText,
  Info,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  Pencil,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
  type LucideIcon,
} from "lucide-react-native";

import { Chip, DetailSection, DetailState, ProfileAvatar } from "@/components/reseller";
import { AccountSecuritySection } from "@/components/account/AccountSecuritySection";
import { AppText, Button, Card, InfoRow, PressableScale, Screen, StatusNotice } from "@/components/ui";
import {
  ADDRESS_MISSING_TEXT,
  NOT_PROVIDED,
  PHONE_MISSING_TEXT,
  TERRITORY_RULE_TEXT,
  resellerDisplayName,
  resellerTypeDescription,
  resellerTypeLabel,
  territoryShortLabel,
  type ResellerProfile,
} from "@/domain/profile";
import { useResellerProfile } from "@/hooks/profile";
import { formatDate, formatDateTime } from "@/lib/format";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { useSignOut } from "@/session/useSignOut";
import { colors, earth, emerald, forest, gray, radius, spacing, touchTarget } from "@/theme";

/**
 * Mon profil (ResellerProfileView du Web, R-09 du guide mobile). Les quatre onglets du Web deviennent
 * des sections successives : établissement, coordonnées, territoire, accès rapides, compte et session.
 * Modifications : profil et territoire (écrans dédiés). Photo et mot de passe : sur le Web pour
 * l'instant (dépendance et parcours de sécurité à autoriser), signalé sans bouton factice.
 */
export default function ResellerProfileScreen() {
  const { state, reload } = useResellerProfile();

  // Retour d'un écran de modification : relecture, comme router.refresh() du Web.
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload])
  );

  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      <DetailState
        state={state}
        onRetry={reload}
        unavailableTitle="Profil indisponible"
        notFoundTitle="Profil introuvable"
        notFoundDescription="Aucun profil Revendeur n'est rattaché à ce compte."
      >
        {(profile) => <ProfileContent profile={profile} />}
      </DetailState>
      <AccountSecuritySection />
      <SignOutBlock />
    </Screen>
  );
}

function ProfileContent({ profile }: { profile: ResellerProfile }) {
  const router = useRouter();
  const displayName = resellerDisplayName(profile);
  const typeLabel = resellerTypeLabel(profile.resellerType);
  const typeDescription = resellerTypeDescription(profile.resellerType);
  const countersMissing = profile.ordersCount === null || profile.demandsCount === null;

  return (
    <View style={styles.content}>
      {/* En-tête : identité, rattachement, actions principales */}
      <Card>
        <View style={styles.header}>
          <View style={styles.identity}>
            <ProfileAvatar name={displayName} uri={profile.avatarUrl} />
            <View style={styles.identityTexts}>
              <AppText variant="title" weight="bold" accessibilityRole="header">
                {displayName}
              </AppText>
              <Chip label="Compte actif" tone="forest" icon={() => <ShieldCheck size={14} color={emerald[600]} />} />
            </View>
          </View>
          {profile.businessName && profile.fullName ? (
            <View style={styles.inline}>
              <User size={14} color={gray[400]} />
              <AppText variant="small" tone="secondary" style={styles.flex}>
                Responsable du compte : <AppText variant="small" weight="bold">{profile.fullName}</AppText>
              </AppText>
            </View>
          ) : null}
          <View style={styles.chips}>
            <Chip label={typeLabel} tone="earth" icon={(color) => <Store size={12} color={color} />} />
            <Chip label={territoryShortLabel(profile)} icon={() => <MapPin size={12} color={earth[700]} />} />
            {profile.createdAt ? (
              <Chip
                label={`Membre depuis ${formatDate(profile.createdAt, "monthYear")}`}
                icon={() => <Calendar size={12} color={gray[400]} />}
              />
            ) : null}
          </View>
          <View style={styles.actions}>
            <View style={styles.flex}>
              <Button
                label="Modifier le profil"
                fullWidth
                leftIcon={<Pencil size={16} color={colors.onPrimary} />}
                onPress={() => router.push(resellerRoutes.profileEdit)}
              />
            </View>
            <View style={styles.flex}>
              <Button
                label="Territoire"
                variant="outline"
                fullWidth
                leftIcon={<MapPin size={16} color={earth[700]} />}
                onPress={() => router.push(resellerRoutes.profileTerritory)}
              />
            </View>
          </View>
        </View>
      </Card>

      {/* Identité */}
      <DetailSection
        title="Établissement commercial"
        icon={<Store size={18} color={forest[700]} />}
        aside={<EditLink label="Modifier l'établissement" onPress={() => router.push(resellerRoutes.profileEdit)} />}
      >
        <InfoRow label="Dénomination commerciale" value={profile.businessName || profile.fullName || "Non renseignée"} layout="stacked" emphasis />
        <View style={styles.block}>
          <InfoRow label="Typologie d'achat" value={typeLabel} layout="stacked" emphasis />
          {typeDescription ? (
            <AppText variant="caption" tone="muted">
              {typeDescription}
            </AppText>
          ) : null}
        </View>
        <InfoRow label="Responsable du compte" value={profile.fullName || NOT_PROVIDED} layout="stacked" />
      </DetailSection>

      {/* Coordonnées */}
      <DetailSection
        title="Coordonnées de contact"
        icon={<Phone size={18} color={forest[700]} />}
        aside={<EditLink label="Modifier les coordonnées" onPress={() => router.push(resellerRoutes.profileEdit)} />}
      >
        <ContactRow
          label="E-mail professionnel"
          value={profile.email}
          Icon={Mail}
          href={profile.email ? `mailto:${profile.email}` : null}
          missing={NOT_PROVIDED}
        />
        <ContactRow
          label="Téléphone de contact"
          value={profile.phone}
          Icon={Phone}
          href={profile.phone ? `tel:${profile.phone.replace(/\s/g, "")}` : null}
          missing={PHONE_MISSING_TEXT}
        />
      </DetailSection>

      {/* Territoire */}
      <DetailSection
        title="Territoire principal d'intervention"
        icon={<MapPin size={18} color={earth[700]} />}
        aside={<EditLink label="Modifier le territoire" onPress={() => router.push(resellerRoutes.profileTerritory)} />}
      >
        <View style={styles.rule}>
          <Info size={16} color={forest[700]} />
          <AppText variant="caption" style={styles.ruleText}>
            {TERRITORY_RULE_TEXT}
          </AppText>
        </View>
        <InfoRow
          label="Pays"
          value={profile.countryName ? `${profile.countryName}${profile.countryCode ? ` (${profile.countryCode})` : ""}` : NOT_PROVIDED}
          layout="stacked"
        />
        <InfoRow label="Province principale" value={profile.provinceName || "Non renseignée"} layout="stacked" emphasis />
        <InfoRow label="Ville / Commune" value={profile.city || "Non spécifiée"} layout="stacked" />
        <View style={styles.block}>
          <AppText variant="small" tone="muted">
            Adresse habituelle de réception / Dépôt
          </AppText>
          {profile.deliveryAddress ? (
            <AppText variant="body" weight="medium">
              {profile.deliveryAddress}
            </AppText>
          ) : (
            <AppText variant="small" tone="muted" style={styles.italic}>
              {ADDRESS_MISSING_TEXT}
            </AppText>
          )}
        </View>
      </DetailSection>

      {/* Activité */}
      <DetailSection title="Accès rapides" icon={<Activity size={18} color={forest[700]} />}>
        {countersMissing ? (
          <StatusNotice
            variant="unavailable"
            title="Compteurs indisponibles"
            description="Certains compteurs n'ont pas pu être chargés : ils sont marqués « Indisponible » au lieu d'un nombre."
          />
        ) : null}
        <QuickLink label="Mes commandes" Icon={ShoppingBag} count={profile.ordersCount} onPress={() => router.navigate(resellerRoutes.orders)} />
        <QuickLink label="Mes demandes" Icon={FileText} count={profile.demandsCount} onPress={() => router.navigate(resellerRoutes.demands)} />
        <QuickLink label="Campagnes" Icon={Megaphone} onPress={() => router.navigate(resellerRoutes.campaigns)} earthTone />
      </DetailSection>

      {/* Compte et session */}
      <DetailSection title="Compte utilisateur" icon={<ShieldCheck size={18} color={forest[700]} />}>
        <InfoRow label="Rôle" value="Revendeur" layout="stacked" emphasis />
        <InfoRow
          label="Création du compte"
          value={profile.createdAt ? formatDateTime(profile.createdAt, "long") : "Non disponible"}
          layout="stacked"
        />
        <View style={styles.block}>
          <AppText variant="small" tone="muted">
            Identifiant du compte
          </AppText>
          <AppText
            variant="caption"
            selectable
            accessibilityHint="Appui long pour copier l'identifiant"
            style={styles.mono}
          >
            {profile.userId}
          </AppText>
          <AppText variant="caption" tone="muted">
            Appui long sur l'identifiant pour le copier.
          </AppText>
        </View>
        <View style={styles.pending}>
          <KeyRound size={16} color={gray[500]} />
          <AppText variant="caption" tone="muted" style={styles.flex}>
            Photo de profil : à gérer depuis Radiza Web pour le moment (Mon profil). Mot de passe, sessions et
            suppression du compte : section « Sécurité et session », en bas de cette page.
          </AppText>
        </View>
      </DetailSection>
    </View>
  );
}

function EditLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale
      feedback="opacity"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={styles.editLink}
    >
      <Pencil size={14} color={forest[800]} />
      <AppText variant="caption" weight="bold" style={styles.editText}>
        Modifier
      </AppText>
    </PressableScale>
  );
}

function ContactRow({
  label,
  value,
  Icon,
  href,
  missing,
}: {
  label: string;
  value: string | null;
  Icon: LucideIcon;
  href: string | null;
  missing: string;
}) {
  const open = async () => {
    if (!href) return;
    try {
      await Linking.openURL(href);
    } catch {
      Alert.alert("Action impossible", "Aucune application ne peut ouvrir ce lien sur ce téléphone.");
    }
  };
  return (
    <View style={styles.block}>
      <AppText variant="small" tone="muted">
        {label}
      </AppText>
      {value && href ? (
        <PressableScale
          feedback="opacity"
          onPress={() => void open()}
          accessibilityRole="link"
          accessibilityLabel={`${label} : ${value}`}
          style={styles.contact}
        >
          <Icon size={16} color={forest[600]} />
          <AppText variant="body" weight="semibold" numberOfLines={1} style={[styles.flex, styles.contactText]}>
            {value}
          </AppText>
        </PressableScale>
      ) : (
        <AppText variant="small" tone="muted" style={styles.italic}>
          {missing}
        </AppText>
      )}
    </View>
  );
}

function QuickLink({
  label,
  Icon,
  count,
  onPress,
  earthTone = false,
}: {
  label: string;
  Icon: LucideIcon;
  /** Nombre lu ; `null` : lecture en échec (« Indisponible ») ; absent : pas de compteur. */
  count?: number | null;
  onPress: () => void;
  earthTone?: boolean;
}) {
  const countText = count === undefined ? null : count === null ? "Indisponible" : String(count);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={countText ? `${label} : ${countText}` : label}
      style={styles.quick}
    >
      <Icon size={18} color={earthTone ? earth[700] : forest[700]} />
      <AppText variant="body" weight="semibold" style={styles.flex}>
        {label}
      </AppText>
      {countText ? (
        <View style={styles.count}>
          <AppText variant="caption" weight="bold" tone={count === null ? "muted" : "secondary"} style={styles.countText}>
            {countText}
          </AppText>
        </View>
      ) : null}
      <ChevronRight size={18} color={gray[400]} />
    </PressableScale>
  );
}

function SignOutBlock() {
  const { signingOut, error, confirmSignOut } = useSignOut("Revendeur");
  return (
    <View style={styles.signOut}>
      {error ? <StatusNotice variant="error" title="Déconnexion impossible" description={error} /> : null}
      <Button
        label="Se déconnecter"
        variant="outline"
        loading={signingOut}
        loadingLabel="Déconnexion en cours..."
        leftIcon={<LogOut size={18} color={colors.textSecondary} />}
        onPress={confirmSignOut}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  header: { gap: spacing.md },
  identity: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  identityTexts: { flex: 1, gap: spacing.xs, alignItems: "flex-start" },
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
  flex: { flex: 1 },
  block: { gap: 2 },
  italic: { fontStyle: "italic" },
  mono: { fontFamily: "monospace", color: gray[700] },
  rule: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: forest[200],
    backgroundColor: forest[50],
  },
  ruleText: { flex: 1, color: forest[900] },
  editLink: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 32, paddingHorizontal: 4 },
  editText: { color: forest[800] },
  contact: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 40 },
  contactText: { color: forest[800] },
  quick: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: gray[50],
  },
  count: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  countText: { fontVariant: ["tabular-nums"] },
  pending: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: gray[50],
    borderWidth: 1,
    borderColor: gray[200],
  },
  signOut: { gap: spacing.md },
});

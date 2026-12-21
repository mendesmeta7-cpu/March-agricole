import { useCallback, useRef } from "react";
import { Alert, Linking, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  Activity,
  Building2,
  Calendar,
  ChevronRight,
  Clock,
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
  Sprout,
  User,
  type LucideIcon,
} from "lucide-react-native";

import { Chip, DetailSection, DetailState, ProfileAvatar } from "@/components/reseller";
import { AccountSecuritySection } from "@/components/account/AccountSecuritySection";
import { AppText, Button, Card, InfoRow, PressableScale, Screen, StatusNotice } from "@/components/ui";
import {
  COMPANY_PROFILE_TEXTS as T,
  companyContactEmail,
  companyContactPhone,
  isCompanyVerified,
  verificationTexts,
  type CompanyProfile,
} from "@/domain/companyProfile";
import { useMyCompanyProfile } from "@/hooks/company";
import { formatDate } from "@/lib/format";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { useSignOut } from "@/session/useSignOut";
import { amber, colors, emerald, forest, gray, radius, spacing, touchTarget } from "@/theme";

/**
 * Profil de la société (CompanyProfileView du Web, S-08 du guide mobile). Les quatre onglets du Web
 * (Identité, Coordonnées, Activité, Sécurité et session) deviennent des sections successives.
 * Modification : écran dédié (CompanyEditProfileDrawer du Web), hors logo. Logo et mot de passe :
 * sur le Web pour l'instant, signalé sans bouton factice. Les compteurs illisibles sont marqués
 * « Indisponible », jamais 0 (Lot 7 du Web).
 */
export default function CompanyProfileScreen() {
  const { state, reload } = useMyCompanyProfile();

  // Retour de l'écran de modification : relecture, comme router.refresh() du Web.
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
        notFoundDescription="Aucune société n'est rattachée à ce compte."
      >
        {(profile) => <ProfileContent profile={profile} />}
      </DetailState>
      <AccountSecuritySection />
      <SignOutBlock />
    </Screen>
  );
}

function ProfileContent({ profile }: { profile: CompanyProfile }) {
  const router = useRouter();
  const verified = isCompanyVerified(profile);
  const verification = verificationTexts(verified);
  const phone = companyContactPhone(profile);
  const email = companyContactEmail(profile);
  const provinceText = profile.provinceName || T.provinceMissing;
  const placeChip = `${profile.city ? `${profile.city}, ` : ""}${provinceText}${profile.countryCode ? ` (${profile.countryCode})` : ""}`;
  const countersMissing =
    profile.productionsCount === null || profile.campaignsCount === null || profile.ordersCount === null;
  const edit = () => router.push(companyRoutes.profileEdit);

  return (
    <View style={styles.content}>
      {/* En-tête : logo, nom, vérification, identifiant public, rattachement */}
      <Card>
        <View style={styles.header}>
          <View style={styles.identity}>
            <ProfileAvatar name={profile.name} uri={profile.logoUrl} />
            <View style={styles.identityTexts}>
              <AppText variant="title" weight="bold" accessibilityRole="header">
                {profile.name}
              </AppText>
              {verified ? (
                <Chip label="Vérifiée" tone="forest" icon={() => <ShieldCheck size={14} color={emerald[600]} />} />
              ) : (
                <Chip label={verification.title} tone="warning" icon={() => <Clock size={14} color={amber[700]} />} />
              )}
            </View>
          </View>
          {profile.slug ? (
            <AppText variant="caption" selectable style={styles.slug} accessibilityHint="Appui long pour copier l'identifiant">
              @{profile.slug}
            </AppText>
          ) : null}
          {profile.fullName ? (
            <View style={styles.inline}>
              <User size={14} color={gray[400]} />
              <AppText variant="small" tone="secondary" style={styles.flex}>
                {T.accountTitle} : <AppText variant="small" weight="bold">{profile.fullName}</AppText>
              </AppText>
            </View>
          ) : null}
          <View style={styles.chips}>
            <Chip label={placeChip} tone="forest" icon={() => <MapPin size={12} color={forest[600]} />} />
            {profile.createdAt ? (
              <Chip
                label={`Membre depuis ${formatDate(profile.createdAt, "monthYear")}`}
                icon={() => <Calendar size={12} color={gray[400]} />}
              />
            ) : null}
          </View>
          <Button label="Modifier le profil" fullWidth leftIcon={<Pencil size={16} color={colors.onPrimary} />} onPress={edit} />
        </View>
      </Card>

      {/* Identité */}
      <DetailSection
        title={T.presentationTitle}
        icon={<FileText size={18} color={forest[700]} />}
        aside={<EditLink label="Modifier la présentation" onPress={edit} />}
      >
        <AppText variant="caption" tone="muted">
          {T.presentationSubtitle}
        </AppText>
        {profile.description ? (
          <AppText variant="body">{profile.description}</AppText>
        ) : (
          <View style={styles.block}>
            <AppText variant="small" tone="muted" style={styles.italic}>
              {T.noDescription}
            </AppText>
            <Button label={T.addDescription} variant="outline" onPress={edit} />
          </View>
        )}
      </DetailSection>

      <DetailSection title={T.infoTitle} icon={<Building2 size={18} color={forest[700]} />}>
        <AppText variant="caption" tone="muted">
          {T.infoSubtitle}
        </AppText>
        <InfoRow label={T.name} value={profile.name} layout="stacked" emphasis />
        <InfoRow label={T.slug} value={profile.slug ? `@${profile.slug}` : T.notProvided} layout="stacked" />
        <InfoRow
          label={T.registeredSince}
          value={profile.createdAt ? formatDate(profile.createdAt, "long") : T.dateMissing}
          layout="stacked"
        />
        <View style={[styles.verification, verified ? styles.verified : styles.registered]}>
          {verified ? <ShieldCheck size={18} color={emerald[700]} /> : <Clock size={18} color={amber[700]} />}
          <View style={styles.flex}>
            <AppText variant="caption" tone="muted">
              {T.verification}
            </AppText>
            <AppText variant="small" weight="bold" style={{ color: verified ? emerald[800] : amber[900] }}>
              {verification.title}
            </AppText>
            <AppText variant="caption" style={{ color: verified ? emerald[800] : amber[800] }}>
              {verification.description}
            </AppText>
          </View>
        </View>
      </DetailSection>

      {/* Coordonnées */}
      <DetailSection
        title={T.contactTitle}
        icon={<Phone size={18} color={forest[700]} />}
        aside={<EditLink label="Modifier les coordonnées" onPress={edit} />}
      >
        <AppText variant="caption" tone="muted">
          {T.contactSubtitle}
        </AppText>
        <ContactRow
          label={T.phone}
          value={phone}
          Icon={Phone}
          href={phone ? `tel:${phone.replace(/\s/g, "")}` : null}
        />
        <ContactRow label={T.email} value={email} Icon={Mail} href={email ? `mailto:${email}` : null} />
      </DetailSection>

      <DetailSection
        title={T.territoryTitle}
        icon={<MapPin size={18} color={forest[700]} />}
        aside={<EditLink label="Modifier la localisation" onPress={edit} />}
      >
        <AppText variant="caption" tone="muted">
          {T.territorySubtitle}
        </AppText>
        <InfoRow
          label={T.country}
          value={profile.countryName ? `${profile.countryName}${profile.countryCode ? ` (${profile.countryCode})` : ""}` : T.notProvided}
          layout="stacked"
        />
        <InfoRow label={T.province} value={provinceText} layout="stacked" emphasis />
        <InfoRow label={T.city} value={profile.city || T.notSpecified} layout="stacked" />
        <View style={styles.block}>
          <AppText variant="small" tone="muted">
            {T.address}
          </AppText>
          {profile.address ? (
            <AppText variant="body" weight="medium">
              {profile.address}
            </AppText>
          ) : (
            <AppText variant="small" tone="muted" style={styles.italic}>
              {T.noAddress}
            </AppText>
          )}
        </View>
      </DetailSection>

      {/* Activité */}
      <DetailSection title={T.activityTitle} icon={<Activity size={18} color={forest[700]} />}>
        {countersMissing ? (
          <StatusNotice variant="unavailable" title={T.countersUnavailableTitle} description={T.countersUnavailable} />
        ) : null}
        <QuickLink
          label={T.productions}
          hint={T.productionsHint}
          Icon={Sprout}
          count={profile.productionsCount}
          onPress={() => router.navigate(companyRoutes.productions)}
        />
        <QuickLink
          label={T.campaigns}
          hint={T.campaignsHint}
          Icon={Megaphone}
          count={profile.campaignsCount}
          onPress={() => router.navigate(companyRoutes.campaigns)}
        />
        <QuickLink
          label={T.orders}
          hint={T.ordersHint}
          Icon={ShoppingBag}
          count={profile.ordersCount}
          onPress={() => router.navigate(companyRoutes.orders)}
        />
        <View style={styles.rule}>
          <Info size={16} color={forest[700]} />
          <View style={styles.flex}>
            <AppText variant="caption" weight="bold" style={styles.ruleText}>
              {T.transparencyTitle}
            </AppText>
            <AppText variant="caption" style={styles.ruleText}>
              {T.transparency}
            </AppText>
          </View>
        </View>
      </DetailSection>

      {/* Sécurité et session */}
      <DetailSection title={T.accountTitle} icon={<User size={18} color={forest[700]} />}>
        <InfoRow label={T.fullName} value={profile.fullName || T.notProvided} layout="stacked" emphasis />
        <InfoRow label={T.personalPhone} value={profile.personalPhone || T.notProvided} layout="stacked" />
      </DetailSection>

      <DetailSection title={T.sessionTitle} icon={<ShieldCheck size={18} color={forest[700]} />}>
        <AppText variant="caption" tone="muted">
          {T.sessionSubtitle}
        </AppText>
        <View style={styles.block}>
          <AppText variant="small" tone="muted">
            {T.accountId}
          </AppText>
          <AppText variant="caption" selectable accessibilityHint="Appui long pour copier l'identifiant" style={styles.mono}>
            {profile.userId}
          </AppText>
        </View>
        <InfoRow label={T.accountEmail} value={profile.accountEmail || T.notProvided} layout="stacked" />
        <View style={styles.pending}>
          <KeyRound size={16} color={gray[500]} />
          <AppText variant="caption" tone="muted" style={styles.flex}>
            {T.webOnly}
          </AppText>
        </View>
        <View style={styles.pending}>
          <ShieldCheck size={16} color={gray[500]} />
          <AppText variant="caption" tone="muted" style={styles.flex}>
            {T.editRights}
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
}: {
  label: string;
  value: string | null;
  Icon: LucideIcon;
  href: string | null;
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
          {T.notProvided}
        </AppText>
      )}
    </View>
  );
}

function QuickLink({
  label,
  hint,
  Icon,
  count,
  onPress,
}: {
  label: string;
  hint: string;
  Icon: LucideIcon;
  /** Nombre lu ; `null` : lecture en échec (« Indisponible »). */
  count: number | null;
  onPress: () => void;
}) {
  const countText = count === null ? "Indisponible" : String(count);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`${label}, ${hint} : ${countText}`}
      style={styles.quick}
    >
      <Icon size={18} color={forest[700]} />
      <View style={styles.flex}>
        <AppText variant="body" weight="semibold">
          {label}
        </AppText>
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      </View>
      <View style={styles.count}>
        <AppText variant="caption" weight="bold" tone={count === null ? "muted" : "secondary"} style={styles.countText}>
          {countText}
        </AppText>
      </View>
      <ChevronRight size={18} color={gray[400]} />
    </PressableScale>
  );
}

function SignOutBlock() {
  const { signingOut, error, confirmSignOut } = useSignOut("Société");
  return (
    <View style={styles.signOut}>
      {error ? <StatusNotice variant="error" title="Déconnexion impossible" description={error} /> : null}
      <Button
        label={T.signOut}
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
  slug: {
    alignSelf: "flex-start",
    fontFamily: "monospace",
    color: gray[700],
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: gray[100],
  },
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  flex: { flex: 1 },
  block: { gap: spacing.xs },
  italic: { fontStyle: "italic" },
  mono: { fontFamily: "monospace", color: gray[700] },
  verification: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  verified: { borderColor: emerald[200], backgroundColor: emerald[50] },
  registered: { borderColor: amber[200], backgroundColor: amber[50] },
  rule: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: forest[200],
    backgroundColor: forest[50],
  },
  ruleText: { color: forest[900] },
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
    paddingVertical: spacing.sm,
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

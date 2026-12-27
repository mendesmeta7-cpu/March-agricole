import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import {
  Activity,
  Building2,
  Calendar,
  Clock,
  FileText,
  Info,
  KeyRound,
  Mail,
  MapPin,
  Megaphone,
  Pencil,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  User,
} from "lucide-react-native";

import { AccountSecuritySection } from "@/components/account/AccountSecuritySection";
import { PushCard } from "@/components/account/PushCard";
import { SoundTrialCard } from "@/components/account/SoundTrialCard";
import { ContactRow, EditLink, ProfileHeader, QuickLink, SignOutBlock } from "@/components/account/ProfileParts";
import { Chip, DetailSection, DetailState } from "@/components/reseller";
import { AppText, Button, Collapsible, InfoRow, Screen, StatusNotice } from "@/components/ui";
import {
  COMPANY_PROFILE_TEXTS as T,
  companyContactEmail,
  companyContactPhone,
  isCompanyVerified,
  verificationTexts,
  type CompanyProfile,
} from "@/domain/companyProfile";
import { useMyCompanyProfile } from "@/hooks/company";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import { formatDate } from "@/lib/format";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { amber, colors, emerald, fontFamily, forest, gray, iconSize, radius, spacing } from "@/theme";

/**
 * Profil de la société (CompanyProfileView du Web, S-08 du guide mobile). Les quatre onglets du Web
 * (Identité, Coordonnées, Activité, Sécurité et session) deviennent des sections successives.
 * Modification : écran dédié (CompanyEditProfileDrawer du Web). Les compteurs illisibles sont marqués
 * « Indisponible », jamais 0 (Lot 7 du Web). Les informations techniques du compte sont repliées.
 */
export default function CompanyProfileScreen() {
  const { state, reload } = useMyCompanyProfile();
  // Retour de l'écran de modification : relecture, comme router.refresh() du Web.
  useReloadOnFocus(reload);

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
      <PushCard place="profile" />
      <SoundTrialCard />
      <AccountSecuritySection />
      <SignOutBlock spaceName="Société" label={T.signOut} />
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
  const place = `${profile.city ? `${profile.city}, ` : ""}${provinceText}${profile.countryCode ? ` (${profile.countryCode})` : ""}`;
  const countersMissing =
    profile.productionsCount === null || profile.campaignsCount === null || profile.ordersCount === null;
  const edit = () => router.push(companyRoutes.profileEdit);

  return (
    <View style={styles.content}>
      {/* En-tête : logo, nom, vérification, identifiant public, rattachement */}
      <ProfileHeader
        space="company"
        name={profile.name}
        imageUri={profile.logoUrl}
        status={
          verified ? (
            <Chip label="Vérifiée" tone="forest" icon={() => <ShieldCheck size={iconSize.xs} color={emerald[600]} />} />
          ) : (
            <Chip label={verification.title} tone="warning" icon={() => <Clock size={iconSize.xs} color={amber[700]} />} />
          )
        }
        actions={
          <View style={styles.flex}>
            <Button
              label="Modifier le profil"
              fullWidth
              leftIcon={<Pencil size={iconSize.sm} color={colors.onPrimary} />}
              onPress={edit}
            />
          </View>
        }
      >
        {profile.slug ? (
          <AppText variant="caption" selectable style={styles.slug} accessibilityHint="Appui long pour copier l'identifiant">
            @{profile.slug}
          </AppText>
        ) : null}
        <View style={styles.facts}>
          <InfoRow label="Localisation" value={place} icon={<MapPin size={iconSize.sm} color={forest[600]} />} />
          {profile.fullName ? (
            <InfoRow label={T.accountTitle} value={profile.fullName} icon={<User size={iconSize.sm} color={gray[400]} />} />
          ) : null}
          {profile.createdAt ? (
            <InfoRow
              label="Membre depuis"
              value={formatDate(profile.createdAt, "monthYear")}
              icon={<Calendar size={iconSize.sm} color={gray[400]} />}
            />
          ) : null}
        </View>
      </ProfileHeader>

      {/* Identité */}
      <DetailSection
        title={T.presentationTitle}
        icon={<FileText size={iconSize.md} color={forest[700]} />}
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

      <DetailSection title={T.infoTitle} icon={<Building2 size={iconSize.md} color={forest[700]} />}>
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
        <View style={[styles.notice, verified ? styles.verified : styles.registered]}>
          {verified ? (
            <ShieldCheck size={iconSize.md} color={emerald[700]} />
          ) : (
            <Clock size={iconSize.md} color={amber[700]} />
          )}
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
        icon={<Phone size={iconSize.md} color={forest[700]} />}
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
          missing={T.notProvided}
        />
        <ContactRow label={T.email} value={email} Icon={Mail} href={email ? `mailto:${email}` : null} missing={T.notProvided} />
      </DetailSection>

      <DetailSection
        title={T.territoryTitle}
        icon={<MapPin size={iconSize.md} color={forest[700]} />}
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
      <DetailSection title={T.activityTitle} icon={<Activity size={iconSize.md} color={forest[700]} />}>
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
        <View style={[styles.notice, styles.rule]}>
          <Info size={iconSize.sm} color={forest[700]} />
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

      {/* Compte */}
      <DetailSection title={T.accountTitle} icon={<User size={iconSize.md} color={forest[700]} />}>
        <InfoRow label={T.fullName} value={profile.fullName || T.notProvided} layout="stacked" emphasis />
        <InfoRow label={T.personalPhone} value={profile.personalPhone || T.notProvided} layout="stacked" />
        <InfoRow label={T.accountEmail} value={profile.accountEmail || T.notProvided} layout="stacked" />
        <Collapsible title={T.sessionTitle} icon={<ShieldCheck size={iconSize.md} color={forest[700]} />} style={styles.more}>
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
          <View style={[styles.notice, styles.pending]}>
            <KeyRound size={iconSize.sm} color={gray[500]} />
            <AppText variant="caption" tone="muted" style={styles.flex}>
              {T.webOnly}
            </AppText>
          </View>
          <View style={[styles.notice, styles.pending]}>
            <ShieldCheck size={iconSize.sm} color={gray[500]} />
            <AppText variant="caption" tone="muted" style={styles.flex}>
              {T.editRights}
            </AppText>
          </View>
        </Collapsible>
      </DetailSection>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  flex: { flex: 1 },
  facts: { gap: spacing.sm },
  block: { gap: spacing.xs },
  italic: { fontStyle: "italic" },
  mono: { fontFamily: fontFamily.mono, color: gray[700] },
  slug: {
    alignSelf: "flex-start",
    fontFamily: fontFamily.mono,
    color: gray[700],
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: gray[100],
  },
  notice: { flexDirection: "row", gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
  verified: { borderColor: emerald[200], backgroundColor: emerald[50] },
  registered: { borderColor: amber[200], backgroundColor: amber[50] },
  rule: { borderColor: forest[200], backgroundColor: forest[50] },
  ruleText: { color: forest[900] },
  pending: { borderColor: gray[200], backgroundColor: gray[50] },
  more: { borderTopWidth: 1, borderTopColor: gray[100] },
});

import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import {
  Activity,
  Calendar,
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
  Store,
  User,
} from "lucide-react-native";

import { AccountSecuritySection } from "@/components/account/AccountSecuritySection";
import { PushCard } from "@/components/account/PushCard";
import { SoundTrialCard } from "@/components/account/SoundTrialCard";
import { ContactRow, EditLink, ProfileHeader, QuickLink, SignOutBlock } from "@/components/account/ProfileParts";
import { Chip, DetailSection, DetailState } from "@/components/reseller";
import { AppText, Button, Collapsible, InfoRow, Screen, StatusNotice } from "@/components/ui";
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
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import { formatDate, formatDateTime } from "@/lib/format";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, earth, emerald, fontFamily, forest, gray, iconSize, radius, spacing } from "@/theme";

/**
 * Mon profil (ResellerProfileView du Web, R-09 du guide mobile). Les quatre onglets du Web deviennent
 * des sections successives : établissement, coordonnées, territoire, accès rapides, compte et session.
 * Modifications : profil et territoire (écrans dédiés). Photo : sur le Web pour l'instant (envoi signé
 * par le serveur du Web), signalé sans bouton factice.
 */
export default function ResellerProfileScreen() {
  const { state, reload } = useResellerProfile();
  // Retour d'un écran de modification : relecture, comme router.refresh() du Web.
  useReloadOnFocus(reload);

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
      <PushCard place="profile" />
      <SoundTrialCard />
      <AccountSecuritySection />
      <SignOutBlock spaceName="Revendeur" />
    </Screen>
  );
}

function ProfileContent({ profile }: { profile: ResellerProfile }) {
  const router = useRouter();
  const displayName = resellerDisplayName(profile);
  const typeLabel = resellerTypeLabel(profile.resellerType);
  const typeDescription = resellerTypeDescription(profile.resellerType);
  const countersMissing = profile.ordersCount === null || profile.demandsCount === null;
  const edit = () => router.push(resellerRoutes.profileEdit);
  const editTerritory = () => router.push(resellerRoutes.profileTerritory);

  return (
    <View style={styles.content}>
      {/* En-tête : photo, identité, rattachement, actions principales */}
      <ProfileHeader
        space="reseller"
        name={displayName}
        imageUri={profile.avatarUrl}
        status={<Chip label="Compte actif" tone="forest" icon={() => <ShieldCheck size={iconSize.xs} color={emerald[600]} />} />}
        actions={
          <>
            <View style={styles.flex}>
              {/* « Modifier » seul : le libellé entier passait sur deux lignes à côté de « Territoire ». */}
              <Button
                label="Modifier"
                accessibilityLabel="Modifier le profil"
                fullWidth
                leftIcon={<Pencil size={iconSize.sm} color={colors.onPrimary} />}
                onPress={edit}
              />
            </View>
            <View style={styles.flex}>
              <Button
                label="Territoire"
                variant="outline"
                fullWidth
                leftIcon={<MapPin size={iconSize.sm} color={earth[700]} />}
                onPress={editTerritory}
              />
            </View>
          </>
        }
      >
        <View style={styles.facts}>
          <InfoRow label="Typologie d'achat" value={typeLabel} icon={<Store size={iconSize.sm} color={earth[700]} />} />
          <InfoRow label="Territoire" value={territoryShortLabel(profile)} icon={<MapPin size={iconSize.sm} color={earth[700]} />} />
          {profile.businessName && profile.fullName ? (
            <InfoRow label="Responsable du compte" value={profile.fullName} icon={<User size={iconSize.sm} color={gray[400]} />} />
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
        title="Établissement commercial"
        icon={<Store size={iconSize.md} color={forest[700]} />}
        aside={<EditLink label="Modifier l'établissement" onPress={edit} />}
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
        icon={<Phone size={iconSize.md} color={forest[700]} />}
        aside={<EditLink label="Modifier les coordonnées" onPress={edit} />}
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
        icon={<MapPin size={iconSize.md} color={earth[700]} />}
        aside={<EditLink label="Modifier le territoire" onPress={editTerritory} />}
      >
        <View style={[styles.notice, styles.rule]}>
          <Info size={iconSize.sm} color={forest[700]} />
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
      <DetailSection title="Accès rapides" icon={<Activity size={iconSize.md} color={forest[700]} />}>
        {countersMissing ? (
          <StatusNotice
            variant="unavailable"
            title="Compteurs indisponibles"
            description="Certains compteurs n'ont pas pu être chargés : ils sont marqués « Indisponible » au lieu d'un nombre."
          />
        ) : null}
        <QuickLink label="Mes commandes" Icon={ShoppingBag} count={profile.ordersCount} onPress={() => router.navigate(resellerRoutes.orders)} />
        <QuickLink label="Mes demandes" Icon={FileText} count={profile.demandsCount} onPress={() => router.navigate(resellerRoutes.demands)} />
        <QuickLink label="Campagnes" Icon={Megaphone} color={earth[700]} onPress={() => router.navigate(resellerRoutes.campaigns)} />
      </DetailSection>

      {/* Compte et session */}
      <DetailSection title="Compte utilisateur" icon={<ShieldCheck size={iconSize.md} color={forest[700]} />}>
        <InfoRow label="Rôle" value="Revendeur" layout="stacked" emphasis />
        <InfoRow
          label="Création du compte"
          value={profile.createdAt ? formatDateTime(profile.createdAt, "long") : "Non disponible"}
          layout="stacked"
        />
        <View style={[styles.notice, styles.pending]}>
          <KeyRound size={iconSize.sm} color={gray[500]} />
          <AppText variant="caption" tone="muted" style={styles.flex}>
            Photo de profil : à gérer depuis Radiza Web pour le moment (Mon profil). Mot de passe, sessions et
            suppression du compte : section « Sécurité et session », en bas de cette page.
          </AppText>
        </View>
        <Collapsible title="Identifiant du compte" style={styles.more}>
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
        </Collapsible>
      </DetailSection>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  flex: { flex: 1 },
  facts: { gap: spacing.sm },
  block: { gap: 2 },
  italic: { fontStyle: "italic" },
  mono: { fontFamily: fontFamily.mono, color: gray[700] },
  notice: { flexDirection: "row", gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
  rule: { borderColor: forest[200], backgroundColor: forest[50] },
  ruleText: { flex: 1, color: forest[900] },
  pending: { borderColor: gray[200], backgroundColor: gray[50] },
  more: { borderTopWidth: 1, borderTopColor: gray[100] },
});

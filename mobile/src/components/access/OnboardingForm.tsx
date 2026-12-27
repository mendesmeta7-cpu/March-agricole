import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Check, Info, LogOut, MapPin, ShieldCheck, Sparkles } from "lucide-react-native";

import { AppText, Button, ChoiceList, PressableScale, StatusNotice, TextField } from "@/components/ui";
import type { AccountType, OnboardingContext, ResellerType } from "@/domain/access";
import { buildOnboardingSubmission } from "@/domain/validation/access";
import { haptics } from "@/haptics";
import { services, type ServiceError } from "@/services";
import { colors, forest, gray, radius, spaceColors, spacing, touchTarget } from "@/theme";
import { AccountTypeCard } from "./AccountTypeCard";
import { ACCOUNT_TYPE_CONTENT, RESELLER_TYPE_OPTIONS } from "./accountTypeContent";
import { GeographyFields, type GeographyValue } from "./GeographyFields";

type Feedback = { kind: "validation"; message: string } | { kind: "service"; error: ServiceError } | null;

export interface OnboardingFormProps {
  context: OnboardingContext;
  /** Appelé après la finalisation acceptée par le serveur. */
  onCompleted: () => void | Promise<void>;
  /** « Changer de compte » : déconnexion. */
  onSignOut: () => void | Promise<void>;
}

/**
 * Finalisation de l'inscription, Société ou Revendeur (src/components/onboarding/OnboardingForm.tsx).
 * Type verrouillé : bandeau compact. Aucun type connu : sélection entre les deux cartes (BR-AUTH-03).
 * Le serveur reste seul juge du type de compte et crée le profil — jamais une production (BR-COMP-01 à 03).
 */
export function OnboardingForm({ context, onCompleted, onSignOut }: OnboardingFormProps) {
  const lockedRole = context.lockedRole;
  const [role, setRole] = useState<AccountType>(lockedRole ?? "company");

  const [phone, setPhone] = useState(context.phone ?? "");
  const [companyName, setCompanyName] = useState("");
  // Numéro PUBLIC de la Société : jamais prérempli avec le numéro privé du compte (décision du 2026-12-03).
  const [companyPhone, setCompanyPhone] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [companyDescription, setCompanyDescription] = useState("");
  const [businessName, setBusinessName] = useState(context.fullName ?? "");
  // Mission A5 (BR-RES-04) : aucun type présélectionné, le revendeur le choisit explicitement.
  const [resellerType, setResellerType] = useState<ResellerType | "">("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [geography, setGeography] = useState<GeographyValue>({ countryId: "", provinceId: "", city: "" });

  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const busy = submitting || signingOut;
  const displayName = context.fullName || "Utilisateur";

  const submit = async () => {
    setFeedback(null);
    const built = buildOnboardingSubmission({
      role,
      phone,
      countryId: geography.countryId,
      provinceId: geography.provinceId,
      city: geography.city,
      companyName,
      companyPhone,
      companyAddress,
      companyDescription,
      businessName,
      resellerType,
      deliveryAddress,
    });
    if (!built.ok) {
      haptics.warning();
      setFeedback({ kind: "validation", message: built.message });
      return;
    }
    setSubmitting(true);
    const result = await services.onboarding.complete(built.submission);
    if (!result.ok) {
      haptics.error();
      setSubmitting(false);
      setFeedback({ kind: "service", error: result.error });
      return;
    }
    haptics.success();
    await onCompleted();
    setSubmitting(false);
  };

  const signOut = async () => {
    setSigningOut(true);
    await onSignOut();
    setSigningOut(false);
  };

  return (
    <View style={styles.root}>
      {/* Bandeau utilisateur connecté */}
      <View style={styles.banner}>
        <View style={styles.bannerUser}>
          <View style={styles.avatar}>
            <AppText variant="label" weight="bold" style={{ color: forest[700] }}>
              {context.fullName ? context.fullName.charAt(0).toUpperCase() : "U"}
            </AppText>
          </View>
          <AppText variant="small" style={styles.flex}>
            <AppText variant="small" tone="muted">
              Connecté en tant que{" "}
            </AppText>
            <AppText variant="small" weight="semibold" style={{ color: forest[950] }}>
              {displayName}
            </AppText>
            {context.email ? (
              <AppText variant="caption" tone="muted">
                {"  "}({context.email})
              </AppText>
            ) : null}
          </AppText>
        </View>
        <PressableScale
          feedback="none"
          dimWhenDisabled
          accessibilityRole="button"
          accessibilityLabel="Changer de compte"
          accessibilityState={{ disabled: busy, busy: signingOut }}
          disabled={busy}
          onPress={() => void signOut()}
          style={({ pressed }) => [styles.signOut, pressed ? styles.signOutPressed : null]}
        >
          <LogOut size={16} color={colors.textMuted} />
          <AppText variant="small" weight="medium" tone="muted">
            Changer de compte
          </AppText>
        </PressableScale>
      </View>

      {/* Étape 1 : type de compte */}
      {lockedRole ? (
        <LockedRole role={lockedRole} />
      ) : (
        <View style={styles.section}>
          <StepTitle step={1} title="Choisissez votre type d'activité sur Radiza" />
          <View accessibilityRole="radiogroup" accessibilityLabel="Type d'activité" style={styles.section}>
            {(["company", "reseller"] as const).map((type) => (
              <AccountTypeCard
                key={type}
                type={type}
                context="onboarding"
                selected={role === type}
                onPress={() => {
                  if (type !== role) haptics.light();
                  setRole(type);
                }}
              />
            ))}
          </View>
        </View>
      )}

      {/* Étape 2 : informations et territoire */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <StepTitle
            step={2}
            title={role === "company" ? "Informations de votre société" : "Informations de votre commerce revendeur"}
          />
        </View>

        <TextField
          label={role === "company" ? "Votre numéro de téléphone personnel" : "Numéro de téléphone professionnel"}
          optional
          helper={
            role === "company"
              ? "Numéro privé de votre compte. Il n'est pas affiché sur la fiche de votre société."
              : "Votre numéro de contact pour vos échanges commerciaux sur Radiza."
          }
          value={phone}
          onChangeText={setPhone}
          placeholder="Ex : +243 81 234 5678"
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          editable={!busy}
        />

        {role === "company" ? (
          <>
            <TextField
              label="Dénomination / Raison sociale de la société"
              required
              helper="Le nom officiel de votre société, ferme ou coopérative."
              value={companyName}
              onChangeText={setCompanyName}
              placeholder={
                context.fullName
                  ? `Ex : ${context.fullName} SARL, Ferme de la Lukaya...`
                  : "Ex : Ferme Agro-Kwilu SARL, Plantations de la Lukaya..."
              }
              autoCapitalize="words"
              editable={!busy}
            />
            <TextField
              label="Téléphone public de la société"
              optional
              helper="Numéro de contact de la société pour vos partenaires. Distinct de votre numéro personnel."
              value={companyPhone}
              onChangeText={setCompanyPhone}
              placeholder="Ex : +243 81 234 5678"
              keyboardType="phone-pad"
              autoComplete="tel"
              editable={!busy}
            />
            <TextField
              label="Adresse de la société ou siège"
              optional
              helper="Adresse physique, route ou repère de la société."
              value={companyAddress}
              onChangeText={setCompanyAddress}
              placeholder="Ex : Route de Bandundu, Km 18"
              editable={!busy}
            />
            <TextField
              label="Description des activités"
              optional
              helper="Décrivez brièvement vos cultures principales, spécialités ou méthodes de travail."
              value={companyDescription}
              onChangeText={setCompanyDescription}
              placeholder="Ex : Exploitation agricole spécialisée dans la production de maïs blanc, manioc doux et maraîchage de saison avec livraison vers Kinshasa..."
              multiline
              editable={!busy}
            />
          </>
        ) : (
          <>
            <TextField
              label="Nom commercial / Enseigne"
              optional
              helper="Le nom commercial de votre point de vente (par défaut votre nom complet)."
              value={businessName}
              onChangeText={setBusinessName}
              placeholder="Ex : Établissements Mwana Mboka, Superette de l'Avenir..."
              autoCapitalize="words"
              editable={!busy}
            />
            <ChoiceList
              label="Type d'activité de distribution"
              required
              helper="Sélectionnez l'échelle principale de vos activités d'achat et vente."
              options={RESELLER_TYPE_OPTIONS}
              value={resellerType}
              onChange={setResellerType}
              disabled={busy}
              accentColor={spaceColors.reseller.solid}
            />
            <TextField
              label="Adresse habituelle de livraison / Dépôt"
              optional
              helper="Adresse de votre entrepôt, magasin ou point de déchargement."
              value={deliveryAddress}
              onChangeText={setDeliveryAddress}
              placeholder="Ex : Grand Marché, Allée 4, Dépôt n°12"
              editable={!busy}
            />
          </>
        )}

        <View style={styles.territory}>
          <View style={styles.territoryTitle}>
            <MapPin size={18} color={forest[700]} />
            <AppText variant="label" weight="bold" accessibilityRole="header">
              Territoire et Localisation Officielle
            </AppText>
          </View>
          <GeographyFields value={geography} onChange={setGeography} disabled={busy} />
          <View style={styles.territoryNote} accessibilityRole="summary">
            <Info size={18} color={forest[700]} />
            {role === "company" ? (
              <AppText variant="small" style={styles.noteText}>
                La <AppText variant="small" weight="bold" style={styles.noteStrong}>province</AppText> indiquée
                correspond à l'implantation principale de votre société. Vous pourrez configurer vos parcelles
                précises dans votre espace.
              </AppText>
            ) : (
              <AppText variant="small" style={styles.noteText}>
                <AppText variant="small" weight="bold" style={styles.noteStrong}>
                  Important pour les commandes :
                </AppText>{" "}
                Votre <AppText variant="small" weight="bold" style={styles.noteStrong}>province</AppText> est le
                critère juridique qui détermine votre éligibilité régionale pour commander sur les campagnes
                commerciales ouvertes dans votre zone.
              </AppText>
            )}
          </View>
        </View>
      </View>

      {feedback ? (
        <StatusNotice
          variant={feedback.kind === "service" && feedback.error.code === "NOT_CONNECTED" ? "notConnected" : "error"}
          title="Impossible de finaliser votre inscription"
          description={feedback.kind === "validation" ? feedback.message : feedback.error.message}
        />
      ) : null}

      <View style={styles.section}>
        <Button
          label="Finaliser la configuration & Accéder à mon espace"
          size="lg"
          fullWidth
          leftIcon={<Sparkles size={18} color={colors.onPrimary} />}
          loading={submitting}
          loadingLabel="Enregistrement et configuration de votre espace..."
          disabled={signingOut}
          onPress={() => void submit()}
        />
        <View style={styles.footer}>
          <ShieldCheck size={16} color={colors.success} />
          <AppText variant="caption" tone="muted" align="center">
            Inscription sur Radiza • Fournissez des informations exactes
          </AppText>
        </View>
      </View>
    </View>
  );
}

function StepTitle({ step, title }: { step: number; title: string }) {
  return (
    <View style={styles.stepTitle}>
      <View style={styles.stepNumber}>
        <AppText variant="caption" weight="bold" tone="onPrimary">
          {step}
        </AppText>
      </View>
      <AppText variant="lead" weight="bold" accessibilityRole="header" style={styles.flex}>
        {title}
      </AppText>
    </View>
  );
}

/** Type de compte déjà connu (verrouillé côté serveur) : bandeau compact, sans possibilité de changement. */
function LockedRole({ role }: { role: AccountType }) {
  const { Icon, name } = ACCOUNT_TYPE_CONTENT[role];
  const tint = spaceColors[role];
  return (
    <View style={styles.locked} accessible accessibilityLabel={`Type de compte : ${name}, sélectionné`}>
      <View style={[styles.lockedIcon, { backgroundColor: role === "company" ? forest[600] : tint.solid }]}>
        <Icon size={20} color={colors.onPrimary} />
      </View>
      <View style={styles.flex}>
        <AppText variant="caption" tone="muted" weight="medium">
          Type de compte
        </AppText>
        <AppText variant="small" weight="bold" numberOfLines={2}>
          {name}
        </AppText>
      </View>
      <View style={[styles.lockedPill, { backgroundColor: tint.iconBg }]}>
        <Check size={12} color={tint.badgeText} />
        <AppText variant="caption" weight="bold" style={{ color: tint.badgeText }}>
          Sélectionné
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl },
  flex: { flex: 1 },
  section: { gap: spacing.lg },
  banner: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: forest[100],
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  bannerUser: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: forest[100],
    alignItems: "center",
    justifyContent: "center",
  },
  signOut: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    gap: spacing.xs + 2,
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
  },
  signOutPressed: { backgroundColor: gray[100] },
  stepTitle: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    backgroundColor: forest[600],
    alignItems: "center",
    justifyContent: "center",
  },
  locked: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: gray[200],
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  lockedIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  lockedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  card: {
    gap: spacing.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: gray[200],
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  cardHeader: { paddingBottom: spacing.lg, borderBottomWidth: 1, borderBottomColor: gray[100] },
  territory: { gap: spacing.md, paddingTop: spacing.lg, borderTopWidth: 1, borderTopColor: gray[100] },
  territoryTitle: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  territoryNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 2,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: forest[100],
    borderRadius: radius.md,
    backgroundColor: forest[50],
  },
  noteText: { flex: 1, color: forest[900] },
  noteStrong: { color: forest[900] },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
});

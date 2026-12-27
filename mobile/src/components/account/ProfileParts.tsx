import type { ReactNode } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { ChevronRight, LogOut, Pencil, type LucideIcon } from "lucide-react-native";

import { AppText, Avatar, Button, GradientFill, PressableScale, StatusNotice, showToast } from "@/components/ui";
import type { AccountType } from "@/domain/access";
import { useSignOut } from "@/session/useSignOut";
import { avatarSize, colors, earth, forest, gray, iconSize, radius, shadow, spacing, touchTarget } from "@/theme";

/** Bandeau de l'en-tête : couleurs de l'espace, comme les en-têtes des tableaux de bord. */
const BAND: Record<AccountType, readonly { offset: number; color: string }[]> = {
  company: [
    { offset: 0, color: forest[900] },
    { offset: 0.5, color: forest[800] },
    { offset: 1, color: earth[900] },
  ],
  reseller: [
    { offset: 0, color: earth[900] },
    { offset: 0.5, color: earth[800] },
    { offset: 1, color: forest[900] },
  ],
};
const BAND_HEIGHT = 72;
const RING = 4;

export interface ProfileHeaderProps {
  space: AccountType;
  name: string;
  /** Logo de la société ou photo du revendeur ; sans image : icône ou initiales. */
  imageUri: string | null;
  /** État du compte, sous le nom (« Vérifiée », « Compte actif »). */
  status: ReactNode;
  /** Rattachement, ancienneté, responsable. */
  children: ReactNode;
  /** Actions principales du profil. */
  actions: ReactNode;
}

/** En-tête d'un profil (ADR-110) : image sur le bandeau de l'espace, nom, état, informations clés, actions. */
export function ProfileHeader({ space, name, imageUri, status, children, actions }: ProfileHeaderProps) {
  return (
    <View style={styles.card}>
      <View style={styles.band}>
        <GradientFill id={`profil-${space}`} stops={BAND[space]} direction="diagonal" />
      </View>
      <View style={styles.body}>
        <View style={styles.top}>
          <View style={[styles.ring, { borderRadius: space === "company" ? radius.lg + RING : radius.full }]}>
            <Avatar
              name={name}
              uri={imageUri}
              size={avatarSize.lg}
              kind={space === "company" ? "company" : "person"}
              tone={space === "company" ? "forest" : "earth"}
            />
          </View>
          <View style={styles.status}>{status}</View>
        </View>
        <AppText variant="title" weight="bold" accessibilityRole="header">
          {name}
        </AppText>
        {children}
        <View style={styles.actions}>{actions}</View>
      </View>
    </View>
  );
}

/** « Modifier » à droite d'un titre de section. */
export function EditLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale
      feedback="opacity"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={styles.editLink}
    >
      <Pencil size={iconSize.xs} color={forest[800]} />
      <AppText variant="small" weight="bold" style={styles.green}>
        Modifier
      </AppText>
    </PressableScale>
  );
}

/** Coordonnée appuyable (appel, e-mail), ou texte d'absence. */
export function ContactRow({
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
      showToast({
        tone: "error",
        title: "Action impossible",
        description: "Aucune application ne peut ouvrir ce lien sur ce téléphone.",
      });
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
          <Icon size={iconSize.sm} color={forest[600]} />
          <AppText variant="body" weight="semibold" numberOfLines={2} style={[styles.flex, styles.green]}>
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

/** Accès à une rubrique, avec son nombre d'éléments s'il a été lu. */
export function QuickLink({
  label,
  hint,
  Icon,
  color = forest[700],
  count,
  onPress,
}: {
  label: string;
  hint?: string;
  Icon: LucideIcon;
  color?: string;
  /** Nombre lu ; `null` : lecture en échec (« Indisponible ») ; absent : pas de compteur. */
  count?: number | null;
  onPress: () => void;
}) {
  const countText = count === undefined ? null : count === null ? "Indisponible" : String(count);
  const name = hint ? `${label}, ${hint}` : label;
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.99}
      accessibilityRole="link"
      accessibilityLabel={countText ? `${name} : ${countText}` : name}
      style={({ pressed }) => [styles.quick, pressed ? styles.quickPressed : null]}
    >
      <Icon size={iconSize.md} color={color} />
      <View style={styles.flex}>
        <AppText variant="body" weight="semibold">
          {label}
        </AppText>
        {hint ? (
          <AppText variant="caption" tone="muted">
            {hint}
          </AppText>
        ) : null}
      </View>
      {countText ? (
        <View style={styles.count}>
          <AppText variant="caption" weight="bold" tone={count === null ? "muted" : "secondary"} style={styles.tabular}>
            {countText}
          </AppText>
        </View>
      ) : null}
      <ChevronRight size={iconSize.md} color={gray[400]} />
    </PressableScale>
  );
}

/** Déconnexion, en bas des profils. */
export function SignOutBlock({ spaceName, label = "Se déconnecter" }: { spaceName: string; label?: string }) {
  const { signingOut, error, confirmSignOut } = useSignOut(spaceName);
  return (
    <View style={styles.signOut}>
      {error ? <StatusNotice variant="error" title="Déconnexion impossible" description={error} /> : null}
      <Button
        label={label}
        variant="outline"
        fullWidth
        loading={signingOut}
        loadingLabel="Déconnexion en cours..."
        leftIcon={<LogOut size={iconSize.md} color={colors.textSecondary} />}
        onPress={() => void confirmSignOut()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: "hidden",
    ...shadow.card,
  },
  band: { height: BAND_HEIGHT, overflow: "hidden", backgroundColor: forest[900] },
  body: { gap: spacing.md, padding: spacing.lg, paddingTop: 0 },
  top: { flexDirection: "row", alignItems: "flex-end", gap: spacing.md, marginTop: -(avatarSize.lg / 2 + RING) },
  ring: { padding: RING, backgroundColor: colors.surface },
  status: { flex: 1, alignItems: "flex-end", paddingBottom: spacing.xs },
  actions: { flexDirection: "row", gap: spacing.sm },
  editLink: { flexDirection: "row", alignItems: "center", gap: spacing.xs, minHeight: touchTarget - 16, paddingHorizontal: spacing.xs },
  green: { color: forest[800] },
  block: { gap: 2 },
  contact: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: touchTarget },
  flex: { flex: 1 },
  italic: { fontStyle: "italic" },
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
  quickPressed: { backgroundColor: gray[100] },
  count: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  tabular: { fontVariant: ["tabular-nums"] },
  signOut: { gap: spacing.md },
});

import { StyleSheet, View } from "react-native";
import { AlertCircle, AlertTriangle, CheckCircle2, CloudOff, Info, RotateCcw, WifiOff } from "lucide-react-native";

import { colors, radius, spacing } from "@/theme";
import { AppText } from "./AppText";
import { Button } from "./Button";
import { FadeIn } from "./FadeIn";

/**
 * - `notConnected` : service pas encore branché (ADR-072) ;
 * - `unavailable` : lecture en échec (DataUnavailableNotice du Web, ton avertissement) ;
 * - `offline` : le téléphone n'a pas joint le serveur ; la donnée n'est ni vide ni supprimée ;
 * - `error` : action refusée ou en échec (envoi d'un formulaire) ;
 * - `success` : résultat d'une action, quand il doit rester lisible (sinon showToast) ;
 * - `info` : simple information.
 */
type Variant = "notConnected" | "unavailable" | "offline" | "error" | "success" | "info";

export interface StatusNoticeProps {
  variant: Variant;
  title: string;
  description?: string;
  onRetry?: () => void;
  /** Nouvelle tentative en cours : le bouton « Réessayer » affiche son état occupé. */
  retrying?: boolean;
  /**
   * Apparition en fondu (par défaut) : l'avis arrive après une action ou un chargement.
   * `false` pour un avis présent dès l'ouverture de l'écran, déjà animée par la navigation.
   */
  appear?: boolean;
}

const look = {
  notConnected: { bg: colors.warningSoft, border: colors.warningBorder, icon: colors.warningIcon, Icon: CloudOff },
  unavailable: { bg: colors.warningSoft, border: colors.warningBorder, icon: colors.warningIcon, Icon: AlertTriangle },
  offline: { bg: colors.warningSoft, border: colors.warningBorder, icon: colors.warningIcon, Icon: WifiOff },
  error: { bg: colors.dangerSoft, border: colors.dangerBorder, icon: colors.danger, Icon: AlertCircle },
  success: { bg: colors.primarySoft, border: colors.border, icon: colors.success, Icon: CheckCircle2 },
  info: { bg: colors.primarySoft, border: colors.border, icon: colors.primary, Icon: Info },
} as const;

/**
 * Avis d'état : données non connectées, panne de lecture, hors connexion ou information.
 * Équivalent mobile de DataUnavailableNotice : une donnée non lue n'est jamais présentée comme vide.
 */
export function StatusNotice({ variant, title, description, onRetry, retrying = false, appear = true }: StatusNoticeProps) {
  const l = look[variant];
  const alerting = variant === "error" || variant === "unavailable" || variant === "offline";
  const notice = (
    <View
      accessibilityRole={alerting ? "alert" : "summary"}
      style={[styles.box, { backgroundColor: l.bg, borderColor: l.border }]}
    >
      <View style={styles.header}>
        <l.Icon size={20} color={l.icon} />
        <AppText variant="label" style={styles.title}>
          {title}
        </AppText>
      </View>
      {description ? (
        <AppText variant="small" tone="secondary">
          {description}
        </AppText>
      ) : null}
      {onRetry ? (
        <Button
          label="Réessayer"
          variant="outline"
          loading={retrying}
          loadingLabel="Nouvelle tentative..."
          leftIcon={<RotateCcw size={16} color={colors.textSecondary} />}
          onPress={onRetry}
        />
      ) : null}
    </View>
  );
  return appear ? <FadeIn>{notice}</FadeIn> : notice;
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  header: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  title: { flex: 1 },
});

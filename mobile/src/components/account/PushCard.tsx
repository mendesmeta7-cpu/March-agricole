import { useEffect, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { BellRing } from "lucide-react-native";

import { AppText, Button, Card, showToast } from "@/components/ui";
import { PUSH_TEXTS } from "@/domain/push";
import { push, usePushState } from "@/notifications/push";
import { pushPrompt } from "@/notifications/pushDevice";
import { forest, iconSize, radius, spacing } from "@/theme";

export interface PushCardProps {
  /**
   * - `dashboard` : proposée une fois, avec « Plus tard » ;
   * - `inbox` : page des notifications, tant qu'elles ne sont pas activées ;
   * - `profile` : toujours, avec l'état et l'accès aux réglages.
   */
  place: "dashboard" | "inbox" | "profile";
}

/**
 * Notifications sur ce téléphone (ADR-110) : une phrase dit à quoi elles servent AVANT la question
 * d'Android. Refuser ne bloque rien ; les réglages du téléphone restent accessibles d'ici. Rien ne
 * s'affiche dans une version qui ne reçoit pas les notifications.
 */
export function PushCard({ place }: PushCardProps) {
  const { status, busy, error } = usePushState();
  /** `true` tant que le choix « Plus tard » n'est pas relu : la carte n'apparaît pas pour disparaître. */
  const [postponed, setPostponed] = useState(place === "dashboard");

  useEffect(() => {
    if (place !== "dashboard") return;
    let active = true;
    pushPrompt
      .isPostponed()
      .then((value) => {
        if (active) setPostponed(value);
      })
      .catch(() => {
        // Choix illisible : rien n'est proposé ici ; la page des notifications et le profil le font.
      });
    return () => {
      active = false;
    };
  }, [place]);

  if (status === "checking" || status === "unsupported") return null;
  if (place === "dashboard" && (status !== "off" || postponed)) return null;
  if (place === "inbox" && status === "on") return null;

  const enable = async () => {
    if ((await push.enable()) === "on") {
      showToast({ title: PUSH_TEXTS.enabledTitle, description: PUSH_TEXTS.enabledDescription });
    }
  };
  const postpone = () => {
    setPostponed(true);
    void pushPrompt.postpone().catch(() => undefined);
  };

  return (
    <Card>
      <View style={styles.body}>
        <View style={styles.head}>
          <View style={styles.icon}>
            <BellRing size={iconSize.md} color={forest[700]} />
          </View>
          <View style={styles.text}>
            <AppText variant="body" weight="bold">
              {PUSH_TEXTS.title}
            </AppText>
            <AppText variant="small" tone="secondary">
              {status === "on" ? PUSH_TEXTS.on : status === "expo-go" ? PUSH_TEXTS.expoGo : PUSH_TEXTS.why}
            </AppText>
            {status === "on" ? (
              <AppText variant="caption" tone="muted">
                {PUSH_TEXTS.onDetail}
              </AppText>
            ) : null}
            {status === "blocked" ? (
              <AppText variant="small" weight="semibold">
                {PUSH_TEXTS.blocked}
              </AppText>
            ) : null}
            {status === "failed" ? (
              <AppText variant="small" weight="semibold" accessibilityLiveRegion="polite">
                {error ? `${PUSH_TEXTS.failed} ${error}` : PUSH_TEXTS.failed}
              </AppText>
            ) : null}
          </View>
        </View>
        {status === "off" || status === "failed" ? (
          <Button
            label={status === "failed" ? PUSH_TEXTS.retry : PUSH_TEXTS.enable}
            loading={busy}
            loadingLabel={PUSH_TEXTS.enabling}
            fullWidth
            onPress={() => void enable()}
          />
        ) : null}
        {place === "dashboard" ? <Button label={PUSH_TEXTS.later} variant="ghost" fullWidth onPress={postpone} /> : null}
        {status === "blocked" || status === "on" ? (
          <Button
            label={PUSH_TEXTS.settings}
            variant="outline"
            fullWidth
            onPress={() => void Linking.openSettings()}
          />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  head: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  icon: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: forest[50],
  },
  text: { flex: 1, gap: spacing.xs },
});

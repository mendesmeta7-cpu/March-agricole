import { useEffect, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { Volume2 } from "lucide-react-native";

import { AppText, Button, Card, SelectField } from "@/components/ui";
import { PHONE_SOUND, TRIAL_DELAY_SECONDS, TRIAL_TEXTS, chosenSound, type TrialOutcome, type TrialSound } from "@/domain/soundTrial";
import { push } from "@/notifications/push";
import { soundTrial } from "@/notifications/pushDevice";
import { forest, iconSize, radius, spacing } from "@/theme";

/**
 * Essai du son des notifications (ADR-111) : seulement dans Radiza Essai installée. Un son choisi, un vrai
 * message d'Android cinq secondes plus tard, le temps de verrouiller le téléphone. Le son choisi vaut aussi
 * pour les notifications reçues sur ce téléphone.
 */
export function SoundTrialCard() {
  const [sound, setSound] = useState<TrialSound>(PHONE_SOUND);
  const [outcome, setOutcome] = useState<TrialOutcome | null>(null);
  /** Du toucher jusqu'à l'arrivée de la notification : un essai à la fois. */
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let active = true;
    void soundTrial.chosen().then((value) => {
      if (active) setSound(value);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setPlaying(false), TRIAL_DELAY_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [playing]);

  if (soundTrial.sounds.length === 0) return null;

  const choose = (id: string) => {
    const next = chosenSound(id, soundTrial.sounds);
    setSound(next);
    setOutcome(null);
    // Un autre son est un autre canal : le serveur l'apprend, si les notifications sont activées.
    void soundTrial
      .choose(next)
      .then(() => push.registerAgain())
      .catch(() => undefined);
  };

  const play = async () => {
    setPlaying(true);
    const result = await soundTrial.play(sound).catch((): TrialOutcome => "blocked");
    setOutcome(result);
    if (result === "blocked") setPlaying(false);
    // Autorisation accordée à l'instant : la carte « Notifications sur ce téléphone » se met à jour.
    void push.resume();
  };

  return (
    <Card>
      <View style={styles.body}>
        <View style={styles.head}>
          <View style={styles.icon}>
            <Volume2 size={iconSize.md} color={forest[700]} />
          </View>
          <View style={styles.text}>
            <AppText variant="body" weight="bold">
              {TRIAL_TEXTS.title}
            </AppText>
            <AppText variant="small" tone="secondary">
              {TRIAL_TEXTS.why}
            </AppText>
          </View>
        </View>
        <SelectField
          label={TRIAL_TEXTS.field}
          options={soundTrial.sounds.map(({ id, label }) => ({ value: id, label }))}
          value={sound.id}
          onChange={choose}
          disabled={playing}
        />
        <Button label={TRIAL_TEXTS.play} fullWidth disabled={playing} onPress={() => void play()} />
        {outcome ? (
          <AppText variant="small" weight="semibold" accessibilityLiveRegion="polite">
            {TRIAL_TEXTS.outcome[outcome]}
          </AppText>
        ) : null}
        {outcome === "blocked" || outcome === "muted" ? (
          <Button label={TRIAL_TEXTS.settings} variant="outline" fullWidth onPress={() => void Linking.openSettings()} />
        ) : null}
        <AppText variant="caption" tone="muted">
          {TRIAL_TEXTS.help}
        </AppText>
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

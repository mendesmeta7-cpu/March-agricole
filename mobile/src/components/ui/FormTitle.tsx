import { StyleSheet, View } from "react-native";

import { spacing } from "@/theme";
import { AppText } from "./AppText";

/** Titre d'un formulaire et, au-dessous, ce qu'il permet de faire. */
export function FormTitle({ title, description }: { title: string; description?: string }) {
  return (
    <View style={styles.block}>
      <AppText variant="title" accessibilityRole="header">
        {title}
      </AppText>
      {description ? (
        <AppText variant="small" tone="muted">
          {description}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ block: { gap: spacing.xs } });

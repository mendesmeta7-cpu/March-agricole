import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";

import { AppText } from "@/components/ui";
import { profileInitials } from "@/domain/profile";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { optimizedImageUrl } from "@/lib/imageUrl";
import { forest, motion } from "@/theme";

/**
 * Avatar du profil (ResellerProfileView du Web) : photo enregistrée, sinon initiales sur fond vert.
 * Une photo illisible laisse place aux initiales : jamais d'image inventée.
 */
export function ProfileAvatar({ name, uri, size = 80 }: { name: string; uri: string | null; size?: number }) {
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.frame, round]} accessible accessibilityRole="image" accessibilityLabel={`Photo de profil de ${name}`}>
      {uri && !failed ? (
        <Image
          source={{ uri: optimizedImageUrl(uri, { width: size * 3, height: size * 3, crop: "fill" }) }}
          contentFit="cover"
          transition={reduced ? 0 : motion.enter}
          onError={() => setFailed(true)}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <AppText weight="bold" style={[styles.initials, { fontSize: Math.round(size * 0.32) }]}>
          {profileInitials(name)}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: forest[200],
    backgroundColor: forest[100],
  },
  initials: { color: forest[800] },
});

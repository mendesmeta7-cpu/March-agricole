import { Stack } from "expo-router";

import { useStackAnimation } from "@/navigation/transitions";
import { colors } from "@/theme";

/**
 * Écrans d'accès : accueil, connexion, choix du compte, inscriptions Société et Revendeur,
 * mot de passe oublié, onboarding. Sans barre de titre : chaque écran porte son titre et ses liens
 * de retour, comme les pages du Web.
 */
export default function AuthLayout() {
  const animation = useStackAnimation("push");

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation,
      }}
    >
      <Stack.Screen name="welcome" />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="register/company" />
      <Stack.Screen name="register/reseller" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="resend-confirmation" />
      <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
    </Stack>
  );
}

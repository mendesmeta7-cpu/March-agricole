import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ConnectivityToasts } from "@/components/app/ConnectivityToasts";
import { EnvironmentMark } from "@/components/app/EnvironmentMark";
import { PushNotifications } from "@/components/app/PushNotifications";
import { ConfirmHost, ToastHost } from "@/components/ui";
import { useStackAnimation } from "@/navigation/transitions";
import { SessionProvider } from "@/session/SessionProvider";
import { colors } from "@/theme";

/**
 * Racine : zones sûres, session, pile de navigation sans en-tête (chaque espace gère le sien), puis le
 * suivi du réseau et des notifications du téléphone, et les emplacements uniques des confirmations et des
 * messages brefs (ADR-110).
 */
export default function RootLayout() {
  const animation = useStackAnimation("root");

  return (
    <SafeAreaProvider>
      <SessionProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation,
          }}
        />
        <EnvironmentMark />
        <ConnectivityToasts />
        <PushNotifications />
        <ConfirmHost />
        <ToastHost />
      </SessionProvider>
    </SafeAreaProvider>
  );
}

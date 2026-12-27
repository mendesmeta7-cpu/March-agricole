import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { usePathname, useRouter } from "expo-router";

import { showToast } from "@/components/ui";
import { PUSH_TEXTS, type PushSpace, type PushTarget } from "@/domain/push";
import { pushHref } from "@/navigation/pushRoutes";
import { push } from "@/notifications/push";
import { listenToPush } from "@/notifications/pushDevice";
import { notificationReceived, unreadMayHaveChanged } from "@/notifications/unreadSignal";
import { services } from "@/services";
import { useSession } from "@/session/SessionProvider";

/** Retours rapprochés (galerie, appareil photo, question d'Android) : une seule relecture. */
const RESUME_INTERVAL_MS = 30_000;

/** Même effet que l'ouverture depuis la liste : la notification est lue. Un échec la laisse non lue. */
async function markOpened(notificationId: string) {
  const result = await services.notifications.markRead(notificationId);
  if (result.ok) unreadMayHaveChanged();
}

/**
 * Notifications du téléphone (ADR-110), sans affichage propre :
 * - compte connecté : autorisation relue et téléphone enregistré, sans rien demander ;
 * - application ouverte : un message de l'application, la cloche et la liste relues ; pas de message si la
 *   liste est déjà à l'écran ;
 * - notification touchée, même application fermée : page concernée ouverte une fois la session lue et
 *   l'espace affiché ;
 * - retour au premier plan : autorisation relue ; cloche et liste aussi, une fois par demi-minute au plus.
 */
export function PushNotifications() {
  const router = useRouter();
  const pathname = usePathname();
  const { state } = useSession();
  const [pending, setPending] = useState<PushTarget | null>(null);

  const session = state.status === "ready" ? state.session : null;
  const space: PushSpace | null =
    session?.onboardingCompleted && (session.role === "company" || session.role === "reseller") ? session.role : null;
  const account = space ? (session?.userId ?? null) : null;
  const settled = state.status !== "loading";
  const inSpace = space !== null && (pathname === `/${space}` || pathname.startsWith(`/${space}/`));

  const screen = useRef({ space, pathname });
  screen.current = { space, pathname };

  useEffect(() => {
    if (settled) void push.setAccount(account);
  }, [settled, account]);

  useEffect(
    () =>
      listenToPush({
        onReceived: (target, shown) => {
          notificationReceived();
          const { space: current, pathname: path } = screen.current;
          if (!current || path === `/${current}/notifications`) return;
          showToast({
            tone: "notification",
            title: shown.title ?? "Radiza",
            description: shown.body ? `${shown.body} ${PUSH_TEXTS.open}` : PUSH_TEXTS.open,
            onPress: () => setPending(target),
          });
        },
        onOpened: setPending,
        onTokenChanged: () => void push.registerAgain(),
      }),
    []
  );

  useEffect(() => {
    let lastRead = Date.now();
    const subscription = AppState.addEventListener("change", (next) => {
      if (next !== "active") return;
      void push.resume();
      if (Date.now() - lastRead < RESUME_INTERVAL_MS) return;
      lastRead = Date.now();
      notificationReceived();
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!pending || !space || !inSpace) return;
    setPending(null);
    void markOpened(pending.notificationId);
    router.navigate(pushHref(space, pending));
  }, [pending, space, inSpace, router]);

  return null;
}

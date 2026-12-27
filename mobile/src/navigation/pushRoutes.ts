import type { Href } from "expo-router";

import { pushSpace, type PushSpace, type PushTarget } from "@/domain/push";
import { companyNotificationHref, companyRoutes } from "./companyRoutes";
import { notificationHref, resellerRoutes } from "./resellerRoutes";

/**
 * Page ouverte par une notification touchée sur le téléphone (ADR-110) : la même que depuis la liste. Une
 * notification destinée à l'autre espace (compte changé entre-temps) ouvre la liste du compte connecté ;
 * la base reste juge de ce qu'il peut lire.
 */
export function pushHref(space: PushSpace, target: PushTarget): Href {
  const intended = pushSpace(target);
  if (intended !== null && intended !== space) {
    return space === "company" ? companyRoutes.notifications : resellerRoutes.notifications;
  }
  return space === "company" ? companyNotificationHref(target) : notificationHref(target);
}

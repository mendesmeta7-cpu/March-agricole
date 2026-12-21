"use client";

import React, { useId, useRef } from "react";
import { X, AlertTriangle, CheckCircle2, Info, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import Button from "./Button";
import { useFocusTrap } from "./useFocusTrap";
import { useScrollLock } from "./useScrollLock";

export type DialogSize = "sm" | "md" | "lg" | "xl" | "2xl" | "full";

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: DialogSize;
  isDismissable?: boolean;
  showCloseButton?: boolean;
  className?: string;
  bodyClassName?: string;
  footerClassName?: string;
  /** Id d'un élément titre rendu dans le corps (si `title` n'est pas fourni) */
  ariaLabelledBy?: string;
  /** Id d'un élément descriptif rendu dans le corps (si `description` n'est pas fourni) */
  ariaDescribedBy?: string;
  /** Plein écran sous 640 px (ex. : scanner de QR code) — Lot UX/UI 5B */
  fullScreenOnMobile?: boolean;
}

const sizeWidthStyles: Record<DialogSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl sm:max-w-2xl",
  "2xl": "max-w-xl sm:max-w-3xl",
  full: "max-w-5xl",
};

export function Dialog({
  isOpen,
  onClose,
  title,
  description,
  icon,
  children,
  footer,
  size = "md",
  isDismissable = true,
  showCloseButton = true,
  className,
  bodyClassName,
  footerClassName,
  ariaLabelledBy,
  ariaDescribedBy,
  fullScreenOnMobile = false,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  // A11Y-03 : focus initial, piège Tab/Maj+Tab, Échap (surface la plus haute
  // uniquement) et restauration du focus vers le déclencheur à la fermeture.
  useFocusTrap(panelRef, {
    isOpen,
    onEscape: onClose,
    escapeEnabled: isDismissable,
  });

  // Verrouillage du défilement de la page arrière, compté (fenêtres imbriquées) — Lot UX/UI 5B
  useScrollLock(isOpen);

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain",
        fullScreenOnMobile ? "p-0 sm:p-4" : "p-3 sm:p-4"
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : ariaLabelledBy}
      aria-describedby={description ? descriptionId : ariaDescribedBy}
    >
      {/* Backdrop sombre avec flou doux */}
      <div
        className="fixed inset-0 bg-gray-950/45 backdrop-blur-[2px] transition-opacity duration-300 ease-out"
        onClick={() => isDismissable && onClose()}
        aria-hidden="true"
      />

      {/* Conteneur de la modale */}
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          "relative z-10 w-full bg-white focus:outline-none rounded-2xl sm:rounded-3xl shadow-2xl border border-gray-200/90 overflow-hidden flex flex-col my-auto max-h-[90vh]",
          "animate-modal-pop",
          sizeWidthStyles[size],
          fullScreenOnMobile && "max-sm:max-w-none max-sm:h-[100dvh] max-sm:max-h-none max-sm:rounded-none max-sm:border-0",
          className
        )}
      >
        {/* En-tête */}
        {(title || showCloseButton) && (
          <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-gray-100 flex items-start justify-between gap-4 shrink-0 bg-white">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2.5">
                {icon && (
                  <div className="w-9 h-9 rounded-xl bg-forest-50 text-forest-700 flex items-center justify-center shrink-0">
                    {icon}
                  </div>
                )}
                {typeof title === "string" ? (
                  <h2 id={titleId} className="text-base sm:text-lg font-bold text-gray-950 truncate tracking-tight">
                    {title}
                  </h2>
                ) : title ? (
                  <div id={titleId} className="contents">
                    {title}
                  </div>
                ) : null}
              </div>
              {description && (
                <p id={descriptionId} className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                  {description}
                </p>
              )}
            </div>

            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 sm:p-2 -mr-1.5 -mt-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors shrink-0"
                aria-label="Fermer la boîte de dialogue"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        )}

        {/* Corps défilable */}
        <div
          className={cn(
            "flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-6 space-y-4",
            bodyClassName
          )}
        >
          {children}
        </div>

        {/* Pied de page optionnel */}
        {footer && (
          <div
            className={cn(
              "px-5 py-3.5 sm:px-6 sm:py-4 border-t border-gray-100 bg-gray-50/70 shrink-0 flex items-center justify-end gap-3",
              footerClassName
            )}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// Composant d'aide pour les dialogues de confirmation
// -------------------------------------------------------------

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "destructive" | "warning" | "info" | "success";
  isLoading?: boolean;
  /** Contenu facultatif sous la description (ex. motif d'une demande, D-23). */
  children?: React.ReactNode;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Confirmer",
  cancelText = "Annuler",
  variant = "destructive",
  isLoading = false,
  children,
}: ConfirmDialogProps) {
  const iconMap = {
    destructive: <AlertTriangle className="w-5 h-5 text-rose-600" />,
    warning: <AlertCircle className="w-5 h-5 text-amber-600" />,
    info: <Info className="w-5 h-5 text-forest-700" />,
    success: <CheckCircle2 className="w-5 h-5 text-emerald-600" />,
  };

  const bgMap = {
    destructive: "bg-rose-50",
    warning: "bg-amber-50",
    info: "bg-forest-50",
    success: "bg-emerald-50",
  };

  const confirmTitleId = useId();
  const confirmDescriptionId = useId();

  const buttonVariant =
    variant === "destructive"
      ? "destructive"
      : variant === "success"
      ? "success"
      : variant === "warning"
      ? "earth"
      : "primary";

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      isDismissable={!isLoading}
      showCloseButton={!isLoading}
      ariaLabelledBy={confirmTitleId}
      ariaDescribedBy={confirmDescriptionId}
      footer={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelText}
          </Button>
          <Button
            variant={buttonVariant}
            size="sm"
            onClick={onConfirm}
            isLoading={isLoading}
          >
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-4 pt-1">
        <div
          className={cn(
            "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-2xs",
            bgMap[variant]
          )}
        >
          {iconMap[variant]}
        </div>
        <div className="space-y-1">
          <h3 id={confirmTitleId} className="text-base font-bold text-gray-950 tracking-tight">
            {title}
          </h3>
          <p id={confirmDescriptionId} className="text-xs sm:text-sm text-gray-600 leading-relaxed">
            {description}
          </p>
          {children}
        </div>
      </div>
    </Dialog>
  );
}

export { Dialog as Modal, type DialogProps as ModalProps };
export default Dialog;

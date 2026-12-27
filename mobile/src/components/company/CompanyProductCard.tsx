import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { Archive, Layers, Lock, Pencil, RotateCcw, Scale, Trash2 } from "lucide-react-native";

import { Chip, MediaImage } from "@/components/reseller";
import { AppText, Button, Card } from "@/components/ui";
import { CATALOG_TEXTS, productDisplayName, productUnitLabel, type CompanyProductItem } from "@/domain/companyCatalog";
import { formatQuantityWithUnit } from "@/lib/format";
import { colors, emerald, forest, gray, radius, spacing } from "@/theme";

export interface CompanyProductCardProps {
  item: CompanyProductItem;
  onEdit: (item: CompanyProductItem) => void;
  onToggle: (item: CompanyProductItem) => void;
  onDelete: (item: CompanyProductItem) => void;
  /** Envoi en cours pour ce produit. */
  busy: boolean;
  /** Un autre envoi est en cours : actions désactivées. */
  disabled: boolean;
}

/**
 * Carte d'un produit de la société (CompanyProductCard du Web) : photo (propre, sinon du
 * référentiel), nom et dénomination, catégorie, statut, unité, productions rattachées et volume
 * déclaré par unité, puis « Modifier », « Archiver » ou « Réactiver », « Supprimer ».
 */
export const CompanyProductCard = memo(function CompanyProductCard({ item, onEdit, onToggle, onDelete, busy, disabled }: CompanyProductCardProps) {
  const name = productDisplayName(item);
  const unit = productUnitLabel(item.unit) || productUnitLabel(item.product.defaultUnit) || "—";
  const volume = item.declaredVolumeByUnit
    .filter((u) => u.total !== 0)
    .map((u) => formatQuantityWithUnit(u.total, u.unitLabel))
    .join(" · ");
  const status = item.isActive ? CATALOG_TEXTS.active : CATALOG_TEXTS.inactive;

  return (
    <Card accessibilityLabel={`${name}, ${item.product.category}, ${status}`}>
      <View style={styles.body}>
        <View style={styles.head}>
          <MediaImage
            uri={item.imageUrl || item.product.imageUrl}
            label={name}
            placeholder="Visuel non spécifié"
            compact
            style={styles.image}
          />
          <View style={styles.flex}>
            <AppText variant="label" numberOfLines={2}>
              {name}
            </AppText>
            {item.customName ? (
              <AppText variant="caption" tone="muted" numberOfLines={2}>
                {CATALOG_TEXTS.catalogRef} {item.product.name}
              </AppText>
            ) : null}
            <View style={styles.chips}>
              <Chip label={item.product.category} tone="earth" />
              <Chip label={status} tone={item.isActive ? "forest" : "neutral"} />
              {item.imageUrl ? <Chip label={CATALOG_TEXTS.ownPhoto} tone="neutral" /> : null}
              {!item.product.isGlobal ? (
                <Chip label={CATALOG_TEXTS.privateProduct} tone="campaign" icon={(c) => <Lock size={12} color={c} />} />
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.metrics}>
          <View style={styles.metric}>
            <Scale size={16} color={forest[700]} />
            <View style={styles.flex}>
              <AppText variant="caption" tone="muted">
                {CATALOG_TEXTS.unit}
              </AppText>
              <AppText variant="small" weight="bold" numberOfLines={1}>
                {unit}
              </AppText>
            </View>
          </View>
          <View style={[styles.metric, styles.metricForest]}>
            <Layers size={16} color={forest[700]} />
            <View style={styles.flex}>
              <AppText variant="caption" style={{ color: forest[700] }}>
                {CATALOG_TEXTS.productions}
              </AppText>
              <AppText variant="small" weight="bold" style={{ color: forest[900] }}>
                {CATALOG_TEXTS.cycles(item.productionsCount)}
              </AppText>
            </View>
          </View>
        </View>

        {item.productionsCount > 0 ? (
          <View style={styles.volume}>
            <AppText variant="caption" style={{ color: emerald[700] }}>
              {CATALOG_TEXTS.declaredVolume}
            </AppText>
            <AppText variant="small" weight="bold" style={{ color: emerald[800] }}>
              {volume || "0"}
            </AppText>
          </View>
        ) : (
          <View style={styles.noCycle}>
            <AppText variant="caption" tone="secondary">
              {CATALOG_TEXTS.noCycle}
            </AppText>
            {item.isActive ? (
              <AppText variant="caption" weight="medium" style={{ color: forest[700] }}>
                {CATALOG_TEXTS.readyForProduction}
              </AppText>
            ) : null}
          </View>
        )}

        {item.description ? (
          <AppText variant="caption" tone="secondary" numberOfLines={3}>
            {item.description}
          </AppText>
        ) : null}

        {/* « Supprimer » sur sa ligne : à trois sur une ligne, les libellés touchaient les bords. */}
        <View style={styles.actions}>
          <View style={styles.action}>
            <Button
              label={CATALOG_TEXTS.edit}
              variant="secondary"
              fullWidth
              disabled={disabled}
              leftIcon={<Pencil size={16} color={forest[700]} />}
              onPress={() => onEdit(item)}
            />
          </View>
          <View style={styles.action}>
            <Button
              label={item.isActive ? CATALOG_TEXTS.archive : CATALOG_TEXTS.reactivate}
              variant="outline"
              fullWidth
              loading={busy}
              disabled={disabled && !busy}
              leftIcon={
                item.isActive ? <Archive size={16} color={colors.text} /> : <RotateCcw size={16} color={colors.text} />
              }
              accessibilityHint={item.isActive ? "Archiver ce produit" : "Réactiver ce produit"}
              onPress={() => onToggle(item)}
            />
          </View>
          <View style={styles.remove}>
            <Button
              label={CATALOG_TEXTS.remove}
              variant="ghost"
              fullWidth
              disabled={disabled}
              leftIcon={<Trash2 size={16} color={colors.danger} />}
              accessibilityHint="Supprimer ce produit de la société"
              onPress={() => onDelete(item)}
            />
          </View>
        </View>
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { gap: spacing.md },
  head: { flexDirection: "row", gap: spacing.md },
  image: { width: 72, height: 72, borderRadius: radius.md },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.xs },
  metrics: { flexDirection: "row", gap: spacing.sm },
  metric: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[100],
    backgroundColor: gray[50],
  },
  metricForest: { borderColor: forest[100], backgroundColor: forest[50] },
  volume: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: emerald[200],
    backgroundColor: emerald[50],
  },
  noCycle: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: gray[200],
    backgroundColor: gray[50],
  },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  action: { flexGrow: 1, flexBasis: "40%" },
  remove: { flexBasis: "100%" },
});

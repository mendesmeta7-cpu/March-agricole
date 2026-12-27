import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop, Text as SvgText } from "react-native-svg";
import { Calendar, TrendingUp } from "lucide-react-native";

import { AppText, EmptyState, SegmentedControl, SelectField, StatusNotice } from "@/components/ui";
import type { DashboardBlock } from "@/domain/companyDashboard";
import {
  ALL_TREND_PRODUCTS,
  ALL_TREND_PRODUCTS_LABEL,
  CHART_UNAVAILABLE,
  TREND_MODE_OPTIONS,
  TREND_PERIMETER_OPTIONS,
  TREND_TEXTS,
  buildTrendView,
  monthLabel,
  trendMonthDetail,
  trendProducts,
  trendTotalText,
  type DemandTrend,
  type TrendMode,
  type TrendPerimeter,
  type TrendView,
} from "@/domain/companyInsights";
import { formatQuantity, unitLabel } from "@/lib/format";
import { colors, fontSize, forest, gray, iconSize, radius, spacing } from "@/theme";
import { ChipTabs } from "./ChipTabs";
import { DashboardCard } from "./DashboardCard";

const HEIGHT = 200;
const TOP = 26;
const RIGHT = 16;
const BOTTOM = 26;
const AXIS_COLOR = gray[600];

/**
 * « Évolution de la demande exprimée » (CompanyDemandTrendChart du Web) : six mois, une seule unité à la
 * fois sur sa propre échelle (BR-FIN-04). Sur le téléphone, le détail du mois touché s'affiche sous la
 * courbe, au lieu d'une infobulle que le doigt cacherait.
 */
export function DemandTrendCard({ trend }: { trend: DashboardBlock<DemandTrend> }) {
  if (!trend.ok) {
    return (
      <DashboardCard title={TREND_TEXTS.title} Icon={TrendingUp}>
        <StatusNotice variant="unavailable" title={CHART_UNAVAILABLE.title} description={CHART_UNAVAILABLE.description} />
      </DashboardCard>
    );
  }
  // Sans aucune demande dans la fenêtre, le graphique n'est pas affiché (Lot 6B du Web, D2).
  if (trend.data.historique.length === 0) return null;
  return <TrendContent trend={trend.data} />;
}

function TrendContent({ trend }: { trend: DemandTrend }) {
  const [perimeter, setPerimeter] = useState<TrendPerimeter>("actives");
  const [mode, setMode] = useState<TrendMode>("volume");
  const [productId, setProductId] = useState<string>(ALL_TREND_PRODUCTS);
  const [unitKey, setUnitKey] = useState<string | null>(null);
  const [month, setMonth] = useState<number | null>(null);

  const products = useMemo(
    () => [
      { value: ALL_TREND_PRODUCTS, label: ALL_TREND_PRODUCTS_LABEL },
      ...trendProducts(trend).map((p) => ({ value: p.id, label: p.name })),
    ],
    [trend]
  );
  const view = useMemo(
    () => buildTrendView(trend, { perimeter, productId, mode, unitKey }),
    [trend, perimeter, productId, mode, unitKey]
  );
  const multiUnit = view.selected !== null && view.series.length > 1;
  // Mois détaillé : celui qu'on a touché, sinon le mois en cours.
  const active = month ?? view.monthKeys.length - 1;
  const detail = trendMonthDetail(view, active);
  const empty = TREND_TEXTS.empty[perimeter];

  return (
    <DashboardCard title={TREND_TEXTS.title} subtitle={TREND_TEXTS.badge} Icon={TrendingUp}>
      <SegmentedControl label="Demandes représentées" options={TREND_PERIMETER_OPTIONS} value={perimeter} onChange={setPerimeter} />
      <AppText variant="caption" tone="muted">
        {TREND_TEXTS.descriptions[perimeter]}
      </AppText>
      <SegmentedControl label="Mesure" options={TREND_MODE_OPTIONS} value={mode} onChange={setMode} />
      {products.length > 2 ? <SelectField label="Produit" value={productId} onChange={setProductId} options={products} /> : null}
      {multiUnit && view.selected ? (
        <ChipTabs
          label="Unité affichée"
          tabs={view.series.map((s) => ({ value: s.unitKey, label: unitLabel(s.unitLabel) }))}
          selected={view.selected.unitKey}
          onSelect={setUnitKey}
        />
      ) : null}

      {view.totalCount === 0 ? (
        <EmptyState icon={<Calendar size={iconSize.hero} color={forest[600]} />} title={empty.title} description={empty.description} />
      ) : (
        <>
          <TrendChart view={view} active={active} onSelect={setMonth} />
          <View style={styles.detail} accessibilityLiveRegion="polite">
            <AppText variant="small" weight="bold">
              {detail.month} : {detail.main}
            </AppText>
            {detail.lines.map((line) => (
              <AppText key={line} variant="caption" tone="muted">
                {line}
              </AppText>
            ))}
          </View>
          <View style={styles.footer}>
            <AppText variant="small" tone="muted">
              {TREND_TEXTS.total} : <AppText variant="small" weight="bold">{trendTotalText(view)}</AppText>
            </AppText>
            <AppText variant="caption" tone="muted">
              {multiUnit ? TREND_TEXTS.oneUnit : TREND_TEXTS.hint}
            </AppText>
          </View>
        </>
      )}
    </DashboardCard>
  );
}

function TrendChart({ view, active, onSelect }: { view: TrendView; active: number; onSelect: (month: number) => void }) {
  const [width, setWidth] = useState(0);
  const labels = view.scale.ticks.map((tick) => formatQuantity(tick));
  const left = Math.min(84, Math.max(30, Math.max(...labels.map((l) => l.length)) * 7 + 12));
  const innerHeight = HEIGHT - TOP - BOTTOM;
  const bottom = TOP + innerHeight;
  const step = view.monthKeys.length > 1 ? (width - left - RIGHT) / (view.monthKeys.length - 1) : 0;
  const y = (value: number) => bottom - (value / view.scale.max) * innerHeight;
  const points = view.values.map((value, i) => ({ x: left + i * step, y: y(value) }));

  // Courbe lissée du Web : tangentes horizontales, jamais au-dessus ni au-dessous des valeurs réelles.
  const line = points.reduce((path, point, i) => {
    const previous = points[i - 1];
    if (!previous) return `M ${point.x} ${point.y}`;
    const middle = (previous.x + point.x) / 2;
    return `${path} C ${middle} ${previous.y}, ${middle} ${point.y}, ${point.x} ${point.y}`;
  }, "");
  const first = points[0];
  const last = points[points.length - 1];
  const selected = points[active];

  return (
    <View style={styles.chart} onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))}>
      {width > 0 && first && last ? (
        <>
          <Svg width={width} height={HEIGHT} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Defs>
              <LinearGradient id="tendance" x1="0" y1="0" x2="0" y2="1">
                <Stop offset={0} stopColor={forest[700]} stopOpacity={0.28} />
                <Stop offset={1} stopColor={forest[700]} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <SvgText x={0} y={12} fontSize={fontSize.caption} fontWeight="600" fill={AXIS_COLOR}>
              {view.selected ? `En ${unitLabel(view.selected.unitLabel, 2)}` : "Nombre de demandes"}
            </SvgText>
            {view.scale.ticks.map((tick, i) => (
              <G key={tick}>
                <Line x1={left} x2={width - RIGHT} y1={y(tick)} y2={y(tick)} stroke={gray[100]} strokeWidth={1} />
                <SvgText x={left - 8} y={y(tick) + 4} textAnchor="end" fontSize={fontSize.caption} fill={AXIS_COLOR}>
                  {labels[i]}
                </SvgText>
              </G>
            ))}
            {selected ? <Line x1={selected.x} x2={selected.x} y1={TOP} y2={bottom} stroke={gray[300]} strokeWidth={1} /> : null}
            <Path d={`${line} L ${last.x} ${bottom} L ${first.x} ${bottom} Z`} fill="url(#tendance)" />
            <Path d={line} fill="none" stroke={forest[700]} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            {points.map((point, i) => (
              <G key={view.monthKeys[i]}>
                <Circle
                  cx={point.x}
                  cy={point.y}
                  r={i === active ? 6 : 4}
                  fill={i === active ? forest[900] : colors.surface}
                  stroke={i === active ? colors.surface : forest[700]}
                  strokeWidth={2}
                />
                <SvgText
                  x={point.x}
                  y={HEIGHT - 6}
                  textAnchor="middle"
                  fontSize={fontSize.caption}
                  fontWeight={i === active ? "700" : "400"}
                  fill={i === active ? colors.text : AXIS_COLOR}
                >
                  {monthLabel(view.monthKeys[i] ?? "")}
                </SvgText>
              </G>
            ))}
          </Svg>
          {/* Une zone par mois, sur toute la hauteur : plus large que le point à toucher. */}
          {points.map((point, i) => {
            const from = i === 0 ? 0 : point.x - step / 2;
            const to = i === points.length - 1 ? width : point.x + step / 2;
            const detail = trendMonthDetail(view, i);
            return (
              <Pressable
                key={view.monthKeys[i]}
                accessibilityRole="button"
                accessibilityState={{ selected: i === active }}
                accessibilityLabel={`${detail.month} : ${[detail.main, ...detail.lines].join(", ")}`}
                onPress={() => onSelect(i)}
                style={[styles.zone, { left: from, width: to - from }]}
              />
            );
          })}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { height: HEIGHT },
  zone: { position: "absolute", top: 0, bottom: 0 },
  detail: {
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
  },
  footer: { gap: 2, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: gray[100] },
});

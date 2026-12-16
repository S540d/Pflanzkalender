import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../contexts/LanguageContext';
import { getPlantDisplayName } from '../constants/plantNames';
import { getActivityDisplayLabel } from '../utils/activityLabel';
import { Card } from './ui';
import { spacing } from '../constants/designTokens';
import type { GardenStats as GardenStatsData } from '../utils/gardenStats';

interface Props {
  stats: GardenStatsData;
  currentHalfMonth: number;
}

const BAR_MAX_HEIGHT = 48;

/** Kompakte Garten-Übersicht: Halbmonat, Pflanzen je Kategorie, Aktivitäten über das Jahr. */
export const GardenStats: React.FC<Props> = ({ stats, currentHalfMonth }) => {
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const monthNames = t('agenda.months') as string[];
  const max = Math.max(1, ...stats.perHalfMonth);

  const summary = String(t('stats.summary'))
    .replace('{period}', monthNames[currentHalfMonth])
    .replace('{activities}', String(stats.currentActivityCount))
    .replace('{plants}', String(stats.currentPlantCount));

  return (
    <Card elevation={1} padding={spacing.md} style={styles.card} testID="garden-stats">
      <Text style={[styles.summary, { color: theme.text }]} testID="garden-stats-summary">
        {summary}
        {stats.currentActivityCount > 0
          ? ` · ${String(t('stats.done')).replace('{count}', String(stats.currentDoneCount))}`
          : ''}
      </Text>
      <Text style={[styles.meta, { color: theme.textSecondary }]} testID="garden-stats-plants">
        {String(t('stats.plants'))
          .replace('{total}', String(stats.plantCount))
          .replace('{vegetable}', String(stats.byCategory.vegetable))
          .replace('{flower}', String(stats.byCategory.flower))
          .replace('{tree}', String(stats.byCategory.tree))}
      </Text>
      <View style={styles.bars} accessibilityLabel={String(t('stats.chartLabel'))}>
        {stats.perHalfMonth.map((count, i) => (
          <View
            key={i}
            testID={`garden-stats-bar-${i}`}
            style={[
              styles.bar,
              {
                height: Math.max(2, (count / max) * BAR_MAX_HEIGHT),
                backgroundColor: i === currentHalfMonth ? theme.primary : theme.border,
              },
            ]}
          />
        ))}
      </View>
      {stats.nextActivity && (
        <Text style={[styles.meta, { color: theme.textSecondary }]} testID="garden-stats-next">
          {String(t(stats.nextActivity.nextYear ? 'stats.nextYear' : 'stats.next'))
            .replace('{plant}', getPlantDisplayName(stats.nextActivity.plant.name, language))
            .replace('{activity}', getActivityDisplayLabel(stats.nextActivity.activity, t))
            .replace('{period}', monthNames[stats.nextActivity.startMonth])}
        </Text>
      )}
      {stats.busiestHalfMonth !== null && (
        <Text style={[styles.meta, { color: theme.textSecondary }]} testID="garden-stats-busiest">
          {String(t('stats.busiest'))
            .replace('{period}', monthNames[stats.busiestHalfMonth])
            .replace('{count}', String(stats.perHalfMonth[stats.busiestHalfMonth]))}
        </Text>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { marginHorizontal: spacing.lg, marginTop: spacing.sm, gap: spacing.xs },
  summary: { fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 12 },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: BAR_MAX_HEIGHT,
    marginVertical: spacing.sm,
  },
  bar: { flex: 1, borderRadius: 2 },
});

import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SessionTagIcon } from '@/components/icons/tempo-icons';
import { TEMPO_COLORS, TEMPO_FONTS } from '@/constants/moods';
import type { SessionRecord } from '@/context/session-context';
import { useTags } from '@/context/tag-context';
import { getTagDistribution } from '@/utils/history-stats';

interface TagDistributionCardProps {
  sessions: readonly SessionRecord[];
}

export function TagDistributionCard({ sessions }: TagDistributionCardProps) {
  const stats = useMemo(() => getTagDistribution(sessions), [sessions]);
  const { getTagIcon } = useTags();

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Tag Distribution</Text>
      <View style={styles.divider} />

      {stats.length === 0 ? (
        <Text style={styles.emptyText}>No sessions recorded yet.</Text>
      ) : (
        <View style={styles.list}>
          {stats.map((item) => (
            <View key={item.tag} style={styles.rowBlock}>
              <View style={styles.rowHeader}>
                <View style={styles.tagLabelRow}>
                  <SessionTagIcon
                    iconId={getTagIcon(item.tag)}
                    size={14}
                    color={TEMPO_COLORS.ink}
                  />
                  <Text style={styles.tagName}>{item.tag}</Text>
                </View>
                <Text style={styles.tagPercent}>{item.percentage}%</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${item.percentage}%` }]} />
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#E9E6E0',
    borderRadius: 24,
    padding: 20,
  },
  cardTitle: {
    fontFamily: TEMPO_FONTS.serifRegular,
    fontSize: 20,
    lineHeight: 26,
    color: TEMPO_COLORS.ink,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(23, 23, 22, 0.16)',
    marginTop: 10,
    marginBottom: 16,
  },
  list: {
    gap: 14,
  },
  rowBlock: {
    gap: 6,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tagLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  tagName: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: TEMPO_COLORS.ink,
  },
  tagPercent: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 14,
    lineHeight: 20,
    color: TEMPO_COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(23, 23, 22, 0.1)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: TEMPO_COLORS.ink,
  },
  emptyText: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 14,
    color: '#5C5C57',
  },
});

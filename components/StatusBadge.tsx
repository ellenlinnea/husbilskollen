import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import type { RuleStatus } from '@/types/municipality';

interface StatusBadgeProps {
  status: RuleStatus;
  compact?: boolean;
}

/**
 * Färgkodad statusetikett som direkt visar hur strikta kommunens regler är.
 */
export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme];

  const paletteByStatus: Record<RuleStatus, { fg: string; bg: string }> = {
    standard: { fg: theme.statusStandard, bg: theme.statusStandardBg },
    restricted_zones: { fg: theme.statusZones, bg: theme.statusZonesBg },
    strict_ban: { fg: theme.statusStrict, bg: theme.statusStrictBg },
    unverified: { fg: theme.statusUnverified, bg: theme.statusUnverifiedBg },
  };

  const colors = paletteByStatus[status];

  return (
    <View
      style={[
        styles.badge,
        compact && styles.badgeCompact,
        { backgroundColor: colors.bg },
      ]}>
      <View style={[styles.dot, { backgroundColor: colors.fg }]} />
      <Text style={[styles.text, compact && styles.textCompact, { color: colors.fg }]}>
        {t(`status.${status}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeCompact: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  text: {
    fontSize: 13,
    fontWeight: '700',
  },
  textCompact: {
    fontSize: 12,
  },
});

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { radius, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { RoutePoint } from '../../types';
import { projectRoute } from '../../utils/geo';

interface RouteMapProps {
  route: RoutePoint[];
  width: number;
  height?: number;
  color?: string;
}

// A lightweight route sketch, not a real map -- there's no basemap, no
// street/terrain tiles, and no Mercator correction, just the tracked GPS
// points scaled to fill the box (see projectRoute in utils/geo.ts). Using
// react-native-maps here would require a Google Maps API key; this SVG
// approach needs nothing but the points we already recorded, at the cost of
// showing the route's shape only, with no geographic context.
export function RouteMap({ route, width, height = 200, color }: RouteMapProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const lineColor = color ?? colors.primary;
  const points = projectRoute(route, width, height);

  if (points.length < 2) {
    return (
      <View style={[styles.empty, { width, height }]}>
        <Text style={styles.emptyText}>No route recorded</Text>
      </View>
    );
  }

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const start = points[0];
  const end = points[points.length - 1];

  return (
    <View style={[styles.wrap, { width, height }]}>
      <Svg width={width} height={height}>
        <Polyline
          points={polylinePoints}
          fill="none"
          stroke={lineColor}
          strokeWidth={3}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <Circle cx={start.x} cy={start.y} r={5} fill={colors.success} />
        <Circle cx={end.x} cy={end.y} r={5} fill={colors.danger} />
      </Svg>
    </View>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
    wrap: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: radius.md,
      overflow: 'hidden',
    },
    empty: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyText: { ...typography.small, color: colors.textTertiary },
  });
}

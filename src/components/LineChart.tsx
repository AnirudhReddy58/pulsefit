import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

interface Point {
  label: string;
  value: number;
}

interface LineChartProps {
  data: Point[];
  width: number;
  height?: number;
  color?: string;
}

export function LineChart({ data, width, height = 160, color }: LineChartProps) {
  const { colors } = useTheme();
  const resolvedColor = color ?? colors.primary;
  if (data.length === 0) return <View style={{ width, height }} />;

  const padding = 24;
  const values = data.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const chartW = width - padding * 2;
  const chartH = height - padding * 2;

  const points = data.map((d, i) => {
    const x = padding + (data.length === 1 ? chartW / 2 : (i / (data.length - 1)) * chartW);
    const y = padding + chartH - ((d.value - min) / range) * chartH;
    return { x, y, value: d.value };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <Svg width={width} height={height}>
      <Line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke={colors.border} strokeWidth={1} />
      <Line
        x1={padding}
        y1={height - padding}
        x2={width - padding}
        y2={height - padding}
        stroke={colors.border}
        strokeWidth={1}
      />
      <Polyline points={polylinePoints} fill="none" stroke={resolvedColor} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <Circle key={i} cx={p.x} cy={p.y} r={3.5} fill={resolvedColor} />
      ))}
      {points.length > 0 && (
        <SvgText x={points[0].x} y={height - 6} fontSize={10} fill={colors.textTertiary} textAnchor="start">
          {data[0].label}
        </SvgText>
      )}
      {points.length > 1 && (
        <SvgText
          x={points[points.length - 1].x}
          y={height - 6}
          fontSize={10}
          fill={colors.textTertiary}
          textAnchor="end"
        >
          {data[data.length - 1].label}
        </SvgText>
      )}
    </Svg>
  );
}

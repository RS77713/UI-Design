import React, { useId, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Line, Path, Stop } from 'react-native-svg';
import { colors } from '../theme';

function makeChart(points, width, height) {
  const paddingX = 4;
  const paddingY = 5;
  const plotWidth = Math.max(1, width - paddingX * 2);
  const plotHeight = Math.max(1, height - paddingY * 2);
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = Math.max(1, max - min);

  const coordinates = points.map((value, index) => ({
    x: paddingX + (index / Math.max(1, points.length - 1)) * plotWidth,
    y: paddingY + (1 - (value - min) / range) * plotHeight,
  }));

  if (!coordinates.length) {
    return { linePath: '', areaPath: '', last: { x: 0, y: 0 } };
  }

  let linePath = `M ${coordinates[0].x} ${coordinates[0].y}`;
  for (let index = 0; index < coordinates.length - 1; index += 1) {
    const current = coordinates[index];
    const next = coordinates[index + 1];
    const middleX = (current.x + next.x) / 2;
    linePath += ` C ${middleX} ${current.y}, ${middleX} ${next.y}, ${next.x} ${next.y}`;
  }

  const last = coordinates[coordinates.length - 1];
  const areaPath = `${linePath} L ${last.x} ${height - 1} L ${coordinates[0].x} ${height - 1} Z`;
  return { linePath, areaPath, last };
}

export default function MiniChart({ points, width = 126, height = 50, negative = false }) {
  const rawId = useId();
  const gradientId = `chartFill${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const color = negative ? colors.negative : colors.positive;
  const { linePath, areaPath, last } = useMemo(() => makeChart(points, width, height), [points, width, height]);
  const strokeWidth = height >= 60 ? 2.6 : 2.1;

  return (
    <View
      style={[styles.wrap, { width, height }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={negative ? 'Demo price trend moving down' : 'Demo price trend moving up'}
    >
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity="0.24" />
            <Stop offset="1" stopColor={color} stopOpacity="0.015" />
          </LinearGradient>
        </Defs>
        <Line x1="4" y1={height * 0.72} x2={width - 4} y2={height * 0.72} stroke={colors.border} strokeWidth="1" opacity="0.7" />
        <Path d={areaPath} fill={`url(#${gradientId})`} />
        <Path d={linePath} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={last.x} cy={last.y} r={height >= 60 ? 3.3 : 2.7} fill={color} stroke={colors.surfaceRaised} strokeWidth="1.5" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
});

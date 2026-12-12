import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface IconProps {
  size?: number;
  color: string;
}

export function PlayIcon({ size = 16, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        d="M6.5 4.4C6.5 3.68 7.29 3.24 7.91 3.61L16.21 8.61C16.81 8.97 16.81 9.83 16.21 10.19L7.91 15.19C7.29 15.56 6.5 15.12 6.5 14.4V4.4Z"
        fill={color}
      />
    </Svg>
  );
}

export function PauseIcon({ size = 16, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Rect x={5} y={4} width={3.6} height={12} rx={1.4} fill={color} />
      <Rect x={11.4} y={4} width={3.6} height={12} rx={1.4} fill={color} />
    </Svg>
  );
}

export function StopIcon({ size = 15, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Rect x={4.5} y={4.5} width={11} height={11} rx={2.5} fill={color} />
    </Svg>
  );
}

export function TagIcon({ size = 15, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        d="M3.5 10.4V4.7C3.5 4.04 4.04 3.5 4.7 3.5H10.4C10.72 3.5 11.02 3.63 11.25 3.85L16.15 8.75C16.62 9.22 16.62 9.98 16.15 10.45L10.45 16.15C9.98 16.62 9.22 16.62 8.75 16.15L3.85 11.25C3.63 11.02 3.5 10.72 3.5 10.4Z"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Circle cx={7.2} cy={7.2} r={1.1} fill={color} />
    </Svg>
  );
}

export function ClockSlidersIcon({ size = 14, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Circle cx={10} cy={10} r={7} stroke={color} strokeWidth={1.6} />
      <Path
        d="M10 6.2V10L12.6 11.6"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

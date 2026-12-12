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

export function VolumeOnIcon({ size = 18, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        d="M3.5 8.2H6.4L10.3 4.8V15.2L6.4 11.8H3.5C3.06 11.8 2.7 11.44 2.7 11V9C2.7 8.56 3.06 8.2 3.5 8.2Z"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Path
        d="M13.2 7.2C14.1 8.1 14.5 9.05 14.5 10C14.5 10.95 14.1 11.9 13.2 12.8"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <Path
        d="M15.4 5.2C16.8 6.6 17.4 8.3 17.4 10C17.4 11.7 16.8 13.4 15.4 14.8"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function VolumeOffIcon({ size = 18, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        d="M3.5 8.2H6.4L10.3 4.8V15.2L6.4 11.8H3.5C3.06 11.8 2.7 11.44 2.7 11V9C2.7 8.56 3.06 8.2 3.5 8.2Z"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Path
        d="M13.4 7.8L17.2 12.2M17.2 7.8L13.4 12.2"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function BellIcon({ size = 34, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 8.5A6 6 0 0 0 6 8.5C6 15 3.5 16.8 3.5 16.8H20.5C20.5 16.8 18 15 18 8.5Z"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M10.2 20A2 2 0 0 0 13.8 20"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
      />
    </Svg>
  );
}

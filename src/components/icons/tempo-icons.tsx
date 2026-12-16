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

export type TagIconId =
  | 'tag'
  | 'book'
  | 'laptop'
  | 'moon'
  | 'dumbbell'
  | 'music'
  | 'coffee'
  | 'sparkles';

export const TAG_ICON_OPTIONS: readonly { id: TagIconId; label: string }[] = [
  { id: 'tag', label: 'Tag' },
  { id: 'book', label: 'Book' },
  { id: 'laptop', label: 'Work' },
  { id: 'moon', label: 'Sleep' },
  { id: 'dumbbell', label: 'Sport' },
  { id: 'music', label: 'Music' },
  { id: 'coffee', label: 'Coffee' },
  { id: 'sparkles', label: 'Focus' },
] as const;

export function SessionTagIcon({
  iconId = 'tag',
  size = 15,
  color,
}: {
  iconId?: TagIconId;
  size?: number;
  color: string;
}) {
  switch (iconId) {
    case 'book':
      return (
        <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
          <Path
            d="M3.5 4.5C3.5 3.95 3.95 3.5 4.5 3.5H8.5C9.33 3.5 10 4.17 10 5V16.5C10 15.67 9.33 15 8.5 15H4.5C3.95 15 3.5 14.55 3.5 14V4.5Z"
            stroke={color}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          <Path
            d="M16.5 4.5C16.5 3.95 16.05 3.5 15.5 3.5H11.5C10.67 3.5 10 4.17 10 5V16.5C10 15.67 10.67 15 11.5 15H15.5C16.05 15 16.5 14.55 16.5 14V4.5Z"
            stroke={color}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'laptop':
      return (
        <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
          <Rect
            x={3.5}
            y={4.5}
            width={13}
            height={9}
            rx={1.5}
            stroke={color}
            strokeWidth={1.6}
          />
          <Path
            d="M2 15.5H18"
            stroke={color}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        </Svg>
      );
    case 'moon':
      return (
        <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
          <Path
            d="M15.8 12.2A6.2 6.2 0 0 1 7.8 4.2A6.5 6.5 0 1 0 15.8 12.2Z"
            stroke={color}
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'dumbbell':
      return (
        <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
          <Path
            d="M6.5 10H13.5M4.5 7V13M15.5 7V13M2.8 8.2V11.8M17.2 8.2V11.8"
            stroke={color}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        </Svg>
      );
    case 'music':
      return (
        <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
          <Path
            d="M8 14.5V5.2L15.5 3.8V13"
            stroke={color}
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={6} cy={14.5} r={2} stroke={color} strokeWidth={1.6} />
          <Circle cx={13.5} cy={13} r={2} stroke={color} strokeWidth={1.6} />
        </Svg>
      );
    case 'coffee':
      return (
        <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
          <Path
            d="M4 8.5H13.5V12.5C13.5 14.7 11.7 16.5 9.5 16.5H8C5.8 16.5 4 14.7 4 12.5V8.5Z"
            stroke={color}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          <Path
            d="M13.5 9.5H15C16.1 9.5 17 10.4 17 11.5C17 12.6 16.1 13.5 15 13.5H13.5"
            stroke={color}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
          <Path
            d="M7 4.2V5.8M10.5 4.2V5.8"
            stroke={color}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        </Svg>
      );
    case 'sparkles':
      return (
        <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
          <Path
            d="M10 3L11.4 7.6L16 9L11.4 10.4L10 15L8.6 10.4L4 9L8.6 7.6L10 3Z"
            stroke={color}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'tag':
    default:
      return <TagIcon size={size} color={color} />;
  }
}

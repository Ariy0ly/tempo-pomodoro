export type MoodId = 'happy' | 'calm' | 'hopeful' | 'cozy' | 'dreamy';

export interface MoodTheme {
  id: MoodId;
  label: string;
  ambientLabel: string;
  orbLight: string;
  orb: string;
  orbDeep: string;
}

export const MOODS: readonly MoodTheme[] = [
  {
    id: 'happy',
    label: 'Happy',
    ambientLabel: 'Upbeat Lo-fi',
    orbLight: '#FFC567',
    orb: '#FDAE47',
    orbDeep: '#F39A2E',
  },
  {
    id: 'calm',
    label: 'Calm',
    ambientLabel: 'Soft Rain',
    orbLight: '#8CC8FF',
    orb: '#5AAEF5',
    orbDeep: '#3A8DE0',
  },
  {
    id: 'hopeful',
    label: 'Hopeful',
    ambientLabel: 'Morning Nature',
    orbLight: '#9BE3B0',
    orb: '#5FCB8A',
    orbDeep: '#3FAE6E',
  },
  {
    id: 'cozy',
    label: 'Cozy',
    ambientLabel: 'Warm Lo-fi',
    orbLight: '#FFB3C1',
    orb: '#FF8FA8',
    orbDeep: '#EC6A89',
  },
  {
    id: 'dreamy',
    label: 'Dreamy',
    ambientLabel: 'Ambient Pad',
    orbLight: '#C4B2FF',
    orb: '#A18BFA',
    orbDeep: '#8268E6',
  },
] as const;

export const DEFAULT_MOOD_ID: MoodId = 'happy';

export const TEMPO_COLORS = {
  background: '#FFFDF6',
  ink: '#171716',
  border: '#1E1E1C',
} as const;

export const TEMPO_FONTS = {
  serifRegular: 'Sentient-Regular',
  serifMedium: 'Sentient-Medium',
  serifBold: 'Sentient-Bold',
  sansRegular: 'Onest_400Regular',
  sansMedium: 'Onest_500Medium',
} as const;

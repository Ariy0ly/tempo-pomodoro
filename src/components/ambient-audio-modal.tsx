import React, { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PauseIcon, PlayIcon, VolumeOffIcon, VolumeOnIcon } from '@/components/icons/tempo-icons';
import { TEMPO_COLORS, TEMPO_FONTS } from '@/constants/moods';
import { useAmbientAudio } from '@/context/ambient-audio-context';
import { useMood } from '@/context/mood-context';

interface AmbientAudioModalProps {
  visible: boolean;
  onClose: () => void;
}

const VOLUME_STEPS = [0.25, 0.5, 0.75, 1.0] as const;

export function AmbientAudioModal({ visible, onClose }: AmbientAudioModalProps) {
  const { mood } = useMood();
  const {
    enabled,
    volume,
    isPreviewing,
    toggleEnabled,
    setVolume,
    togglePreview,
    stopPreview,
  } = useAmbientAudio();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!visible) {
      stopPreview();
    }
  }, [visible, stopPreview]);

  const handleClose = () => {
    stopPreview();
    onClose();
  };

  const percent = Math.round(volume * 100);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom + 16, 28) },
          ]}>
          <View style={styles.headerRow}>
            <Text style={styles.sheetTitle}>Ambient sound</Text>
            <Pressable
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel="Close ambient sound settings"
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>

          <View style={styles.moodCard}>
            <View style={styles.moodInfo}>
              <View style={[styles.moodDot, { backgroundColor: mood.orb }]} />
              <View>
                <Text style={styles.moodName}>{mood.label}</Text>
                <Text style={styles.soundName}>{mood.ambientLabel}</Text>
              </View>
            </View>

            <Pressable
              onPress={togglePreview}
              disabled={!enabled}
              accessibilityRole="button"
              accessibilityLabel={isPreviewing ? 'Stop preview' : 'Preview mood sound'}
              style={({ pressed }) => [
                styles.previewButton,
                isPreviewing && styles.previewButtonActive,
                !enabled && styles.disabled,
                pressed && enabled && styles.pressed,
              ]}>
              {isPreviewing ? (
                <PauseIcon size={13} color={TEMPO_COLORS.background} />
              ) : (
                <PlayIcon size={13} color={TEMPO_COLORS.ink} />
              )}
              <Text
                style={[
                  styles.previewText,
                  isPreviewing && styles.previewTextActive,
                ]}>
                {isPreviewing ? 'Stop' : 'Preview'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleLeft}>
              {enabled ? (
                <VolumeOnIcon size={18} color={TEMPO_COLORS.ink} />
              ) : (
                <VolumeOffIcon size={18} color="#86857E" />
              )}
              <View>
                <Text style={styles.rowTitle}>Play during focus</Text>
                <Text style={styles.rowSubtitle}>
                  Automatically pauses during breaks
                </Text>
              </View>
            </View>

            <Pressable
              onPress={toggleEnabled}
              accessibilityRole="switch"
              accessibilityState={{ checked: enabled }}
              accessibilityLabel="Toggle ambient sound"
              style={({ pressed }) => [
                styles.statusPill,
                enabled ? styles.statusPillOn : styles.statusPillOff,
                pressed && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.statusText,
                  enabled ? styles.statusTextOn : styles.statusTextOff,
                ]}>
                {enabled ? 'On' : 'Off'}
              </Text>
            </Pressable>
          </View>

          <View style={[styles.volumeSection, !enabled && styles.disabled]}>
            <View style={styles.volumeHeader}>
              <Text style={styles.rowTitle}>Volume</Text>
              <Text style={styles.volumePercent}>{percent}%</Text>
            </View>

            <View style={styles.volumeControls}>
              <Pressable
                onPress={() => setVolume(volume - 0.1)}
                disabled={!enabled || volume <= 0}
                accessibilityRole="button"
                accessibilityLabel="Decrease volume"
                style={({ pressed }) => [
                  styles.stepButton,
                  pressed && enabled && styles.pressed,
                ]}>
                <Text style={styles.stepButtonText}>−</Text>
              </Pressable>

              <View style={styles.volumeTrack}>
                <View style={[styles.volumeFill, { width: `${percent}%` }]} />
              </View>

              <Pressable
                onPress={() => setVolume(volume + 0.1)}
                disabled={!enabled || volume >= 1}
                accessibilityRole="button"
                accessibilityLabel="Increase volume"
                style={({ pressed }) => [
                  styles.stepButton,
                  pressed && enabled && styles.pressed,
                ]}>
                <Text style={styles.stepButtonText}>+</Text>
              </Pressable>
            </View>

            <View style={styles.presetRow}>
              {VOLUME_STEPS.map((level) => {
                const active = Math.abs(volume - level) < 0.04;
                return (
                  <Pressable
                    key={level}
                    onPress={() => setVolume(level)}
                    disabled={!enabled}
                    accessibilityRole="button"
                    accessibilityLabel={`Set volume to ${Math.round(level * 100)} percent`}
                    style={({ pressed }) => [
                      styles.presetChip,
                      active && styles.presetChipActive,
                      pressed && enabled && styles.pressed,
                    ]}>
                    <Text
                      style={[
                        styles.presetText,
                        active && styles.presetTextActive,
                      ]}>
                      {Math.round(level * 100)}%
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(23, 23, 22, 0.28)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: TEMPO_COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: TEMPO_COLORS.border,
    paddingHorizontal: 24,
    paddingTop: 22,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: {
    fontFamily: TEMPO_FONTS.serifRegular,
    fontSize: 22,
    lineHeight: 28,
    color: TEMPO_COLORS.ink,
  },
  closeButton: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  closeText: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 14,
    color: '#5C5C57',
  },
  moodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#F3EFE6',
    borderWidth: 1,
    borderColor: 'rgba(30, 30, 28, 0.16)',
  },
  moodInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  moodDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  moodName: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 15,
    color: TEMPO_COLORS.ink,
  },
  soundName: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 13,
    color: '#5C5C57',
    marginTop: 1,
  },
  previewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TEMPO_COLORS.border,
    backgroundColor: TEMPO_COLORS.background,
  },
  previewButtonActive: {
    backgroundColor: TEMPO_COLORS.ink,
  },
  previewText: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 13,
    color: TEMPO_COLORS.ink,
  },
  previewTextActive: {
    color: TEMPO_COLORS.background,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingVertical: 6,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  rowTitle: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 15,
    color: TEMPO_COLORS.ink,
  },
  rowSubtitle: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 12,
    color: '#5C5C57',
    marginTop: 2,
  },
  statusPill: {
    minWidth: 58,
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPillOn: {
    backgroundColor: TEMPO_COLORS.ink,
    borderColor: TEMPO_COLORS.ink,
  },
  statusPillOff: {
    backgroundColor: 'transparent',
    borderColor: TEMPO_COLORS.border,
  },
  statusText: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 13,
  },
  statusTextOn: {
    color: TEMPO_COLORS.background,
  },
  statusTextOff: {
    color: TEMPO_COLORS.ink,
  },
  volumeSection: {
    marginTop: 18,
  },
  volumeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  volumePercent: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 14,
    color: TEMPO_COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  volumeControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TEMPO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonText: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 18,
    color: TEMPO_COLORS.ink,
  },
  volumeTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(23, 23, 22, 0.12)',
    overflow: 'hidden',
  },
  volumeFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: TEMPO_COLORS.ink,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  presetChip: {
    flex: 1,
    minHeight: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(30, 30, 28, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetChipActive: {
    backgroundColor: TEMPO_COLORS.ink,
    borderColor: TEMPO_COLORS.ink,
  },
  presetText: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 13,
    color: TEMPO_COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  presetTextActive: {
    color: TEMPO_COLORS.background,
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.65,
  },
});

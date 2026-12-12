import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TEMPO_COLORS, TEMPO_FONTS } from '@/constants/moods';
import {
  POMODORO_PRESETS,
  getPhaseLabel,
  useTimer,
  type PomodoroSettings,
  type TimerPhase,
} from '@/context/timer-context';

interface TimerSettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

const PHASES: readonly TimerPhase[] = ['focus', 'shortBreak', 'longBreak'];

interface DurationStepperProps {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step?: number;
  onChange: (next: number) => void;
}

function DurationStepper({
  label,
  value,
  unit,
  min,
  max,
  step = 1,
  onChange,
}: DurationStepperProps) {
  const [textValue, setTextValue] = useState(String(value));

  useEffect(() => {
    setTextValue(String(value));
  }, [value]);

  const handleDecrement = () => {
    onChange(Math.max(min, value - step));
  };

  const handleIncrement = () => {
    onChange(Math.min(max, value + step));
  };

  const commitText = () => {
    const parsed = parseInt(textValue, 10);
    if (Number.isNaN(parsed)) {
      setTextValue(String(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    onChange(clamped);
    setTextValue(String(clamped));
  };

  return (
    <View style={styles.stepperRow}>
      <View style={styles.stepperLabelCol}>
        <Text style={styles.stepperLabel}>{label}</Text>
        <Text style={styles.stepperUnit}>{unit}</Text>
      </View>

      <View style={styles.stepperControls}>
        <Pressable
          onPress={handleDecrement}
          disabled={value <= min}
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label}`}
          style={({ pressed }) => [
            styles.stepButton,
            value <= min && styles.stepButtonDisabled,
            pressed && value > min && styles.pressed,
          ]}>
          <Text style={styles.stepButtonText}>−</Text>
        </Pressable>

        <TextInput
          value={textValue}
          onChangeText={(raw) => setTextValue(raw.replace(/[^0-9]/g, ''))}
          onEndEditing={commitText}
          onBlur={commitText}
          keyboardType="number-pad"
          maxLength={3}
          selectTextOnFocus
          accessibilityLabel={`${label} value`}
          style={styles.valueInput}
        />

        <Pressable
          onPress={handleIncrement}
          disabled={value >= max}
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
          style={({ pressed }) => [
            styles.stepButton,
            value >= max && styles.stepButtonDisabled,
            pressed && value < max && styles.pressed,
          ]}>
          <Text style={styles.stepButtonText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function TimerSettingsModal({ visible, onClose }: TimerSettingsModalProps) {
  const { settings, phase, status, updateSettings } = useTimer();
  const [draft, setDraft] = useState<PomodoroSettings>(settings);
  const [draftPhase, setDraftPhase] = useState<TimerPhase>(phase);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (visible) {
      setDraft(settings);
      setDraftPhase(phase);
    }
  }, [visible, settings, phase]);

  const handleSave = () => {
    updateSettings(draft, draftPhase);
    onClose();
  };

  const matchesPreset = (preset: PomodoroSettings) =>
    draft.focusMinutes === preset.focusMinutes &&
    draft.shortBreakMinutes === preset.shortBreakMinutes &&
    draft.longBreakMinutes === preset.longBreakMinutes &&
    draft.sessionsBeforeLongBreak === preset.sessionsBeforeLongBreak;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom + 16, 28) },
          ]}>
          <View style={styles.headerRow}>
            <Text style={styles.sheetTitle}>Pomodoro timer</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close timer settings"
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollBody}>
            <Text style={styles.sectionLabel}>Presets</Text>
            <View style={styles.chipRow}>
              {POMODORO_PRESETS.map((preset) => {
                const active = matchesPreset(preset.settings);
                return (
                  <Pressable
                    key={preset.id}
                    onPress={() => setDraft(preset.settings)}
                    accessibilityRole="button"
                    accessibilityLabel={`Preset ${preset.label}`}
                    style={({ pressed }) => [
                      styles.chip,
                      active ? styles.chipActive : styles.chipIdle,
                      pressed && styles.pressed,
                    ]}>
                    <Text
                      style={[
                        styles.chipText,
                        active ? styles.chipTextActive : styles.chipTextIdle,
                      ]}>
                      {preset.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Mode</Text>
            <View style={styles.chipRow}>
              {PHASES.map((item) => {
                const active = draftPhase === item;
                return (
                  <Pressable
                    key={item}
                    onPress={() => setDraftPhase(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Switch to ${getPhaseLabel(item)}`}
                    style={({ pressed }) => [
                      styles.chip,
                      active ? styles.chipActive : styles.chipIdle,
                      pressed && styles.pressed,
                    ]}>
                    <Text
                      style={[
                        styles.chipText,
                        active ? styles.chipTextActive : styles.chipTextIdle,
                      ]}>
                      {getPhaseLabel(item)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Durations</Text>
            <View style={styles.steppersCard}>
              <DurationStepper
                label="Focus"
                unit="minutes"
                value={draft.focusMinutes}
                min={1}
                max={120}
                step={5}
                onChange={(focusMinutes) => setDraft((prev) => ({ ...prev, focusMinutes }))}
              />
              <View style={styles.stepperDivider} />
              <DurationStepper
                label="Short Break"
                unit="minutes"
                value={draft.shortBreakMinutes}
                min={1}
                max={60}
                step={1}
                onChange={(shortBreakMinutes) =>
                  setDraft((prev) => ({ ...prev, shortBreakMinutes }))
                }
              />
              <View style={styles.stepperDivider} />
              <DurationStepper
                label="Long Break"
                unit="minutes"
                value={draft.longBreakMinutes}
                min={1}
                max={60}
                step={5}
                onChange={(longBreakMinutes) =>
                  setDraft((prev) => ({ ...prev, longBreakMinutes }))
                }
              />
              <View style={styles.stepperDivider} />
              <DurationStepper
                label="Long Break After"
                unit="sessions"
                value={draft.sessionsBeforeLongBreak}
                min={2}
                max={8}
                step={1}
                onChange={(sessionsBeforeLongBreak) =>
                  setDraft((prev) => ({ ...prev, sessionsBeforeLongBreak }))
                }
              />
            </View>

            {status !== 'idle' ? (
              <Text style={styles.runningNote}>
                Applying changes resets the active countdown.
              </Text>
            ) : null}
          </ScrollView>

          <Pressable
            onPress={handleSave}
            accessibilityRole="button"
            accessibilityLabel="Apply timer settings"
            style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
            <Text style={styles.saveText}>Apply</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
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
    maxHeight: '85%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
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
  scrollBody: {
    paddingBottom: 12,
  },
  sectionLabel: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 12,
    letterSpacing: 0.4,
    color: '#5C5C57',
    marginTop: 12,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: TEMPO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipIdle: {
    backgroundColor: 'transparent',
  },
  chipActive: {
    backgroundColor: TEMPO_COLORS.ink,
  },
  chipText: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 14,
  },
  chipTextIdle: {
    color: TEMPO_COLORS.ink,
  },
  chipTextActive: {
    color: TEMPO_COLORS.background,
  },
  steppersCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: TEMPO_COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  stepperDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(23, 23, 22, 0.16)',
  },
  stepperLabelCol: {
    flex: 1,
  },
  stepperLabel: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 15,
    color: TEMPO_COLORS.ink,
  },
  stepperUnit: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 12,
    color: '#5C5C57',
    marginTop: 1,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TEMPO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonDisabled: {
    opacity: 0.3,
  },
  stepButtonText: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 18,
    lineHeight: 20,
    color: TEMPO_COLORS.ink,
  },
  valueInput: {
    minWidth: 44,
    height: 40,
    textAlign: 'center',
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 16,
    color: TEMPO_COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  runningNote: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 12,
    color: '#5C5C57',
    marginTop: 10,
  },
  saveButton: {
    marginTop: 8,
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: TEMPO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 15,
    color: TEMPO_COLORS.background,
  },
  pressed: {
    opacity: 0.65,
  },
});

import React, { useState } from 'react';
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

import {
  SessionTagIcon,
  TAG_ICON_OPTIONS,
  type TagIconId,
} from '@/components/icons/tempo-icons';
import { TEMPO_COLORS, TEMPO_FONTS } from '@/constants/moods';
import { DEFAULT_TAG, useTags } from '@/context/tag-context';

interface TagPickerModalProps {
  visible: boolean;
  onClose: () => void;
}

export function TagPickerModal({ visible, onClose }: TagPickerModalProps) {
  const { tags, selectedTag, getTagIcon, selectTag, addTag, removeTag } = useTags();
  const [draft, setDraft] = useState('');
  const [draftIcon, setDraftIcon] = useState<TagIconId>('tag');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  const handleClose = () => {
    setDraft('');
    setDraftIcon('tag');
    setErrorMessage(null);
    onClose();
  };

  const handleSelectTag = (tag: string) => {
    selectTag(tag);
    handleClose();
  };

  const handleAddTag = () => {
    const result = addTag(draft, draftIcon);
    if (!result.ok) {
      setErrorMessage(result.error ?? 'Could not add tag.');
      return;
    }
    handleClose();
  };

  const canSubmit = draft.trim().length > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom + 16, 28) },
          ]}>
          <View style={styles.headerRow}>
            <Text style={styles.sheetTitle}>Session tag</Text>
            <Pressable
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel="Close tag picker"
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>

          <Text style={styles.sheetSubtitle}>
            Choose what you are focusing on, or add your own.
          </Text>

          <ScrollView
            style={styles.tagsScroll}
            contentContainerStyle={styles.tagsWrap}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {tags.map((tag) => {
              const isSelected = tag === selectedTag;
              const isDefault = tag === DEFAULT_TAG;
              const iconId = getTagIcon(tag);
              const iconColor = isSelected ? TEMPO_COLORS.background : TEMPO_COLORS.ink;

              return (
                <View
                  key={tag}
                  style={[
                    styles.tagChip,
                    isSelected ? styles.tagChipSelected : styles.tagChipIdle,
                  ]}>
                  <Pressable
                    onPress={() => handleSelectTag(tag)}
                    accessibilityRole="button"
                    accessibilityLabel={`Select tag ${tag}`}
                    style={({ pressed }) => [
                      styles.tagSelectArea,
                      isDefault && styles.tagSelectAreaFull,
                      pressed && styles.pressed,
                    ]}>
                    <SessionTagIcon iconId={iconId} size={14} color={iconColor} />
                    <Text
                      style={[
                        styles.tagLabel,
                        isSelected ? styles.tagLabelSelected : styles.tagLabelIdle,
                      ]}>
                      {tag}
                    </Text>
                  </Pressable>

                  {!isDefault && (
                    <Pressable
                      onPress={() => removeTag(tag)}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove tag ${tag}`}
                      hitSlop={6}
                      style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}>
                      <Text
                        style={[
                          styles.removeIcon,
                          isSelected ? styles.tagLabelSelected : styles.tagLabelIdle,
                        ]}>
                        ×
                      </Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </ScrollView>

          <Text style={styles.iconPickerLabel}>Icon for new tag</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.iconRow}>
            {TAG_ICON_OPTIONS.map((option) => {
              const active = draftIcon === option.id;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => setDraftIcon(option.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Choose ${option.label} icon`}
                  style={({ pressed }) => [
                    styles.iconOption,
                    active ? styles.iconOptionActive : styles.iconOptionIdle,
                    pressed && styles.pressed,
                  ]}>
                  <SessionTagIcon
                    iconId={option.id}
                    size={17}
                    color={active ? TEMPO_COLORS.background : TEMPO_COLORS.ink}
                  />
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.inputRow}>
            <TextInput
              value={draft}
              onChangeText={(text) => {
                setDraft(text);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="e.g. Working, Sleep"
              placeholderTextColor="#86857E"
              maxLength={24}
              autoCapitalize="words"
              returnKeyType="done"
              onSubmitEditing={handleAddTag}
              style={styles.input}
            />
            <Pressable
              onPress={handleAddTag}
              disabled={!canSubmit}
              accessibilityRole="button"
              accessibilityLabel="Add new tag"
              style={({ pressed }) => [
                styles.addButton,
                !canSubmit && styles.addButtonDisabled,
                pressed && canSubmit && styles.pressed,
              ]}>
              <Text style={styles.addLabel}>Add</Text>
            </Pressable>
          </View>

          {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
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
    paddingTop: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  sheetSubtitle: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: '#5C5C57',
    marginTop: 2,
    marginBottom: 16,
  },
  tagsScroll: {
    maxHeight: 160,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: TEMPO_COLORS.border,
    overflow: 'hidden',
  },
  tagChipIdle: {
    backgroundColor: 'transparent',
  },
  tagChipSelected: {
    backgroundColor: TEMPO_COLORS.ink,
  },
  tagSelectArea: {
    minHeight: 46,
    paddingLeft: 14,
    paddingRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  tagSelectAreaFull: {
    paddingRight: 16,
  },
  tagLabel: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 15,
    lineHeight: 20,
  },
  tagLabelIdle: {
    color: TEMPO_COLORS.ink,
  },
  tagLabelSelected: {
    color: TEMPO_COLORS.background,
  },
  removeButton: {
    minWidth: 36,
    minHeight: 46,
    paddingRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeIcon: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 18,
    lineHeight: 20,
  },
  iconPickerLabel: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 12,
    color: '#5C5C57',
    marginTop: 18,
    marginBottom: 8,
  },
  iconRow: {
    flexDirection: 'row',
    gap: 8,
  },
  iconOption: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconOptionIdle: {
    borderColor: 'rgba(30, 30, 28, 0.22)',
    backgroundColor: '#F3EFE6',
  },
  iconOptionActive: {
    borderColor: TEMPO_COLORS.ink,
    backgroundColor: TEMPO_COLORS.ink,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  input: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: TEMPO_COLORS.border,
    paddingHorizontal: 16,
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 15,
    color: TEMPO_COLORS.ink,
    backgroundColor: TEMPO_COLORS.background,
  },
  addButton: {
    minHeight: 48,
    minWidth: 72,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: TEMPO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonDisabled: {
    opacity: 0.35,
  },
  addLabel: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 15,
    color: TEMPO_COLORS.background,
  },
  errorText: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 13,
    color: '#B43C2E',
    marginTop: 10,
  },
  pressed: {
    opacity: 0.65,
  },
});

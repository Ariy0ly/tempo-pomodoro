import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import type { TagIconId } from '@/components/icons/tempo-icons';

const TAGS_STORAGE_KEY = '@tempo/activity-tags';
const TAG_ICONS_STORAGE_KEY = '@tempo/activity-tag-icons';
const SELECTED_TAG_STORAGE_KEY = '@tempo/selected-activity-tag';

export const DEFAULT_TAG = 'Learning';
const DEFAULT_TAG_ICONS: Record<string, TagIconId> = {
  [DEFAULT_TAG]: 'book',
};

interface AddTagResult {
  ok: boolean;
  tag?: string;
  error?: string;
}

interface TagContextValue {
  tags: string[];
  tagIcons: Record<string, TagIconId>;
  selectedTag: string;
  getTagIcon: (tag: string) => TagIconId;
  selectTag: (tag: string) => void;
  addTag: (rawName: string, iconId?: TagIconId) => AddTagResult;
  removeTag: (tag: string) => void;
}

const TagContext = createContext<TagContextValue | null>(null);

function normalizeTagName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function TagProvider({ children }: { children: React.ReactNode }) {
  const [tags, setTags] = useState<string[]>([DEFAULT_TAG]);
  const [tagIcons, setTagIcons] = useState<Record<string, TagIconId>>(DEFAULT_TAG_ICONS);
  const [selectedTag, setSelectedTag] = useState<string>(DEFAULT_TAG);

  useEffect(() => {
    let mounted = true;

    async function loadStoredTags() {
      try {
        const [storedTagsRaw, storedIconsRaw, storedSelected] = await Promise.all([
          AsyncStorage.getItem(TAGS_STORAGE_KEY),
          AsyncStorage.getItem(TAG_ICONS_STORAGE_KEY),
          AsyncStorage.getItem(SELECTED_TAG_STORAGE_KEY),
        ]);

        if (!mounted) return;

        let loadedTags: string[] = [DEFAULT_TAG];
        if (storedTagsRaw) {
          const parsed: unknown = JSON.parse(storedTagsRaw);
          if (Array.isArray(parsed)) {
            const validTags = parsed
              .filter((item): item is string => typeof item === 'string')
              .map(normalizeTagName)
              .filter((item) => item.length > 0);
            if (validTags.length > 0) {
              loadedTags = validTags.includes(DEFAULT_TAG)
                ? validTags
                : [DEFAULT_TAG, ...validTags];
            }
          }
        }

        let loadedIcons: Record<string, TagIconId> = { ...DEFAULT_TAG_ICONS };
        if (storedIconsRaw) {
          const parsedIcons: unknown = JSON.parse(storedIconsRaw);
          if (parsedIcons && typeof parsedIcons === 'object' && !Array.isArray(parsedIcons)) {
            loadedIcons = {
              ...DEFAULT_TAG_ICONS,
              ...(parsedIcons as Record<string, TagIconId>),
            };
          }
        }

        setTags(loadedTags);
        setTagIcons(loadedIcons);

        if (storedSelected && loadedTags.includes(storedSelected)) {
          setSelectedTag(storedSelected);
        } else {
          setSelectedTag(loadedTags[0]);
        }
      } catch {
        // Fallback to default tag if storage read fails.
      }
    }

    loadStoredTags();
    return () => {
      mounted = false;
    };
  }, []);

  const persistTags = useCallback((nextTags: string[]) => {
    AsyncStorage.setItem(TAGS_STORAGE_KEY, JSON.stringify(nextTags)).catch(() => {});
  }, []);

  const persistTagIcons = useCallback((nextIcons: Record<string, TagIconId>) => {
    AsyncStorage.setItem(TAG_ICONS_STORAGE_KEY, JSON.stringify(nextIcons)).catch(() => {});
  }, []);

  const persistSelectedTag = useCallback((nextSelected: string) => {
    AsyncStorage.setItem(SELECTED_TAG_STORAGE_KEY, nextSelected).catch(() => {});
  }, []);

  const getTagIcon = useCallback(
    (tag: string): TagIconId => tagIcons[tag] ?? 'tag',
    [tagIcons]
  );

  const selectTag = useCallback(
    (tag: string) => {
      setSelectedTag(tag);
      persistSelectedTag(tag);
    },
    [persistSelectedTag]
  );

  const addTag = useCallback(
    (rawName: string, iconId: TagIconId = 'tag'): AddTagResult => {
      const cleaned = normalizeTagName(rawName);
      if (!cleaned) {
        return { ok: false, error: 'Please enter a tag name.' };
      }

      const duplicate = tags.find((existing) => existing.toLowerCase() === cleaned.toLowerCase());
      if (duplicate) {
        return { ok: false, error: `"${duplicate}" already exists.` };
      }

      const nextTags = [...tags, cleaned];
      const nextIcons: Record<string, TagIconId> = {
        ...tagIcons,
        [cleaned]: iconId,
      };
      setTags(nextTags);
      setTagIcons(nextIcons);
      setSelectedTag(cleaned);
      persistTags(nextTags);
      persistTagIcons(nextIcons);
      persistSelectedTag(cleaned);
      return { ok: true, tag: cleaned };
    },
    [tags, tagIcons, persistTags, persistTagIcons, persistSelectedTag]
  );

  const removeTag = useCallback(
    (tagToRemove: string) => {
      if (tagToRemove === DEFAULT_TAG || tags.length <= 1) {
        return;
      }

      const nextTags = tags.filter((item) => item !== tagToRemove);
      const nextIcons = { ...tagIcons };
      delete nextIcons[tagToRemove];

      setTags(nextTags);
      setTagIcons(nextIcons);
      persistTags(nextTags);
      persistTagIcons(nextIcons);

      if (selectedTag === tagToRemove) {
        const fallback = nextTags[0] ?? DEFAULT_TAG;
        setSelectedTag(fallback);
        persistSelectedTag(fallback);
      }
    },
    [tags, tagIcons, selectedTag, persistTags, persistTagIcons, persistSelectedTag]
  );

  const value = useMemo<TagContextValue>(
    () => ({
      tags,
      tagIcons,
      selectedTag,
      getTagIcon,
      selectTag,
      addTag,
      removeTag,
    }),
    [tags, tagIcons, selectedTag, getTagIcon, selectTag, addTag, removeTag]
  );

  return <TagContext.Provider value={value}>{children}</TagContext.Provider>;
}

export function useTags(): TagContextValue {
  const ctx = useContext(TagContext);
  if (!ctx) {
    throw new Error('useTags must be used within a TagProvider');
  }
  return ctx;
}

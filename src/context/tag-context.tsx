import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const TAGS_STORAGE_KEY = '@tempo/activity-tags';
const SELECTED_TAG_STORAGE_KEY = '@tempo/selected-activity-tag';

export const DEFAULT_TAG = 'Learning';

interface AddTagResult {
  ok: boolean;
  tag?: string;
  error?: string;
}

interface TagContextValue {
  tags: string[];
  selectedTag: string;
  selectTag: (tag: string) => void;
  addTag: (rawName: string) => AddTagResult;
  removeTag: (tag: string) => void;
}

const TagContext = createContext<TagContextValue | null>(null);

function normalizeTagName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function TagProvider({ children }: { children: React.ReactNode }) {
  const [tags, setTags] = useState<string[]>([DEFAULT_TAG]);
  const [selectedTag, setSelectedTag] = useState<string>(DEFAULT_TAG);

  useEffect(() => {
    let mounted = true;

    async function loadStoredTags() {
      try {
        const [storedTagsRaw, storedSelected] = await Promise.all([
          AsyncStorage.getItem(TAGS_STORAGE_KEY),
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

        setTags(loadedTags);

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

  const persistSelectedTag = useCallback((nextSelected: string) => {
    AsyncStorage.setItem(SELECTED_TAG_STORAGE_KEY, nextSelected).catch(() => {});
  }, []);

  const selectTag = useCallback(
    (tag: string) => {
      setSelectedTag(tag);
      persistSelectedTag(tag);
    },
    [persistSelectedTag]
  );

  const addTag = useCallback(
    (rawName: string): AddTagResult => {
      const cleaned = normalizeTagName(rawName);
      if (!cleaned) {
        return { ok: false, error: 'Please enter a tag name.' };
      }

      const duplicate = tags.find((existing) => existing.toLowerCase() === cleaned.toLowerCase());
      if (duplicate) {
        return { ok: false, error: `"${duplicate}" already exists.` };
      }

      const nextTags = [...tags, cleaned];
      setTags(nextTags);
      setSelectedTag(cleaned);
      persistTags(nextTags);
      persistSelectedTag(cleaned);
      return { ok: true, tag: cleaned };
    },
    [tags, persistTags, persistSelectedTag]
  );

  const removeTag = useCallback(
    (tagToRemove: string) => {
      if (tagToRemove === DEFAULT_TAG || tags.length <= 1) {
        return;
      }

      const nextTags = tags.filter((item) => item !== tagToRemove);
      setTags(nextTags);
      persistTags(nextTags);

      if (selectedTag === tagToRemove) {
        const fallback = nextTags[0] ?? DEFAULT_TAG;
        setSelectedTag(fallback);
        persistSelectedTag(fallback);
      }
    },
    [tags, selectedTag, persistTags, persistSelectedTag]
  );

  const value = useMemo<TagContextValue>(
    () => ({
      tags,
      selectedTag,
      selectTag,
      addTag,
      removeTag,
    }),
    [tags, selectedTag, selectTag, addTag, removeTag]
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

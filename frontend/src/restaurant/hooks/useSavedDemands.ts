import { useCallback, useEffect, useState } from "react";

function buildStorageKey(restaurantId: number | undefined, isDemo: boolean): string {
  const source = isDemo ? "demo" : "live";
  return `reversemenu:saved_demands:restaurant_${restaurantId ?? "anon"}:${source}`;
}

export function useSavedDemands(restaurantId: number | undefined, isDemo = true) {
  const storageKey = buildStorageKey(restaurantId, isDemo);

  const [savedIds, setSavedIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "number") : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) {
        setSavedIds([]);
        return;
      }
      const parsed = JSON.parse(raw);
      setSavedIds(Array.isArray(parsed) ? parsed.filter((x) => typeof x === "number") : []);
    } catch {
      setSavedIds([]);
    }
  }, [storageKey]);

  const persist = useCallback(
    (next: number[]) => {
      setSavedIds(next);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors gracefully
      }
    },
    [storageKey]
  );

  const isSaved = useCallback((id: number) => savedIds.includes(id), [savedIds]);

  const toggleSave = useCallback(
    (id: number) => {
      if (savedIds.includes(id)) {
        persist(savedIds.filter((x) => x !== id));
      } else {
        persist([...savedIds, id]);
      }
    },
    [savedIds, persist]
  );

  return { savedIds, isSaved, toggleSave };
}

export interface GroupableComponent {
  uniqueName: string;
  itemCount?: number;
}

export function groupComponents<T extends GroupableComponent>(
  components: T[],
): T[] {
  const grouped = new Map<string, T>();

  for (const part of components) {
    const existing = grouped.get(part.uniqueName);
    const count = Math.max(1, part.itemCount ?? 1);

    if (!existing) {
      grouped.set(part.uniqueName, { ...part, itemCount: count });
    } else {
      existing.itemCount = (existing.itemCount ?? 1) + count;
    }
  }

  return Array.from(grouped.values());
}

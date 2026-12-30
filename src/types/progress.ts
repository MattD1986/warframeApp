// Map: item.uniqueName -> (component.uniqueName -> owned quantity)
export type ComponentOwnership = Record<string, number>;
export type UserProgressMap = Record<string, ComponentOwnership>;
export type MasteryMap = Record<string, boolean>;

export interface UserProgressFile {
  version: number;
  updatedAt: string;
  owned: UserProgressMap;
  mastered: MasteryMap;
}

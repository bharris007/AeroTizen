export type AdventureStatus = "Awarded" | "Completed" | "NotStarted" | "Started";
export type RequirementStatus = "Approved" | "Completed" | "NotStarted";
export type SyncStatus = "ok" | "partial" | "seed";

export interface AdventureProgress {
  readonly adventureId: string;
  readonly adventureName: string;
  readonly awarded?: boolean;
  readonly awardedDate?: string;
  readonly dateCompleted?: string;
  readonly imageUrl?: string;
  readonly isRequired: boolean;
  readonly leaderApprovedDate?: string;
  readonly markedDateCompleted?: string;
  readonly percentCompleted: number;
  readonly rankId?: string;
  readonly requirements?: readonly RequirementProgress[];
  readonly requirementsHidden?: boolean;
  readonly sortOrder: number;
  readonly status: AdventureStatus;
}

export interface RankProgress {
  readonly adventures: readonly AdventureProgress[];
  readonly awardedDate?: string;
  readonly electivesRequired: number;
  readonly percentCompleted: number;
  readonly rankId: string;
  readonly rankName: string;
  readonly status: AdventureStatus;
}

export interface RequirementProgress {
  readonly dateCompleted?: string;
  readonly isCompleted: boolean;
  readonly leaderApprovedDate?: string;
  readonly listNumber?: string;
  readonly placeholder?: boolean;
  readonly requirementId?: string;
  readonly requirementName: string;
  readonly requirementNumber: string;
  readonly sortOrder: number;
  readonly status: RequirementStatus;
}

export interface ScoutsPins {
  readonly schemaVersion: 1;
  readonly youth: readonly YouthPins[];
}

export interface ScoutsProgress {
  readonly schemaVersion: 1;
  readonly syncedAt: string | null;
  readonly syncStatus: SyncStatus;
  readonly youth: readonly YouthProgress[];
}

export interface YouthPins {
  readonly adventureIds: readonly string[];
  readonly youthId: string;
}

export interface YouthProgress {
  readonly firstName: string;
  readonly ranks: readonly RankProgress[];
  readonly youthId: string;
}

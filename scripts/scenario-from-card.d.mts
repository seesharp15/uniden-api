import type { Scenario } from "../src/emulator/scenario.js";

export interface CardFiles {
  flist: string | null;
  hpd: Record<string, string>;
  profile: string | null;
}
export interface ScenarioBuild {
  scenario: Scenario;
  systemTypes: Record<string, number>;
  listsSkipped: number;
}
export function readCardFolder(dir: string): CardFiles;
export function gsiSystemType(fileType: string): string;
export function scenarioFromFiles(files: CardFiles, options?: { scrub?: boolean; firmware?: string }): ScenarioBuild;

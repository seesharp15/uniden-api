/**
 * What the emulated radio scans: a scenario, recorded from a real radio by the recorder (which
 * strips the owner's identity) or written by hand for tests. Versioned; the library ships one
 * synthetic scenario and never an owner's.
 */

export interface ScenarioChannel {
  name: string;
  avoid?: boolean;
  /** Conventional: the frequency in MHz as the radio prints it (`154.4150`). */
  frequency?: string;
  /** Trunked: the talkgroup id as printed (`28CB` or decimal). */
  tgid?: string;
  modulation?: string;
  serviceType?: string;
  delay?: string;
  priority?: boolean;
  /** The channel's alert, as its favorites list stores it: tone Off or 1-9, volume Auto or 1-15. */
  alertTone?: string;
  alertVolume?: string;
  /** The alert light: Off, Blue, Red, Magenta, Green, Cyan, Yellow or White; pattern On, Slow Blink or Fast Blink. */
  alertColor?: string;
  alertPattern?: string;
}

export interface ScenarioDepartment {
  name: string;
  quickKey?: string;
  avoid?: boolean;
  channels: ScenarioChannel[];
}

export interface ScenarioSite {
  name: string;
  quickKey?: string;
  avoid?: boolean;
  frequencies: string[];
  nac?: string;
  /** The site's NAC is set to search: GSI prints `SAS="NAC Search"` and the decoded NAC in SAD. */
  nacSearch?: boolean;
}

export interface ScenarioSystem {
  name: string;
  /** As GSI's SystemType prints it: `P25 Trunk`, `Conventional`, `Motorola`, ... */
  type: string;
  quickKey?: string;
  numberTag?: string;
  avoid?: boolean;
  sites?: ScenarioSite[];
  departments: ScenarioDepartment[];
}

export interface ScenarioList {
  name: string;
  quickKey?: string;
  numberTag?: string;
  monitor: boolean;
  systems: ScenarioSystem[];
}

export interface ScenarioSettings {
  volume: number;
  squelch: number;
  /** The 47 service-type flags in SVC order. */
  services?: string[];
  backlight?: number;
  attenuator?: boolean;
  recording?: boolean;
  /** The battery text shown beside the volume bar. */
  battery?: string;
  closeCall?: "Off" | "CC DND" | "CC Priority";
}

/**
 * A custom search (profile.cfg LimitSearch, Search for... > Edit Custom), its values as the menu shows
 * them: limits in MHz (`25.000000`), `2 sec`, `Auto`, `Off`, `400 ms`.
 */
export interface ScenarioCustomSearch {
  name: string;
  lower?: string;
  upper?: string;
  delay?: string;
  modulation?: string;
  attenuator?: string;
  step?: string;
  digitalWait?: string;
  holdTime?: string;
}

export interface Scenario {
  version: 1;
  /** `synthetic` for made-up data, `recorded` for a scrubbed recording from a real radio. */
  origin: "synthetic" | "recorded";
  model: "SDS100";
  firmware: string;
  subFirmware?: string;
  /** How long the radio sits on each channel while sweeping, milliseconds. */
  dwellMs?: number;
  lists: ScenarioList[];
  /** The ten custom searches; the radio's own Custom 0-9 when left out. */
  customSearches?: ScenarioCustomSearch[];
  settings: ScenarioSettings;
  /** Database generation reported as DB_Counter. */
  databaseCounter?: number;
}

/** A small made-up scenario for tests and demos. Nothing in it comes from a real radio. */
export const SYNTHETIC_SCENARIO: Scenario = {
  version: 1,
  origin: "synthetic",
  model: "SDS100",
  firmware: "Version 1.23.15",
  subFirmware: "1.03.06",
  dwellMs: 1500,
  databaseCounter: 0,
  settings: { volume: 5, squelch: 5, backlight: 100, battery: "BATT 4.18V", closeCall: "Off" },
  lists: [
    {
      name: "Demo County",
      quickKey: "1",
      monitor: true,
      systems: [
        {
          name: "Demo Trunk",
          type: "P25 Trunk",
          quickKey: "1",
          sites: [
            { name: "North Simulcast", frequencies: ["851.0125", "851.2625", "852.3375"], nac: "3A4", nacSearch: true },
            { name: "South Simulcast", frequencies: ["853.0375", "853.7500"], nac: "3A5" },
          ],
          departments: [
            {
              name: "Fire",
              quickKey: "1",
              channels: [
                { name: "Fire Dispatch", tgid: "101", serviceType: "Fire Dispatch" },
                { name: "Fire Tac 1", tgid: "102", serviceType: "Fire-Tac" },
              ],
            },
            {
              name: "Police",
              channels: [
                { name: "Police Dispatch", tgid: "201", serviceType: "Law Dispatch" },
                { name: "Police Tac", tgid: "202", serviceType: "Law Tac" },
              ],
            },
          ],
        },
        {
          name: "Demo Conventional",
          type: "Conventional",
          departments: [
            {
              name: "Public Works",
              channels: [
                { name: "Highway", frequency: "154.4150", modulation: "NFM", serviceType: "Public Works" },
                { name: "Water", frequency: "155.2800", modulation: "NFM", serviceType: "Utilities" },
              ],
            },
          ],
        },
      ],
    },
    {
      name: "Demo Rail",
      quickKey: "2",
      monitor: false,
      systems: [
        {
          name: "Demo Railroad",
          type: "Conventional",
          departments: [{ name: "Yard", channels: [{ name: "Yard Ops", frequency: "160.8000", modulation: "NFM", serviceType: "Railroad" }] }],
        },
      ],
    },
  ],
};

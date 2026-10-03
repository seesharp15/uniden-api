/**
 * The synthetic test card. Every name, id, frequency and coordinate is invented: ids sit in a 9xxxxx
 * range, coordinates are coarse, and the place names are made up. Every `.hpd` and discovery row is
 * checked against its schema as it is built, so a column miscount fails here.
 *
 * Files are stored under `fixtures/card/BCDx36HP/` with `.txt` appended, so no fixture carries the
 * name of a real card file. `npm run fixtures` writes them; a test proves the committed files equal
 * what this module builds.
 */
import { activeColumns, type RecordSchema } from "../src/formats/columns.js";
import { DISCOVERY_SCHEMAS } from "../src/formats/discovery.js";
import { hpdSchemaFor } from "../src/formats/hpd-schema.js";
import { insertSectionRow, newProfile, serializeProfile, setFrequencyList, setProfileField } from "../src/formats/profile.js";

const CRLF = "\r\n";
const HEADER = ["TargetModel\tBCDx36HP", "FormatVersion\t1.00"];

/** Where the fixture card lives, relative to `fixtures/`. */
export const FIXTURE_CARD_DIR = "card/BCDx36HP";
/** The on-disk name of a card file. */
export const fixturePath = (cardPath: string): string => `${FIXTURE_CARD_DIR}/${cardPath}.txt`;

function checked(schema: RecordSchema | undefined, tag: string, fields: readonly string[], opts: { extended?: boolean } = {}): string {
  if (!schema) throw new Error(`no schema for ${tag}`);
  const want = activeColumns(schema, opts).length;
  if (schema.variableTail ? fields.length < want : fields.length !== want) throw new Error(`${tag}: ${fields.length} fields, schema wants ${want}`);
  return [tag, ...fields].join("\t");
}
const hpd = (tag: string, fields: readonly string[]): string => checked(hpdSchemaFor(tag), tag, fields);
const disc = (tag: string, fields: readonly string[]): string => checked(DISCOVERY_SCHEMAS[tag], tag, fields);
const file = (lines: readonly string[]): string => [...HEADER, ...lines].join(CRLF) + CRLF;

const NO_IDS = ["", ""];
const dqks = (on: readonly number[]): string[] => Array.from({ length: 100 }, (_, i) => (on.includes(i) ? "On" : "Off"));
/** The per-user columns a channel row ends with: attenuator/delay/offset/alerts/number tag/priority. */
const tgidTail = (svc: string, slot = "Any"): string[] => [svc, "2", "0", "Off", "Auto", "Off", "On", "None", "Off", slot];
const cfreqTail = (svc: string): string[] => [svc, "Off", "2", "0", "Off", "Auto", "Off", "On", "None", "Off"];

/* ------------------------------------------------------------------ favorites lists */

const trunked = file([
  hpd("Trunk", [...NO_IDS, "Lakeside Regional Trunk", "Off", "", "Motorola", "Off", "Off", "Auto", "Ignore", "Srch", "1", "None", "0", "Off", "Off", "Analog", "Off", "Off", "On", "NEXEDGE"]),
  hpd("FleetMap", ["", "0", "0", "0", "0", "0", "0", "0", "0"]),
  hpd("UnitIds", ["", "", "Unit Alpha", "1001", "Off", "Auto", "Off", "On"]),
  hpd("AvoidTgids", ["", "2032", "2048"]),
  hpd("DQKs_Status", ["", ...dqks([0, 1, 2])]),
  hpd("Site", [...NO_IDS, "Lakeside North", "Off", "45.500000", "-100.250000", "15.0", "AUTO", "Custom", "Wide", "Rectangles", "Off", "400", "Auto", "8", "None", "Srch", ""]),
  hpd("Rectangle", ["", "45.750000", "-100.500000", "45.250000", "-100.000000"]),
  hpd("BandPlan_Mot", ["", ...["136000000", "174000000", "12500", "0"], ...Array.from({ length: 20 }, (_, i) => (i % 4 === 2 ? "25000" : "0"))]),
  hpd("T-Freq", [...NO_IDS, "", "Off", "851012500", "1", "Srch"]),
  hpd("T-Freq", [...NO_IDS, "", "Off", "851262500", "2", "Srch"]),
  hpd("T-Freq", [...NO_IDS, "", "Off", "851512500", "3", "Srch"]),
  hpd("Site", [...NO_IDS, "Lakeside South", "Off", "45.000000", "-100.250000", "10.0", "AUTO", "Standard", "Wide", "Circle", "Off", "400", "Auto", "8", "None", "Srch", ""]),
  hpd("T-Freq", [...NO_IDS, "", "Off", "852037500", "1", "Srch"]),
  hpd("T-Freq", [...NO_IDS, "", "Off", "852287500", "2", "Srch"]),
  hpd("T-Group", [...NO_IDS, "Public Safety", "Off", "45.500000", "-100.250000", "15.0", "Circle", "0"]),
  hpd("TGID", [...NO_IDS, "Fire Dispatch", "Off", "2000", "ALL", ...tgidTail("3")]),
  hpd("TGID", [...NO_IDS, "Law Dispatch", "Off", "2016", "ALL", ...tgidTail("2")]),
  hpd("TGID", [...NO_IDS, "Car to Car", "Off", "i1001", "ALL", ...tgidTail("23")]),
  hpd("T-Group", [...NO_IDS, "Public Works", "Off", "45.500000", "-100.250000", "15.0", "Circle", "None"]),
  hpd("TGID", [...NO_IDS, "Streets", "Off", "3008", "ANALOG", ...tgidTail("14")]),
  hpd("Trunk", [...NO_IDS, "Lakeside Utility DMR", "Off", "", "MotoTrbo", "Off", "Off", "Auto", "Ignore", "Srch", "None", "None", "0", "Off", "Off", "Analog", "Off", "Off", "On", "NEXEDGE"]),
  hpd("DQKs_Status", ["", ...dqks([])]),
  hpd("Site", [...NO_IDS, "Utility Hill", "Off", "45.250000", "-100.000000", "20.0", "AUTO", "Standard", "Wide", "Circle", "Off", "400", "Auto", "8", "None", "Srch", ""]),
  hpd("T-Freq", [...NO_IDS, "", "Off", "452100000", "1", "1"]),
  hpd("T-Freq", [...NO_IDS, "", "Off", "452600000", "2", "Srch"]),
  hpd("T-Group", [...NO_IDS, "Operations", "Off", "45.250000", "-100.000000", "20.0", "Circle", "None"]),
  hpd("TGID", [...NO_IDS, "Line Crews", "Off", "9001", "DIGITAL", ...tgidTail("34", "1")]),
]);

const conventional = file([
  hpd("Conventional", [...NO_IDS, "Hilltop Township", "Off", "", "Conventional", "None", "None", "0", "Off", "Off", "400", "Auto", "8"]),
  hpd("DQKs_Status", ["", ...dqks([5])]),
  hpd("C-Group", [...NO_IDS, "Fire", "Off", "44.750000", "-99.500000", "8.0", "Circle", "5", "Global"]),
  hpd("C-Freq", [...NO_IDS, "Fire Dispatch", "Off", "154130000", "FM", "TONE=C100.0", ...cfreqTail("3")]),
  hpd("C-Freq", [...NO_IDS, "Fire Ground", "Off", "154280000", "NFM", "TONE=D023", ...cfreqTail("8")]),
  hpd("C-Freq", [...NO_IDS, "Mutual Aid", "Off", "154265000", "NFM", "TONE=C127.3,L/O", ...cfreqTail("11")]),
  hpd("C-Group", [...NO_IDS, "Roads", "Off", "44.750000", "-99.500000", "0.0", "Rectangles", "None", ""]),
  hpd("Rectangle", ["", "45.000000", "-100.000000", "44.500000", "-99.000000"]),
  hpd("C-Freq", [...NO_IDS, "Road Crew", "Off", "155100000", "NFM", "", ...cfreqTail("14")]),
  hpd("C-Freq", [...NO_IDS, "Digital Ops", "Off", "155400000", "NFM", "NAC=293", ...cfreqTail("14")]),
  hpd("C-Freq", [...NO_IDS, "Yard", "Off", "461137500", "NFM", "ColorCode=1", ...cfreqTail("17")]),
]);

/** f_list.cfg: 116 columns per row; the gap at f_000002 is deliberate (the lowest free number). */
const flistRow = (name: string, fileName: string, monitor: string, quickKey: string): string =>
  ["F-List", name, fileName, "Off", monitor, quickKey, "None", ...Array.from({ length: 10 }, () => "Off"), ...Array.from({ length: 100 }, () => "On")].join("\t");
const flist = file([flistRow("Lakeside Trunked", "f_000001.hpd", "On", "1"), flistRow("Hilltop Conventional", "f_000003.hpd", "Off", "None")]);

/* ------------------------------------------------------------------ the database */

const hpdbCfg = file([
  "DateModified\t01/15/2026 17:00:00",
  "StateInfo\tStateId=0\tCountryId=0\t_MultipleStates\t",
  "StateInfo\tStateId=900\tCountryId=1\tTest Province\tTP",
  "StateInfo\tStateId=901\tCountryId=1\tSample Territory\tST",
  "CountyInfo\tCountyId=9100\tStateId=900\tNorth Pine",
  "CountyInfo\tCountyId=9101\tStateId=900\tCedar Grove",
  "CountyInfo\tCountyId=9200\tStateId=901\tElm Valley",
  "LM\tStateId=900\tCountyId=9100\tTrunkId=990001\tSiteId=990011\t1A2\t1\t45.500000\t-100.250000",
  "LM_Frequency\t851012500\t\t010",
]);

/** A database row leaves the per-user columns empty; this pads a row to its schema width. */
const blankTail = (n: number): string[] => Array.from({ length: n }, () => "");

const state900 = file([
  hpd("Conventional", ["CountyId=9100", "StateId=900", "North Pine", "Off", "", "Conventional", ...blankTail(8)]),
  hpd("AreaState", ["CountyId=9100", "StateId=900"]),
  hpd("AreaCounty", ["CountyId=9100", "CountyId=9100"]),
  hpd("C-Group", ["CGroupId=990101", "CountyId=9100", "County Fire", "Off", "45.500000", "-100.250000", "20.0", "Circle", "", "Global"]),
  hpd("C-Freq", ["CFreqId=990201", "CGroupId=990101", "Fire Dispatch", "Off", "154130000", "FM", "TONE=C100.0", "3", ...blankTail(9)]),
  hpd("C-Freq", ["CFreqId=990202", "CGroupId=990101", "Fire Tac", "Off", "154280000", "NFM", "", "8", ...blankTail(9)]),
  hpd("Trunk", ["TrunkId=990001", "StateId=900", "Test Province Interop", "Off", "", "P25Standard", ...blankTail(14), "NEXEDGE"]),
  hpd("AreaState", ["TrunkId=990001", "StateId=900"]),
  hpd("AreaCounty", ["TrunkId=990001", "CountyId=9100"]),
  hpd("AreaCounty", ["TrunkId=990001", "CountyId=9101"]),
  hpd("Site", ["SiteId=990011", "TrunkId=990001", "Pine Falls", "Off", "45.500000", "-100.250000", "25.0", "AUTO", "Standard", "Wide", "Circle", "", "", "", "", "", "3A1", "Global"]),
  hpd("BandPlan_P25", ["SiteId=990011", "851006250", "6250", ...blankTail(30)]),
  hpd("T-Freq", ["TFreqId=0", "SiteId=990011", "", "Off", "851012500", "", "Srch"]),
  hpd("T-Freq", ["TFreqId=0", "SiteId=990011", "", "Off", "851262500", "", "Srch"]),
  hpd("T-Group", ["TGroupId=990301", "TrunkId=990001", "Interop", "Off", "45.500000", "-100.250000", "50.0", "Circle", ""]),
  hpd("TGID", ["Tid=990401", "TGroupId=990301", "Interop Call 1", "Off", "100", "ALL", "11", ...blankTail(9)]),
  hpd("TGID", ["Tid=990402", "TGroupId=990301", "Interop Call 2", "Off", "101", "ALL", "11", ...blankTail(9)]),
]);

const state901 = file([
  hpd("Conventional", ["CountyId=9200", "StateId=901", "Elm Valley", "Off", "", "Conventional", ...blankTail(8)]),
  hpd("AreaState", ["CountyId=9200", "StateId=901"]),
  hpd("AreaCounty", ["CountyId=9200", "CountyId=9200"]),
  hpd("C-Group", ["CGroupId=990102", "CountyId=9200", "Sheriff", "Off", "0.000000", "0.000000", "0.0", "Circle", "", "Global"]),
  hpd("C-Freq", ["CFreqId=990203", "CGroupId=990102", "Sheriff Dispatch", "Off", "155010000", "FM", "TONE=C141.3", "2", ...blankTail(9)]),
]);

const avoids = file(["Avoid\tStateId=900\tTrunkId=990001", "Avoid\tStateId=900\tTrunkId=990001\tSiteId=990011", "Avoid\tStateId=900\tCountyId=9100\tCGroupId=990101", "Avoid\tStateId=900\tCountyId=9100\tCGroupId=990101\tCFreqId=990202"]);

/* ------------------------------------------------------------------ settings, discovery, resume state */

function profileText(): string {
  const p = newProfile("SDS100");
  setProfileField(p, "GlobalSetting", "volume", "5");
  setProfileField(p, "CurrentLocation", "range", "2.5");
  insertSectionRow(p, { tag: "InterestingLocation", fields: ["Home Base", "45.500000", "-100.250000", "5.0"] });
  setFrequencyList(p, "AvoidFreqs", [162550000, 155000000]);
  // the specification's display example for layout 1 (FS2 p.34, p.37, p.40)
  insertSectionRow(p, { tag: "DispOptItems", fields: ["DispOptId=1", "DispLayoutId=1", "FL_Name", "Empty", "Frequency"] });
  insertSectionRow(p, { tag: "DispColors", fields: ["DispColorId=2", "ColorLayoutId=1", "ff4600", "000000", "ff8800", "000000", "ffd600", "000000"] });
  // a section from a newer firmware, which must survive a read and a write
  p.records.push({ tag: "FutureSetting", fields: ["x", "y"] });
  return serializeProfile(p);
}

const discvery = file([
  disc("ConvDiscovery", ["", "Marine", "156000000", "162000000", "AUTO", "Auto", "2", "All", "On", "30", "0", "Off"]),
  disc("TrunkDiscovery", ["", "Lakeside", "2", "All", "Off", "60", "Lakeside Trunked", "Lakeside Regional Trunk", "", "Motorola", "", "Lakeside North", "10", "On"]),
]);

const summaryLog = file([
  "RunInfo_C\t45.500000\t-100.250000\t2.5\t156000000\t162000000\tAUTO\tAuto\t2\tAll\tOn\t30\t0\tOff\tMarine",
  "Summary_C_Log\t156800000\tNone\tFM\t12\t3\t\tC\t0\t0",
  "Summary_C_Log\t157100000\tTONE=C100.0\tFM\t4\t1\t\tC\t0\t0",
]);

/** The firmware version ends in a space, as real files have it. */
const scannerInf = file(["Scanner\tSDS100\tTEST-0000\t1.00.00 \t01\t\t1.00.00\t1.00.00\t0\t1.00.00"]);

const appData = file([
  "ModeInfo\tScanHold\tOn\tOff",
  "ScanListType\tFavoritesList\tLakeside Trunked",
  `ScanTrunkSystem\tOn\t${hpd("Trunk", [...NO_IDS, "Lakeside Regional Trunk", "Off", "", "Motorola", "Off", "Off", "Auto", "Ignore", "Srch", "1", "None", "0", "Off", "Off", "Analog", "Off", "Off", "On", "NEXEDGE"])}`,
  `ScanSite\tOff\t${hpd("Site", [...NO_IDS, "Lakeside North", "Off", "45.500000", "-100.250000", "15.0", "AUTO", "Custom", "Wide", "Rectangles", "Off", "400", "Auto", "8", "None", "Srch", ""])}`,
  `ScanT-Group\tOff\t${hpd("T-Group", [...NO_IDS, "Public Safety", "Off", "45.500000", "-100.250000", "15.0", "Circle", "0"])}`,
  `ScanTGID\t${hpd("TGID", [...NO_IDS, "Fire Dispatch", "Off", "2000", "ALL", ...tgidTail("3")])}`,
  "QuickSearch\t01540000",
]);

/** The card, as card-relative path to file text. */
export function fixtureCard(): Record<string, string> {
  return {
    "scanner.inf": scannerInf,
    "profile.cfg": profileText(),
    "discvery.cfg": discvery,
    "app_data.cfg": appData,
    "favorites_lists/f_list.cfg": flist,
    "favorites_lists/f_000001.hpd": trunked,
    "favorites_lists/f_000003.hpd": conventional,
    "HPDB/hpdb.cfg": hpdbCfg,
    "HPDB/s_000900.hpd": state900,
    "HPDB/s_000901.hpd": state901,
    "HPDB/s_000900.avd": avoids,
    "discovery/Conventional/Marine_RUN0001/summary.log": summaryLog,
  };
}

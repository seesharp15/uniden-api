/**
 * Display customisation in profile.cfg: the item codes each screen area accepts and the 147 named
 * colours (FS2 p.28-43, p.56-59).
 *
 * `DispOptItems DispOptId=n DispLayoutId=n item ...` lists the items of one area of one layout;
 * `DispColors DispColorId=n ColorLayoutId=n text back ...` lists text and back colour pairs.
 */
import type { Choice } from "./columns.js";
import { idValue, type TabRecord } from "./tab.js";

/** FS2 p.30: the seven display layouts, with their item layout id and colour layout id (the two differ). */
export const DISPLAY_LAYOUTS: readonly { name: string; dispLayoutId: number; colorLayoutId: number }[] = [
  { name: "Simple Conventional", dispLayoutId: 1, colorLayoutId: 1 },
  { name: "Simple Trunk", dispLayoutId: 2, colorLayoutId: 6 },
  { name: "Detail Conventional", dispLayoutId: 3, colorLayoutId: 2 },
  { name: "Detail Trunk", dispLayoutId: 4, colorLayoutId: 7 },
  { name: "Search/CC", dispLayoutId: 5, colorLayoutId: 3 },
  { name: "Weather", dispLayoutId: 6, colorLayoutId: 4 },
  { name: "Tone Out", dispLayoutId: 7, colorLayoutId: 5 },
];

/** FS2 p.30: the areas a DispOptId names. */
export const DISPLAY_AREAS: Readonly<Record<number, "huge" | "large" | "small" | "icon">> = { 1: "huge", 2: "large", 3: "small", 4: "icon" };

const item = (value: string, label: string): Choice => ({ value, label });

/** FS2 p.56: huge area (System, Department and Channel Option). */
export const DISP_HUGE_ITEMS: readonly Choice[] = [
  item("Empty", "(Empty)"),
  item("CTCSS/DCS", "CTCSS/DCS/NAC"),
  item("FL_Name", "Favorites List Name"),
  item("Frequency", "Frequency"),
  item("NumberTag", "Number Tag"),
  item("SysSubID", "RF Sub System (RFSS) ID"),
  item("ServiceType", "Service Type"),
  item("SiteId", "Site ID"),
  item("SiteName", "Site Name"),
  item("SystemType", "System Type"),
  item("SystemId", "System/Network ID"),
  item("TGID", "TGID"),
  item("UnitId", "Unit ID"),
  item("UnitIdName", "Unit ID Name"),
  item("Volume&Squelch", "Volume & Squelch"),
  item("WACN", "WACN"),
];

/** FS2 p.59: large area (Options A, B, C). The last three are SDS150 only (V2.00); USB Vbus reuses `USB2_vbus`. */
export const DISP_LARGE_ITEMS: readonly Choice[] = [
  item("Empty", "(Empty)"),
  item("BattVoltage", "Battery Voltage"),
  item("CTCSS/DCS", "CTCSS/DCS/NAC"),
  item("D_ErrorCount", "Digital Error Count"),
  item("Filter", "Filter"),
  item("FL_Name", "Favorites List Name"),
  item("Frequency", "Frequency"),
  item("latitude", "Latitude"),
  item("Lcn", "LCN"),
  item("longitude", "Longitude"),
  item("Noise", "Noise"),
  item("NumberTag", "Number Tag"),
  item("SysSubID", "RF Sub System (RFSS) ID"),
  item("Rssi", "RSSI"),
  item("Rssi Bar", "RSSI Graph"),
  item("ServiceType", "Service Type"),
  item("SiteId", "Site ID"),
  item("SiteName", "Site Name"),
  item("SystemType", "System Type"),
  item("SystemId", "System/Network ID"),
  item("TdmaSlot", "TDMA Slot"),
  item("TGID", "TGID"),
  item("UnitId", "Unit ID"),
  item("UnitIdName", "Unit ID Name"),
  item("USB1_vbus", "USB1 Vbus Voltage"),
  item("USB2_vbus", "USB2 Vbus Voltage"),
  item("Volume&Squelch", "Volume & Squelch"),
  item("WACN", "WACN"),
  item("Battery Current", "Battery Current (SDS150)"),
  item("Battery Temperature", "Battery Temperature (SDS150)"),
];

/** FS2 p.59: small area (Options 1-8). Bluetooth is SDS150 only (V2.00). */
export const DISP_SMALL_ITEMS: readonly Choice[] = [
  item("Empty", "(Empty)"),
  item("ATT", "Attenuator"),
  item("SCR", "Broadcast Screen"),
  item("CC", "Close Call"),
  item("Day", "Date"),
  item("P25Status", "Digital Status"),
  item("GPS", "GPS"),
  item("IFX", "IF Exchange"),
  item("Modulation", "Modulation"),
  item("P_Ch", "P-Channel"),
  item("PRI", "Priority Scan"),
  item("REC", "REC"),
  item("REP", "Repeater Find"),
  item("Squelch", "Squelch"),
  item("TdmaSlot", "TDMA Slot"),
  item("Time", "Time"),
  item("Volume", "Volume"),
  item("LVL", "Volume Offset"),
  item("WxPRI", "WX Priority"),
  item("Bluetooth", "Bluetooth (SDS150)"),
];

/**
 * Icon area (ICON1-10). V2.00 no longer prints this list; its layout example uses these codes in the
 * icon slots (FS2 p.34).
 */
export const DISP_ICON_ITEMS: readonly Choice[] = [
  item("Empty", "(Empty)"),
  item("SCR", "Broadcast Screen"),
  item("CC", "Close Call"),
  item("GPS", "GPS"),
  item("IFX", "IF Exchange"),
  item("Modulation", "Modulation"),
  item("P_Ch", "P-Channel"),
  item("PRI", "Priority Scan"),
  item("REC", "REC"),
  item("REP", "Repeater Find"),
  item("LVL", "Volume Offset"),
  item("WxPRI", "WX Priority"),
];

export const DISP_ITEMS_BY_AREA = { huge: DISP_HUGE_ITEMS, large: DISP_LARGE_ITEMS, small: DISP_SMALL_ITEMS, icon: DISP_ICON_ITEMS } as const;

/** FS2 p.56-58: the 147 named colours, as `[name, hex]` with hex as written to the file. */
export const SCANNER_COLORS: readonly (readonly [string, string])[] = [
  ["Aliceblue", "eff7ff"],
  ["Antiquewhite", "f7ebd6"],
  ["Aqua", "00fbf7"],
  ["Aquamarine", "7bffce"],
  ["Azure", "efffff"],
  ["Beige", "eff3d6"],
  ["Bisque", "ffe3bd"],
  ["Black", "000000"],
  ["Blanchedalmond", "ffebc6"],
  ["Blue", "0000ff"],
  ["Blueviolet", "8429de"],
  ["Brass", "b5a542"],
  ["Brown", "a52929"],
  ["Burlywood", "d6b584"],
  ["Cadetblue", "5a9c9c"],
  ["Chartreuse", "7bff00"],
  ["Chocolate", "ce6718"],
  ["Coolcopper", "d68418"],
  ["Copper", "bd00de"],
  ["Coral", "ff7f4a"],
  ["Cornflower", "bdefde"],
  ["Cornflowerblue", "6390e7"],
  ["Cornsilk", "fff7d6"],
  ["Crimson", "d61039"],
  ["Cyan", "00ffff"],
  ["Darkblue", "000084"],
  ["Darkbrown", "d60800"],
  ["Darkcyan", "008884"],
  ["Darkgoldenrod", "b58408"],
  ["Darkgray", "a5a5a5"],
  ["Darkgreen", "006300"],
  ["Darkkhaki", "b5b56b"],
  ["Darkmagenta", "840084"],
  ["Darkolivegreen", "526b29"],
  ["Darkorange", "ff8800"],
  ["Darkorchid", "9431c6"],
  ["Darkred", "840000"],
  ["Darksalmon", "e79473"],
  ["Darkseagreen", "8cb98c"],
  ["Darkslateblue", "423d84"],
  ["Darkslategray", "294e4a"],
  ["Darkturquoise", "00cace"],
  ["Darkviolet", "8c00ce"],
  ["Deeppink", "ff108c"],
  ["Deepskyblue", "00bdff"],
  ["Dimgray", "636763"],
  ["Dodgerblue", "188cff"],
  ["Feldspar", "f7cede"],
  ["Firebrick", "ad2121"],
  ["Floralwhite", "fff7ef"],
  ["Forestgreen", "218821"],
  ["Fuchsia", "f700f7"],
  ["Gainsboro", "d6dad6"],
  ["Ghostwhite", "f7f7ff"],
  ["Gold", "ffd600"],
  ["Goldenrod", "d6a118"],
  ["Gray", "7b7f7b"],
  ["Green", "007f00"],
  ["Greenyellow", "adff29"],
  ["Honeydew", "efffef"],
  ["Hotpink", "ff67ad"],
  ["Indianred", "c65a5a"],
  ["Indigo", "4a007b"],
  ["Ivory", "ffffef"],
  ["Khaki", "efe38c"],
  ["Lavender", "dee3f7"],
  ["Lavenderblush", "ffefef"],
  ["Lawngreen", "7bfb00"],
  ["Lemonchiffon", "fff7c6"],
  ["Lightblue", "add6de"],
  ["Lightcoral", "ef7f7b"],
  ["Lightcyan", "deffff"],
  ["Lightgoldenrodyellow", "f7f7ce"],
  ["Lightgray", "ced2ce"],
  ["Lightgreen", "8ceb8c"],
  ["Lightpink", "ffb1bd"],
  ["Lightsalmon", "ff9c73"],
  ["Lightseagreen", "18ada5"],
  ["Lightskyblue", "84caf7"],
  ["Lightslategray", "738494"],
  ["Lightsteelblue", "adc2d6"],
  ["Lightyellow", "ffffde"],
  ["Lime", "00ff00"],
  ["Limegreen", "31ca31"],
  ["Linen", "f7efde"],
  ["Magenta", "ff00ff"],
  ["Maroon", "7b0000"],
  ["Mediumaquamarine", "63caa5"],
  ["Mediumblue", "0000c6"],
  ["Mediumorchid", "b556ce"],
  ["Mediumpurple", "8c6fd6"],
  ["Mediumseagreen", "39b16b"],
  ["Mediumslateblue", "7367e7"],
  ["Mediumspringgreen", "00f794"],
  ["Mediumturquoise", "42cec6"],
  ["Mediumvioletred", "c61484"],
  ["Midnightblue", "18186b"],
  ["Mintcream", "effff7"],
  ["Mistyrose", "ffe3de"],
  ["Moccasin", "ffe3b5"],
  ["Navajowhite", "ffdaad"],
  ["Navy", "00007b"],
  ["Oldlace", "f7f3de"],
  ["Olive", "7b7f00"],
  ["Olivered", "6b8c21"],
  ["Orange", "ffa100"],
  ["Orangered", "ff4600"],
  ["Orchid", "d66fd6"],
  ["Palegoldenrod", "e7e7a5"],
  ["Palegreen", "94fb94"],
  ["Paleturquoise", "adebe7"],
  ["Palevioletred", "d66f8c"],
  ["Papayawhip", "ffefce"],
  ["Peachpuff", "ffd6b5"],
  ["Peru", "c68039"],
  ["Pink", "ffbdc6"],
  ["Plum", "d69cd6"],
  ["Powderblue", "addede"],
  ["Purple", "7b007b"],
  ["Red", "ff0000"],
  ["Richblue", "08adde"],
  ["Rosybrown", "b58c8c"],
  ["Royalblue", "3967de"],
  ["Saddlebrown", "844610"],
  ["Salmon", "f77f6b"],
  ["Sandybrown", "efa15a"],
  ["Seagreen", "298852"],
  ["Seashell", "fff3e7"],
  ["Sienna", "9c5229"],
  ["Silver", "bdbdbd"],
  ["Skyblue", "84cae7"],
  ["Slateblue", "635ac6"],
  ["Slategray", "6b7f8c"],
  ["Snow", "fff7f7"],
  ["Springgreen", "00ff7b"],
  ["Steelblue", "4280ad"],
  ["Tan", "ceb18c"],
  ["Teal", "007f7b"],
  ["Thistle", "d6bdd6"],
  ["Tomato", "ff6342"],
  ["Turquoise", "39dece"],
  ["Violet", "e780e7"],
  ["Wheat", "efdaad"],
  ["White", "ffffff"],
  ["Whitesmoke", "eff3ef"],
  ["Yellow", "ffff00"],
  ["Yellowgreen", "94ca31"],
];

export const colorNameOf = (hex: string): string => SCANNER_COLORS.find(([, h]) => h === hex.toLowerCase())?.[0] ?? hex;
export const colorHexOf = (name: string): string | undefined => SCANNER_COLORS.find(([n]) => n.toLowerCase() === name.toLowerCase())?.[1];

/** One `DispOptItems` row read: which area of which layout, and its item codes. */
export interface DisplayItems {
  dispOptId: number;
  dispLayoutId: number;
  items: string[];
}

/** One `DispColors` row read: which colour group of which layout, and its text/back pairs. */
export interface DisplayColors {
  dispColorId: number;
  colorLayoutId: number;
  pairs: { text: string; back: string }[];
}

export function readDisplayItems(rec: TabRecord): DisplayItems {
  return { dispOptId: idValue(rec.fields[0]), dispLayoutId: idValue(rec.fields[1]), items: rec.fields.slice(2) };
}

export function readDisplayColors(rec: TabRecord): DisplayColors {
  const tail = rec.fields.slice(2);
  const pairs: DisplayColors["pairs"] = [];
  for (let i = 0; i < tail.length; i += 2) pairs.push({ text: tail[i] ?? "", back: tail[i + 1] ?? "" });
  return { dispColorId: idValue(rec.fields[0]), colorLayoutId: idValue(rec.fields[1]), pairs };
}

export function displayItemsRecord(d: DisplayItems): TabRecord {
  return { tag: "DispOptItems", fields: [`DispOptId=${d.dispOptId}`, `DispLayoutId=${d.dispLayoutId}`, ...d.items] };
}

export function displayColorsRecord(d: DisplayColors): TabRecord {
  return { tag: "DispColors", fields: [`DispColorId=${d.dispColorId}`, `ColorLayoutId=${d.colorLayoutId}`, ...d.pairs.flatMap((p) => [p.text, p.back])] };
}

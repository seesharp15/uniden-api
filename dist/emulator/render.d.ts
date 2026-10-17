/**
 * Byte-exact rendering of what the SDS100 sends: the STS screen dump (17 lines while scanning,
 * three of them large; 10 large lines in a menu; a popup form), the GSI ScannerInfo document
 * with the radio's element and attribute order and whitespace, the MSI menu document with its
 * quirks (a space before the root's `>`, two spaces before each item's `/>`, 20 items per page),
 * and the GLT lists. Shapes come from captures of a real SDS100 on firmware 1.23.15.
 */
export declare const LARGE = 24;
export declare const SMALL = 30;
export declare const XML_HEAD = "<?xml version=\"1.0\" encoding=\"utf-8\"?>";
/** The nine STS tail fields as the owner's radio sends them while scanning. */
export declare const STS_TAIL: string[];
export declare const fit: (text: string, width: number) => string;
export declare const esc: (text: string) => string;
export interface Line {
    text: string;
    style?: string;
    large?: boolean;
}
/** `STS,<form>,<text>,<style>,...,<tail>` from lines; commas inside text become tabs as the radio does. */
export declare function renderSts(lines: Line[], tail?: readonly string[]): string;
/** The clock as the top line shows it: `Oct.3 14:05`, right of column 14. */
export declare function clockText(date: Date): string;
export interface ScanScreen {
    clock: Date;
    /** The F0 row's ten quick-key cells, `-` for unassigned, the digit for assigned, `*` for off. */
    fqk: string;
    sqk: string;
    dqk: string;
    volume: number;
    squelch: number;
    tag: string;
    system: string;
    list: string;
    department: string;
    site: string;
    /** The large status line: `ID Scanning...`, `Scanning...`, the channel name while receiving. */
    status: string;
    nac?: string | undefined;
    frequency: string;
    systemType: string;
    rssi: string;
    noise: string;
    /** The signal meter's two glyphs after the clock (0xA8 0xA9 ... 0xAE 0xAF); empty when nothing is received. */
    meter: string;
    /** Icons at the end of the F0 row (0x1a 0x1b on the owner's radio: the battery and USB glyphs). */
    icons: string;
    knob?: {
        kind: "volume" | "squelch";
        level: number;
        battery: string;
    } | undefined;
    softKeys?: [string, string, string] | undefined;
    /** Func lit: the F glyph (0x02 0x03) opens the top row, as the owner's radio draws it. */
    func?: boolean | undefined;
    /** Each held level's row is highlighted (its style row all `*`), as the owner's radio draws a hold. */
    highlight?: readonly ("system" | "department" | "site" | "channel")[] | undefined;
    /** During a call: the talkgroup row (`TGID:191h`) and the service type row (`Law Dispatch`). */
    call?: {
        tgid?: string | undefined;
        service?: string | undefined;
    } | undefined;
}
/** The detail screen while scanning, 17 lines, lines 5, 7 and 9 large (the system, department and status). */
export declare function scanLines(s: ScanScreen): Line[];
/** A menu level: the title underlined, then up to 9 entries, the cursor row starred; all large. */
export declare function menuLines(title: string, entries: string[], cursor: number): Line[];
/** A number entry: the title, the value with the cursor under its first or last column, the unit. */
export declare function inputLines(title: string, value: string, cursorAt: number, added: string): Line[];
/** The two-line popup over scanning (`Site Hold On`, `Close Call` / `CC DND`), 12 lines, form 001111111100. */
export declare function popupLines(first: string, second: string): Line[];
export interface GsiContext {
    mode: string;
    screen: string;
    list?: {
        name: string;
        index: number;
        qKey: string;
        nTag: string;
        dbCounter: number;
    } | undefined;
    system?: {
        name: string;
        index: number;
        type: string;
        qKey: string;
        nTag: string;
        hold: boolean;
        avoid: string;
    } | undefined;
    department?: {
        name?: string | undefined;
        index: number;
        qKey: string;
        hold: boolean;
        avoid: string;
    } | undefined;
    tgid?: {
        index: number;
        tgid: string;
        name?: string | undefined;
        hold: boolean;
        nTag: string;
    } | undefined;
    conv?: {
        name: string;
        index: number;
        freq: string;
        mod: string;
        hold: boolean;
        nTag: string;
        avoid: string;
    } | undefined;
    site?: {
        name: string;
        index: number;
        qKey: string;
        hold: boolean;
        mod: string;
    } | undefined;
    siteFrequency?: {
        freq: string;
        nac: string;
        search: boolean;
    } | undefined;
    /** ViewDescription's InfoArea1: `SITE HOLD` on the owner's radio during a site hold. */
    infoArea1?: string | undefined;
    dualWatch: {
        pri: string;
        cc: string;
        wx: string;
    };
    property: {
        F: string;
        VOL: number;
        SQL: number;
        Sig: number;
        Att: string;
        Rec: string;
        KeyLock: string;
        P25Status: string;
        Mute: string;
        Backlight: number;
        A_Led: string;
        Dir: string;
        Rssi: string;
    };
    overwrite?: string | undefined;
    popup?: string[] | undefined;
    menuIndex?: number | undefined;
}
/** The ScannerInfo document as the SDS100 formats it: CR line ends, two-space indent, ` />`. */
export declare function renderGsi(c: GsiContext): string;
/** `GSI,<XML>,\r<?xml ...?>\r<document>` as the radio frames an XML reply. */
export declare const xmlReply: (command: string, document: string) => string;
export interface MsiItem {
    name: string;
    index: number;
    value?: string | undefined;
}
export declare const MSI_PAGE = 20;
/** The root Index the radio prints: a firmware pointer, not a menu id. */
export declare const MSI_ROOT_INDEX = 4293037708;
/** The most a single MSI reply carries, in bytes: Select Favorites' pages were 1256, 1257 and 871 (SDS100-BEHAVIOR.md 4.3). */
export declare const MSI_PAGE_BYTES = 1257;
/**
 * A TypeSelect level as the radio pages it: items fill a reply until the next would pass
 * MSI_PAGE_BYTES; each MSI read returns the next page and the last wraps to the first.
 */
export declare function renderMsiPages(name: string, value: string, selected: number, items: MsiItem[]): string[];
/** Kept for callers that page by count. */
export declare function renderMsiSelect(name: string, value: string, selected: number, items: MsiItem[], page: number): string;
/**
 * MSI on a prompt (Confirm?, Confirm Delete?): no Name, no items, only the footer (measured: the
 * radio's reply carries no Name; the exact bytes have not been captured).
 */
export declare const MSI_PROMPT = "<MSI >\r  <Footer No=\"1\" EOT=\"1\"/>\r</MSI>";
export declare function renderMsiInput(name: string, value: string, maxLength: number, enableKeys: string, added?: string): string;
/** The TypeError document, which the radio sends without CR separators between its elements. */
export declare const MSI_TYPE_ERROR = "<MSI MenuType=\"TypeError\" >  <MenuErrorMsg Text=\"The scanner is in state that you can&apos;t remote control.&#xD;Please goto scan mode to remote control.\" ScanButton=\"1\"  />  <Footer No=\"1\" EOT=\"1\"/></MSI>";
export declare const GLT_PAGE = 20;
/** One GLT page: rows with no indentation, a Footer, CR separators. */
export declare function renderGlt(rows: string[], page: number): string;
//# sourceMappingURL=render.d.ts.map
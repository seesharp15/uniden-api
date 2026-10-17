/**
 * The menu engine: walks the menu tree from the data package the way the radio does. The knob
 * moves a cursor that wraps; E or a push goes into a submenu, takes a value, flips an On/Off row
 * or opens an entry; Menu goes up one level with the cursor on the entry it came from, and from
 * the main menu back to scanning; soft key 1 and Avoid leave altogether. Value lists remember the
 * choice and reopen on it; number entry follows MaxLength and EnableKeys with the first digit
 * replacing the shown value, `.` deleting, E taking and Menu cancelling. Items hidden from MSI
 * are on screen but left out of the listing; MSV with their index still works. Levels whose
 * entries are the owner's objects are filled from the scenario.
 */
import type { MenuNode, MenuTree } from "../data/types.js";
import type { Scenario } from "./scenario.js";
export interface MenuLevel {
    node: MenuNode;
    /** Where this level's setting lives: the ancestors' names and its own, joined. */
    key: string;
    /** The entries as shown, in order, with the tree node behind each (an instance has a synthetic node). */
    entries: {
        name: string;
        node: MenuNode;
        value?: string | undefined;
        hidden: boolean;
        index: number;
        instanceOf?: string | undefined;
    }[];
    cursor: number;
    /** The MSI page the next read returns: each read moves on and wraps; any key starts again at 0. */
    page: number;
    /** The owner's object this level is about (a favorites list, a system, ...), when entered through one. */
    instance?: {
        kind: string;
        name: string;
    } | undefined;
    /** A `Confirm?` or `Confirm Delete?` screen: E or the knob push runs it (after the screen closes), any other key goes back. */
    confirm?: {
        lines: string[];
        run: () => void;
    } | undefined;
    /** A number entry that makes something (Input TGID, Input Frequency): the text taken is handed here. */
    onTake?: ((text: string) => void) | undefined;
    /** For number entry. */
    input?: {
        text: string;
        fresh: boolean;
    } | undefined;
    /**
     * A prompt that is one step of a sequence (Set Date asks the year, then the month, then the day). In a
     * chain the earlier steps stay below it, so Menu goes back one step (Edit Srch Limit: the upper limit
     * goes back to the lower, measured 2026-10-03).
     */
    sequence?: {
        steps: MenuNode[];
        at: number;
        chain?: boolean;
    } | undefined;
}
export interface MenuEngineOptions {
    tree: MenuTree;
    scenario: Scenario;
    /** The current value of a setting by its node path, for value lists and On/Off rows. */
    settings: Map<string, string>;
    /** The On/Off value of an owner-object row (a favorites list in Select Lists to Monitor), from the radio's state. */
    instanceValue?: (kind: string, name: string) => string | undefined;
    /** An action the radio itself carries out (Set All Lists On/Off); true when it did. */
    onAction?: (name: string) => boolean;
    /**
     * Set Quick Key Status: the 100 rows, `00:<name>` On or Off, `01:-----` --- where no list (or, under
     * a favorites list, no system) has the key (BCDx36HP Menu Tree Spec V1.07); `list` names the favorites
     * list for its systems' keys. `onQuickKey` turns one on or off.
     */
    quickKeyRows?: (list?: string) => {
        name: string;
        value: string;
    }[];
    onQuickKey?: (key: string, on: boolean, list?: string) => void;
}
/**
 * What a screen, mode or action the emulator does not emulate opens (the owner, 2026-10-03): a menu level
 * named after it with this one row, which does nothing; Menu goes back.
 */
export declare const CONNECT_ROW = "Connect your scanner to use this";
/** A site frequency as the radio names it: ` 851.012500MHz`. */
export declare const frequencyName: (mhz: string) => string;
export declare class MenuEngine {
    readonly tree: MenuTree;
    readonly scenario: Scenario;
    readonly settings: Map<string, string>;
    private readonly instanceValue;
    private readonly onAction;
    private readonly quickKeyRows;
    private readonly onQuickKey;
    private stack;
    constructor(options: MenuEngineOptions);
    get open(): boolean;
    get level(): MenuLevel | null;
    get depth(): number;
    /** The screen title: the node's title when it differs from its entry name. */
    get title(): string;
    path(): string;
    close(): void;
    /** Opens the main menu, or the level an MNU id names. */
    openMnu(id: string): boolean;
    private findMnu;
    private push;
    private entriesOf;
    /** The ten custom searches: the scenario's, else the radio's own Custom 0-9 with their defaults. */
    private customSearches;
    /** The custom search the menu came through, if any. */
    private searchHere;
    /** What the custom search the menu came through stores for an entry, if it is one of its settings. */
    private searchValue;
    /** What the emulator does not emulate: a level with one row, connect the scanner. */
    private notEmulated;
    /** Whether the system the menu came through is P25 trunked (the type whose menus were measured). */
    private isP25;
    /** The object of a kind the menu was entered through (the nearest one up the stack), by name. */
    private through;
    /**
     * The owner's objects a level lists, from the scenario: under a favorites list only its systems,
     * under a system only its sites and departments, under a department only its channels.
     */
    private instances;
    /** What the cursor is on. */
    current(): MenuLevel["entries"][number] | null;
    /** The knob: moves the cursor and wraps at both ends. */
    turn(step: 1 | -1): void;
    /** The entries MSI lists: hidden ones are left out; their index is skipped. */
    listed(): MenuLevel["entries"];
    /** E or the knob push. Returns what happened, for the radio to react (a popup, leaving the menu, a load). */
    enter(): "entered" | "chosen" | "flipped" | "nothing" | "left" | "info";
    /** The objects the menu was entered through, found in the scenario by name. */
    private resolve;
    /** The array an object of this kind lives in, under the objects the menu came through. */
    private siblings;
    /** `FAVORITES 2`, `SYSTEM 0`, `SITE 0`, `DEPARTMENT 0`: the base and the lowest number not taken (SDS100-BEHAVIOR.md 5). */
    private numbered;
    /** Puts a new object on its level, points the cursor at it and opens it, as the radio does. */
    private openNew;
    /**
     * A new object on the current level (a `Select ...` list): a favorites list, a system of `type`, a
     * site or a department is made and opened at once (SDS100-BEHAVIOR.md 5).
     */
    private create;
    /** A screen that asks: `lines` as the radio draws them; E runs `yes` once it has closed, any other key goes back. */
    private prompt;
    /** A number entry that makes the object it names: Input TGID or Input Frequency, then the new object opens. */
    private entry;
    /** The actions on the owner's objects: New, Delete (after Confirm Delete?), Copy System. */
    private act;
    /** On a Confirm? screen: yes closes it and runs its action; anything else goes back to where it was asked. */
    answerConfirm(yes: boolean): void;
    /** Recomputes the current level's entries (objects added, deleted or renamed), keeping the cursor on its entry. */
    private refresh;
    /** A name typed into Rename or Edit Name: the object takes it, and settings kept under its old name follow. */
    private rename;
    /** A key in a number entry: digits as EnableKeys allows, `.` deletes, E takes, Menu cancels. */
    inputKey(key: string): "typed" | "taken" | "cancelled" | "nothing";
    /** Takes the typed value: the next prompt of a sequence opens, or the parent returns. */
    private take;
    /** Text entered through MSV into a number or text entry. */
    setText(text: string): boolean;
    /** Menu: up one level with the cursor on the entry it came from; from the main menu out. */
    back(): boolean;
    /** MSV by index: the item with that Index, hidden or not. */
    chooseIndex(index: number): ReturnType<MenuEngine["enter"]>;
    /**
     * The MSI page for the current level: the 20 listed entries around the cursor. Reading again without
     * moving returns the same page; moving the cursor past them brings the next (RadioFreq's
     * docs/live/sds100-behavior.md: "Move the cursor with the knob and read again").
     */
    nextPage(): {
        page: number;
        pages: number;
    };
}
//# sourceMappingURL=menu.d.ts.map
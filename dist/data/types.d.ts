/**
 * The shapes of the data package. They mirror the schema the records are written against in
 * the private research workshop; the JSON files here are generated from those records and are
 * never edited by hand.
 */
/** The radios the data describes. Detect at run time with MDL and VER; never assume models equal. */
export type Model = "SDS100" | "SDS150" | "SDS200" | "BCD436HP" | "BCD536HP" | "HP-1" | "HP-2";
/** How a fact is known. A claim moves up a level only with evidence attached. */
export type Confidence = "measured" | "documented" | "reported" | "inferred" | "conflicting";
/** How a command's availability on one model is known. */
export type Availability = Confidence | "absent" | "unknown";
/** What a command does to the radio. A read-only connection refuses anything but `read-only`. */
export type EffectClass = "read-only" | "reversible" | "setting" | "destructive" | "hazardous";
/** Which wire protocol a command belongs to. */
export type Protocol = "remote" | "hp-tab" | "subcpu" | "bcd396t";
export type CommandStatus = "documented" | "undocumented" | "preliminary" | "legacy";
export type Hazard = "drops-port" | "power-cycle-to-exit" | "reboots" | "locks-radio" | "silences-port" | "streams-until-stopped" | "writes-card";
export type Requirement = "scan-mode" | "not-in-menu" | "in-menu" | "program-mode" | "site-enabled" | "waterfall-mode" | "analysis-running" | "hp-checksum-off" | "usb-serial-mode" | "network";
export type FieldType = "int" | "decimal" | "freq-mhz" | "freq-hz" | "string" | "text" | "enum" | "flags" | "index" | "key-code" | "path" | "raw";
export interface Source {
    ref: string;
    page?: number;
    pages?: string;
    path?: string;
    file?: string;
    date?: string;
    firmware?: string;
    note?: string;
}
export interface Field {
    name: string;
    type: FieldType;
    required?: boolean;
    /** `[min, max]`, or per model. */
    range?: [number, number] | {
        byModel: Partial<Record<Model, [number, number]>>;
    };
    /** Inline values, or a reference into the enumerations such as `{ ref: "enums.keys" }`. */
    values?: string[] | {
        ref: string;
    };
    /** Fixed length for `flags` fields. */
    length?: number;
    emptyMeans?: "unchanged";
    description?: string;
    note?: string;
}
export interface Reply {
    pattern: string;
    fields?: Field[];
    /** An XML document type described under `xml/`. */
    xml?: string;
    binary?: {
        bytes: number;
        terminator?: string;
    };
    description?: string;
}
export interface Form {
    id: string;
    request: string;
    fields: Field[];
    reply?: Reply | Reply[];
    effect: EffectClass;
    requires: Requirement[];
    notes?: string[];
}
export interface ModelAvailability {
    status: Availability;
    firmware?: string;
    note?: string;
}
export interface Measurement {
    date: string;
    model: Model;
    firmware: string;
    sent: string;
    received: string;
    note?: string;
    source: Source;
}
export interface CommandRecord {
    /** Exact wire case (`VOL`, `cdb`). */
    name: string;
    title: string;
    protocol: Protocol;
    status: CommandStatus;
    summary: string;
    confidence: Confidence;
    /** Source key to the version of that document the command appears in. */
    documentedIn?: Record<string, string>;
    history?: {
        version: string;
        change: string;
    }[];
    models: Partial<Record<Model, ModelAvailability>>;
    forms: Form[];
    replyClasses?: string[];
    paged?: boolean;
    noReply?: boolean;
    hazard?: Hazard | null;
    /** The library refuses the command unless the caller opts in. */
    denylist?: boolean;
    timing?: {
        roundTripMs?: {
            median?: number;
            max?: number;
        };
        notes?: string[];
    };
    measured?: Measurement[];
    /** The same shape as `measured`, seen by a third party or in notes that are not a source of truth. */
    reported?: Measurement[];
    sources: Source[];
    errata?: string[];
    notes: string[];
    /** False while the record is a mechanical seed that nobody has checked against the sources. */
    reviewed: boolean;
}
export interface CommandsFile {
    generated: string;
    source: string;
    count: number;
    commands: CommandRecord[];
}
export type MenuNodeType = "menu" | "value-list" | "number" | "text" | "location" | "onoff-list" | "onoff-row" | "info" | "prompt" | "action" | "mode" | "instance-list";
export interface MenuNode {
    name: string;
    type: MenuNodeType;
    title?: string;
    values?: string[];
    default?: string;
    input?: {
        maxLength: number;
        enableKeys?: string;
        addedInformation?: string;
    };
    hiddenFromMsi?: boolean;
    mnu?: string;
    effect: EffectClass;
    crawlSafe: boolean;
    /** For `instance-list` nodes: what kind of object each entry is. */
    instanceOf?: string;
    file?: {
        record?: string;
        field?: string;
    };
    children?: MenuNode[];
    sources: Source[];
    notes?: string[];
}
export interface MenuTree {
    model: Model;
    firmware: string;
    sources: Source[];
    root: MenuNode;
}
export interface ModelRecord {
    id: Model;
    name: string;
    family: string;
    mdl: string[];
    usb?: {
        vendorId: string;
        productId: string;
        product?: string;
        class?: string;
    };
    ports?: {
        name: string;
        role: string;
        usb?: {
            productId: string;
        };
    }[];
    transports: string[];
    baudRate?: number;
    display?: {
        lines: number;
        largeWidth: number;
        smallWidth: number;
        stsTailFields?: number;
    };
    ranges?: Partial<Record<"volume" | "squelch", [number, number]>>;
    firmware?: {
        known?: string[];
        latestKnown?: string;
        sub?: {
            known?: string[];
            latestKnown?: string;
        };
    };
    sources: Source[];
    notes?: string[];
}
export interface ModelsFile {
    generated: string;
    models: ModelRecord[];
}
export interface SentinelRule {
    element: string;
    attribute: string;
    compare?: "number" | "string";
    sentinel: number | string;
    text: string;
    absent?: boolean;
    note?: string;
}
/** The scan-state fold rules, as `scan-state.json` carries them. */
export interface ScanStateFile {
    classify: {
        state: string;
        screens?: string[];
        modes?: string[];
        elements?: string[];
        mode_contains?: string;
        any_hold?: boolean;
        reason: string | null;
        reason_takes_mode?: boolean;
    }[];
    unknownReason: {
        nothing: string;
        unrecognised: string;
    };
    channelTags: string[];
    channelHolds?: Record<string, string>;
    retainedElements: Record<string, string>;
    retained: string[];
    holdLevels: string[];
    scanningState: string;
    sweepingScreens: string[];
    noRssi?: string;
    sentinels: Record<string, SentinelRule>;
    note?: string;
    staleMeans?: string;
}
/** The enumerations the typed command layer validates against. */
export interface EnumsFile {
    generated?: string;
    interim?: string;
    keys: {
        code: string;
        label: string;
        models?: Partial<Record<Model, boolean>>;
    }[];
    keyModes: {
        value: string;
        label: string;
        documented: boolean;
    }[];
    avoidStatus: {
        value: number;
        label: string;
    }[];
    holdTargets: string[];
    navTargets: string[];
    avoidTargets: string[];
    /** Per target kind: what each command takes for it, as the specification's matrix has it. */
    targets: Record<string, {
        label: string;
        parent: string;
        hold: string[] | null;
        nav: string[] | null;
        avoid: string[] | null;
        hold_note?: string;
        nav_note?: string;
        avoid_note?: string;
    }>;
    targetLabels: Record<string, string>;
    listKinds: {
        kind: string;
        parent: string | null;
        label: string;
    }[];
    listFields?: Record<string, string[]>;
    jpmModes: {
        value: string;
        label: string;
        needsIndex: boolean;
    }[];
    mnuIds: {
        value: string;
        label: string;
        needsIndex: boolean;
    }[];
    analysisModes: {
        value: string;
        label: string;
        pausable: boolean;
        parameters: string[];
        cadenceMs?: number | null;
        acknowledged: boolean;
        site: boolean;
        removedOn: Model[];
    }[];
    analysisValues: {
        frequency: [number, number];
        span: number[];
        step: number[];
        modulation: string[];
        sampling_rate: number[];
    };
    /** The 47 service slots in order: PST1..PST37 then CST1..CST10. */
    serviceTypes: {
        id: string;
        name: string | null;
    }[];
    urcErrors: {
        code: string;
        meaning: string;
    }[];
    stsTail?: string[];
    gstTail?: string[];
}
//# sourceMappingURL=types.d.ts.map
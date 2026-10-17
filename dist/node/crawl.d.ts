/**
 * The read-only menu crawler: walks a radio's menus through MNU, MSI, MSV and MSB, captures every
 * reply verbatim, and compares each level with the menu tree in the data package. It never
 * chooses a value, never flips a row, never enters an entry the tree does not mark safe, and
 * it reads the radio's settings before and after to prove nothing changed.
 *
 * Dry-run it against the emulator first (`uniden-api crawl --emulator`), then on a radio with
 * the port free.
 */
import type { MenuTree } from "../data/types.js";
import type { Scanner } from "../core/scanner.js";
export interface CrawlLevel {
    path: string[];
    title: string;
    menuType: string;
    value: string;
    selected: string;
    entries: {
        name: string;
        index: string;
        value?: string;
    }[];
    input?: Record<string, string>;
    /** Verbatim replies, Latin-1 text. */
    msi: string[];
    sts: string;
    gsi: string;
    /** How this level compares with the data tree. */
    diff: string[];
    skipped: {
        name: string;
        why: string;
    }[];
}
export interface CrawlReport {
    identity: {
        model: string;
        firmware: string;
    };
    started: string;
    finished: string;
    baseline: Record<string, string>;
    after: Record<string, string>;
    unchanged: boolean;
    levels: CrawlLevel[];
    problems: string[];
    /** Entries the radio showed that the tree does not have, by path. */
    unknownEntries: {
        path: string[];
        name: string;
        index: string;
    }[];
}
export interface CrawlOptions {
    tree: MenuTree;
    /** Milliseconds for the whole crawl; default 15 minutes. */
    deadlineMs?: number;
    maxDepth?: number;
    /** Enter at most this many instances of an owner-object level (favorites lists, systems...). */
    instancesPerLevel?: number;
    log?: (line: string) => void;
}
export declare function crawlMenus(scanner: Scanner, options: CrawlOptions): Promise<CrawlReport>;
//# sourceMappingURL=crawl.d.ts.map
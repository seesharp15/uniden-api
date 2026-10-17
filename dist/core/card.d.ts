import type { Scanner } from "./scanner.js";
export interface CardEntry {
    name: string;
    isDir: boolean;
    /** As the radio gives it: YYYY/MM/DD_HH:MM:SS. */
    date: string;
    size: number | null;
}
export interface CardFile {
    data: Uint8Array;
    /** The SUM the radio sent, and whether the bytes match it. */
    sum: string;
    sumOk: boolean;
}
/** The radio's checksum for a file: the byte sum modulo 65536, four uppercase hex digits. */
export declare function cardChecksum(data: Uint8Array): string;
/**
 * Enters program mode: the status push is stopped (and what it had queued allowed to arrive), then PRG.
 * Inside a menu PRG is refused (NG): leave the menu first.
 */
export declare function enterProgramMode(scanner: Scanner, options?: {
    settleMs?: number;
    replyMs?: number;
    enterMs?: number;
}): Promise<void>;
/** DIR,<path> in program mode: the folder's files and folders, in the radio's order. */
export declare function listCardFolder(scanner: Scanner, path: string): Promise<CardEntry[]>;
/** FPR then FRX in program mode: one file, whole, with the radio's checksum checked. */
export declare function readCardFile(scanner: Scanner, path: string, options?: {
    idleMs?: number;
}): Promise<CardFile>;
/**
 * FTX in program mode: `FTX,<path>,<size>`, FTX,OK, then the bytes in `chunk`-byte pieces `paceMs` apart,
 * then the radio's SUM. A file of that name is replaced. The radio's checksum must match, or this throws.
 */
export declare function writeCardFile(scanner: Scanner, path: string, data: Uint8Array, options?: {
    chunk?: number;
    paceMs?: number;
}): Promise<{
    sum: string;
}>;
/**
 * Leaves program mode with MSM,<seconds>: the radio saves its state, shows Mass Storage and reboots back
 * to Serial mode by itself about that many seconds later. The port drops, so no reply is waited for.
 */
export declare function leaveProgramMode(scanner: Scanner, seconds?: number): Promise<void>;
//# sourceMappingURL=card.d.ts.map
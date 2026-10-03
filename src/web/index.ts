/**
 * uniden-api/web: Web Serial helpers. Browser only (Chromium-based desktop browsers).
 *
 * A real Web Serial `SerialPort` satisfies `RadioPort` as is; these helpers cover what a page
 * has to do around it: tell whether Web Serial is usable, ask for a port filtered to Uniden's
 * vendor id, reopen an already granted port on the next visit without prompting, turn open
 * failures into messages fit for a user, and find a local scanner service the page's own
 * server names (never guessed).
 */
import { PortError, type PortErrorKind } from "../core/errors.js";
import { UNIDEN_USB_VENDOR_ID, type RadioPort } from "../core/port.js";

export { UNIDEN_USB_VENDOR_ID };

/** The members of the Web Serial API this entry point uses; TypeScript's DOM library lacks them. */
export interface WebSerialPortFilter {
  usbVendorId?: number;
  usbProductId?: number;
}

export interface WebSerialPort extends RadioPort {
  addEventListener?(type: "disconnect", listener: (event: Event) => void): void;
}

export interface WebSerial {
  requestPort(options?: { filters?: WebSerialPortFilter[] }): Promise<WebSerialPort>;
  getPorts(): Promise<WebSerialPort[]>;
  addEventListener?(type: "disconnect" | "connect", listener: (event: Event) => void): void;
}

export type SerialSupport = { supported: true } | { supported: false; reason: "insecure" | "unsupported"; detail: string };

interface SerialHost {
  isSecureContext?: boolean;
  navigator?: { serial?: Partial<WebSerial> };
}

function host(): SerialHost {
  return globalThis as unknown as SerialHost;
}

/** Whether this page can open a serial connection. Does not trust the bare presence of `navigator.serial`. */
export function serialSupport(): SerialSupport {
  const h = host();
  if (!h.isSecureContext) return { supported: false, reason: "insecure", detail: "Connecting to a device needs a secure page (https, or localhost)." };
  if (typeof h.navigator?.serial?.requestPort !== "function") return { supported: false, reason: "unsupported", detail: "This browser cannot open a serial connection to a device. Use a Chromium-based desktop browser." };
  return { supported: true };
}

function serial(): WebSerial {
  const s = serialSupport();
  if (!s.supported) throw new PortError(s.reason, s.detail);
  return host().navigator?.serial as WebSerial;
}

export interface PortMemoryOptions {
  /** The storage key that remembers a port was granted; default `uniden-api.portGranted`. */
  storageKey?: string;
}

const DEFAULT_KEY = "uniden-api.portGranted";

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function storage(): StorageLike | null {
  try {
    const s = (globalThis as unknown as { localStorage?: StorageLike }).localStorage;
    return s ?? null;
  } catch {
    return null;
  }
}

/** Whether a port has been granted here before. Storage failures read as "yes", so a prompt is never skipped by mistake. */
export function portWasGranted(options: PortMemoryOptions = {}): boolean {
  try {
    return storage()?.getItem(options.storageKey ?? DEFAULT_KEY) === "1";
  } catch {
    return true;
  }
}

export function rememberPortGranted(options: PortMemoryOptions = {}): void {
  try {
    storage()?.setItem(options.storageKey ?? DEFAULT_KEY, "1");
  } catch {
    /* storage may be blocked; the next visit will ask */
  }
}

export function forgetPortGranted(options: PortMemoryOptions = {}): void {
  try {
    storage()?.removeItem(options.storageKey ?? DEFAULT_KEY);
  } catch {
    /* nothing to forget */
  }
}

/**
 * A previously granted port, reopened without a prompt, or null. Asked only once a port has
 * been granted here: on macOS, Chrome's port lookup also goes through Bluetooth serial ports,
 * and a first visit that asks gets the system's Bluetooth prompt for nothing.
 */
export async function rememberedPort(options: PortMemoryOptions = {}): Promise<WebSerialPort | null> {
  if (!portWasGranted(options)) return null;
  const ports = await serial().getPorts();
  return ports[0] ?? null;
}

/** Asks the user for a port, filtered to Uniden's vendor id. Must run from a user gesture. */
export async function requestPort(options: { filters?: WebSerialPortFilter[] } & PortMemoryOptions = {}): Promise<WebSerialPort> {
  try {
    const port = await serial().requestPort({ filters: options.filters ?? [{ usbVendorId: UNIDEN_USB_VENDOR_ID }] });
    rememberPortGranted(options);
    return port;
  } catch (e) {
    throw openFailure(e);
  }
}

/** Turns a Web Serial failure into a PortError with a message fit to show a user. */
export function openFailure(error: unknown): PortError {
  if (error instanceof PortError) return error;
  const name = (error as { name?: string } | null)?.name ?? "";
  const message = (error as { message?: string } | null)?.message ?? "";
  let kind: PortErrorKind = "io";
  let text = message || "The scanner could not be opened.";
  if (name === "NotFoundError") {
    kind = "denied";
    text = "No scanner was selected.";
  } else if (name === "SecurityError") {
    kind = "denied";
    text = "This browser blocked the device chooser. Check its site settings for serial ports.";
  } else if (name === "NetworkError" || name === "InvalidStateError" || /in use|busy/i.test(message)) {
    kind = "in-use";
    text = "The port is in use. Close any other program using the scanner, including a local scanner service, and try again.";
  } else if (/disconnect|unplug|device has been lost/i.test(message)) {
    kind = "unplugged";
    text = "The scanner was unplugged.";
  }
  return new PortError(kind, text, { cause: error });
}

/** Calls `listener` when the given port is unplugged. Returns an unsubscribe function. */
export function onPortDisconnect(port: WebSerialPort, listener: () => void): () => void {
  const s = host().navigator?.serial;
  const handler = (event: Event) => {
    if ((event.target as unknown) === port) listener();
  };
  if (typeof s?.addEventListener === "function") s.addEventListener("disconnect", handler);
  return () => {
    const r = (s as unknown as { removeEventListener?: (t: string, l: (e: Event) => void) => void } | undefined)?.removeEventListener;
    if (typeof r === "function") r.call(s, "disconnect", handler);
  };
}

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** A local service answers `/health` with JSON carrying `connected`; a static host answers with a page or a 404. */
export async function answersHealth(url: string, fetcher: typeof fetch = fetch): Promise<boolean> {
  try {
    const response = await fetcher(url, { cache: "no-store" });
    if (response.status === 401 || response.status === 403) return true; // a service that wants a token is still a service
    if (!response.ok) return false;
    const body = (await response.json()) as { connected?: unknown };
    return typeof body.connected === "boolean";
  } catch {
    return false;
  }
}

/**
 * The origin of a local scanner service the page's own server names (`{"port": 8001}` at
 * `/live/local-service.json` by default), when the page is served from loopback and the service
 * answers `/health`. Never guesses a port: a page would otherwise take over whatever service
 * happens to be listening on the machine.
 */
export async function detectLocalService(options: { manifestPath?: string; fetcher?: typeof fetch; location?: { hostname: string; origin: string } } = {}): Promise<string | null> {
  const loc = options.location ?? (globalThis as unknown as { location?: { hostname: string; origin: string } }).location;
  if (!loc || !LOOPBACK.has(loc.hostname)) return null;
  const fetcher = options.fetcher ?? fetch;
  let service: string | null = null;
  try {
    const response = await fetcher(options.manifestPath ?? "/live/local-service.json", { cache: "no-store" });
    const port = response.ok ? Number(((await response.json()) as { port?: unknown }).port) : NaN;
    service = Number.isInteger(port) && port > 0 && port < 65536 ? `http://127.0.0.1:${port}` : null;
  } catch {
    service = null;
  }
  if (!service || loc.origin === service) return null;
  return (await answersHealth(`${service}/health`, fetcher)) ? service : null;
}

/**
 * uniden-api core: everything that runs unchanged in the browser, Node and a web worker.
 * No runtime dependencies, no Node built-ins.
 */
export type { RadioPort, RadioPortOpenOptions, RadioPortInfo } from "./port.js";
export { UNIDEN_USB_VENDOR_ID, DEFAULT_BAUD_RATE } from "./port.js";
export {
  UnidenApiError,
  ProtocolError,
  CommandTimeout,
  CommandRefused,
  ArgumentError,
  PortError,
  APIError,
} from "./errors.js";
export type { PortErrorKind } from "./errors.js";

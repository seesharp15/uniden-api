/**
 * uniden-api/node: the `serialport` adapter, the TCP adapter, port listing, and (later) the
 * HTTP server and the CLI. Node only; may depend on `serialport`.
 */
export { DEFAULT_BAUD_RATE, UNIDEN_USB_VENDOR_ID } from "../core/port.js";
export { NodeSerialPort, listPorts, processesHolding } from "./ports/serial.js";
export { TcpPort } from "./ports/tcp.js";
export { createHttpServer } from "./server.js";
export { main as cli } from "./cli.js";
export { serveEmulator } from "./emulate.js";
export { crawlMenus } from "./crawl.js";
//# sourceMappingURL=index.js.map
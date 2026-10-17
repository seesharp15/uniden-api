/**
 * uniden-api/node: the `serialport` adapter, the TCP adapter, port listing, and (later) the
 * HTTP server and the CLI. Node only; may depend on `serialport`.
 */
export { DEFAULT_BAUD_RATE, UNIDEN_USB_VENDOR_ID } from "../core/port.js";
export type { FoundPort, NodeSerialPortOptions, SerialPortLike, SerialPortModule } from "./ports/serial.js";
export { NodeSerialPort, listPorts, processesHolding } from "./ports/serial.js";
export type { TcpPortOptions } from "./ports/tcp.js";
export { TcpPort } from "./ports/tcp.js";
export type { ServeOptions } from "./server.js";
export { createHttpServer } from "./server.js";
export { main as cli } from "./cli.js";
export { serveEmulator, type EmulatorServer, type EmulatorServerOptions } from "./emulate.js";
export { crawlMenus, type CrawlLevel, type CrawlOptions, type CrawlReport } from "./crawl.js";
//# sourceMappingURL=index.d.ts.map
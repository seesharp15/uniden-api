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
export type { XmlNode } from "./xml.js";
export { parseXml, unescapeXml, xmlChild, xmlDocumentEnd, xmlFindAll } from "./xml.js";
export type { DecodeResult, DecoderOptions, EncodeOptions, Frame, FrameKind, ReplyClass } from "./framing.js";
export {
  FrameDecoder,
  FrameError,
  MAX_COMMAND_BYTES,
  decodeLatin1,
  describeBytes,
  encodeCommand,
  encodeLatin1,
  encodeLine,
  encodeTabCommand,
  isErrorFrame,
  replyClass,
  tabChecksum,
} from "./framing.js";
export type { CloseListener, CommandClassifier, ConnectionOptions, EffectClass, FrameListener, RequestOptions } from "./connection.js";
export { Connection, PAGED, isLastPage, joinPages } from "./connection.js";
export type { ScriptedPortOptions } from "./ports/memory.js";
export { MemoryPort, ScriptedPort } from "./ports/memory.js";
export type { FaultPlan, InjectedBytes } from "./ports/faults.js";
export { FaultyPort } from "./ports/faults.js";
export type { Session, SessionExchange, SessionMismatch } from "./ports/session.js";
export { RecordingPort, SessionPort } from "./ports/session.js";
export type { Display, DisplayLine, ParseDisplayOptions } from "./display.js";
export { GST_TAIL_NAMES, STS_TAIL_NAMES, parseDisplay } from "./display.js";
export type { SentinelRule, Snapshot } from "./snapshot.js";
export { applySentinels, readSnapshot } from "./snapshot.js";
export type { FoldOptions, ScanRule, ScanRules, ScanState } from "./scan-state.js";
export { ScanContext, isParked, movedFrom, readScanState } from "./scan-state.js";
export type { ChargeStatus, ClockStatus, Confirmation, Identity, LevelKind, Location, QuickKeyScope, ScannerData, ScannerOptions, Target } from "./scanner.js";
export { Scanner, classifierFrom, integer } from "./scanner.js";
export type { HoldKind, HoldResult, MonitorItem, MonitorOutcome, Recording, ResumeResult } from "./routines.js";
export { applyHold, audioFeedState, peekRecording, pullRecording, setAudioFeed, skipRecording, startedAt, leaveMenu, monitorItem, monitorLists, reconcileMonitor, resumeScan, setListMonitor, switchOnOffRow, waitForSnapshot } from "./routines.js";
export type { AnalysisSession, AnalysisView, LogEntry, SessionStore, SessionSummary } from "./analysis.js";
export { ANALYSIS_COMMANDS, ANALYSIS_ELEMENTS, AnalysisSessions, AnalysisState, MemorySessionStore, describeSession } from "./analysis.js";
export type { Api, ApiOptions, Method, Route, RouteContext, RouteEffect, ToggleJob, WireReply } from "./http/api.js";
export { createApi, frameText, frameToJson, toApiError } from "./http/api.js";
export type { OpenApiOptions } from "./http/openapi.js";
export { openApiDocument } from "./http/openapi.js";
export type { CardEntry, CardFile } from "./card.js";
export { cardChecksum, enterProgramMode, leaveProgramMode, listCardFolder, readCardFile, writeCardFile } from "./card.js";

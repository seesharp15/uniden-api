/**
 * uniden-api/emulator: a software radio that answers the remote protocol as a real one does.
 * Browser-safe, loadable on demand.
 *
 * Pre-release placeholder: the SDS100 model, scenario loader and timing arrive in Phase 4.
 */
export const EMULATOR_MODELS = ["SDS100"] as const;
export type EmulatorModel = (typeof EMULATOR_MODELS)[number];

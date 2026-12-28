/**
 * Deliberately offline adapter: no SDK, ads, analytics, identifiers or requests.
 * Platform adapters can later implement this contract after platform approval.
 */
export class StandaloneAdapter {
  async initialize() { return true; }
  loadingFinished() {}
  gameplayStart() {}
  gameplayStop() {}
}

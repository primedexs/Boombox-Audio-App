/**
 * Roblox catalog adapter boundary.
 *
 * Implement this only against official Roblox Creator Store/Open Cloud endpoints
 * available to your application/account. Do not scrape Studio UI or assume an
 * asset is usable in every experience.
 */
export type RobloxAudioRecord = {
  assetId: string;
  name: string;
  creatorName?: string;
  sourceUrl?: string;
};

export interface RobloxAudioProvider {
  searchAudio(query: string, cursor?: string): Promise<{ items: RobloxAudioRecord[]; nextCursor?: string }>;
}

export class OfficialRobloxAudioProvider implements RobloxAudioProvider {
  async searchAudio(_query: string, _cursor?: string) {
    throw new Error("Not configured: connect a documented official Roblox catalog endpoint and credentials.");
  }
}

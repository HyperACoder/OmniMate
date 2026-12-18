export {};
declare global {
  interface Window {
    // Only public, non-secret values. See server/_core/publicConfig.ts.
    __MANUS_CONFIG__?: {
      projectId: string; oauthPortalUrl: string;
    };
  }
}

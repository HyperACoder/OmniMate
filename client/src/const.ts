// OmniMate has no account and no sign-in: every record is kept in this
// browser's IndexedDB. This module is kept only so imports of the old session
// constants resolve; it starts nothing and sends nothing anywhere.

export const COOKIE_NAME = "webdev_app_session";

// The local app never signs in, so there is no login to start.
export const startLogin = (): void => {
  console.info("OmniMate is local-first: there is no sign-in step.");
};

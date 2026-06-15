export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

export type SignupDraft = {
  displayName?: string;
  phone?: string;
  birthday?: string;
  primaryGoal?: string;
  wantsBank?: boolean;
  wantsFitness?: boolean;
  incomeRange?: string;
};

const SIGNUP_DRAFT_KEY = "wc360_signup_draft";

export const saveSignupDraft = (draft: SignupDraft) => {
  try {
    sessionStorage.setItem(SIGNUP_DRAFT_KEY, JSON.stringify(draft));
  } catch {}
};

export const loadSignupDraft = (): SignupDraft | null => {
  try {
    const raw = sessionStorage.getItem(SIGNUP_DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SignupDraft;
  } catch {
    return null;
  }
};

export const clearSignupDraft = () => {
  try {
    sessionStorage.removeItem(SIGNUP_DRAFT_KEY);
  } catch {}
};

// Generate login URL at runtime so redirect URI reflects the current origin.
export const getLoginUrl = (returnPath?: string) => {
  const oauthPortalUrl = import.meta.env.VITE_OAUTH_PORTAL_URL;
  const appId = import.meta.env.VITE_APP_ID;
  const redirectUri = `${window.location.origin}/api/oauth/callback`;
  // Encode both redirectUri and optional returnPath into state
  const statePayload = JSON.stringify({ redirectUri, returnPath: returnPath ?? "/" });
  const state = btoa(statePayload);

  const url = new URL(`${oauthPortalUrl}/app-auth`);
  url.searchParams.set("appId", appId);
  url.searchParams.set("redirectUri", redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("type", "signIn");

  return url.toString();
};

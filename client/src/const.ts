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

// Returns the native sign-in page path.
// returnPath is preserved as a query param so the sign-in page can redirect after login.
export const getLoginUrl = (returnPath?: string) => {
  const path = returnPath ? `/signin?returnTo=${encodeURIComponent(returnPath)}` : "/signin";
  return path;
};

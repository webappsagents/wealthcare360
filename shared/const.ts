export const COOKIE_NAME = "app_session_id";
/** Session lifetime: 30 days (down from 1 year for security) */
export const SESSION_MS = 1000 * 60 * 60 * 24 * 30;
/** Legacy alias — do not use in new code */
export const ONE_YEAR_MS = SESSION_MS;
export const AXIOS_TIMEOUT_MS = 30_000;
export const UNAUTHED_ERR_MSG = 'Please login (10001)';
export const NOT_ADMIN_ERR_MSG = 'You do not have required permission (10002)';
/** Maximum upload size accepted by the API layer (10 MB) */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
/** Capacitor native WebView origins */
export const CAPACITOR_ORIGINS = [
  'capacitor://localhost',
  'ionic://localhost',
  'http://localhost',
  'https://localhost',
] as const;

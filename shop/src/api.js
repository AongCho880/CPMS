/**
 * Central API configuration.
 *
 * API_URL comes from REACT_APP_API_URL (set it in .env for deployment);
 * it defaults to the local Express server.
 */
export const API_URL = (process.env.REACT_APP_API_URL || "http://localhost:5000").replace(/\/$/, "");

/**
 * Adds the logged-in user's token (stored in localStorage after login) to every
 * request sent to our API, so protected endpoints can identify the user.
 * Components keep using plain fetch(); requests to other hosts are untouched.
 */
export function installAuthHeader() {
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input, init = {}) => {
    const url = typeof input === "string" ? input : input.url;
    const token = localStorage.getItem("token");
    if (token && url.startsWith(API_URL)) {
      const headers = new Headers(init.headers || {});
      if (!headers.has("token")) headers.set("token", token);
      init = { ...init, headers };
    }
    return originalFetch(input, init);
  };
}

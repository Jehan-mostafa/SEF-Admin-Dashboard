// Own key so tokens from other apps on the same localhost origin are never reused.
const TOKEN_KEY = "sef_admin_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);

export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

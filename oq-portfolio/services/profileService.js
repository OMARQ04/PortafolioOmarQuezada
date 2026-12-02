import { requestJSON } from './api.js';
const LOCAL_PROFILE = new URL('../data/profile.json', import.meta.url);
export async function getProfile() { return requestJSON(LOCAL_PROFILE); }
// Replace the local JSON URL with a backend endpoint when available.

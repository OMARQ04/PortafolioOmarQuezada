import { requestJSON } from './api.js';
const LOCAL_PROJECTS = new URL('../data/projects.json', import.meta.url);
export async function getProjects() { const data = await requestJSON(LOCAL_PROJECTS); return data.projects || []; }
export async function getProjectById(id) { const projects = await getProjects(); return projects.find(project => project.id === id) || null; }
export async function getFeaturedProjects() { const projects = await getProjects(); return projects.filter(project => project.featured); }
// Future API integration example: return requestJSON(`${API_BASE}/projects`);

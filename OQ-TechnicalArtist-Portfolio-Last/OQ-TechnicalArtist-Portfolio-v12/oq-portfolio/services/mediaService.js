// Placeholder service for future dynamic media metadata (images, videos, reels).
export async function getMediaForProject(project) { return project.sections?.flatMap(section => section.media || []) || []; }


const getStorageKey = (userId) =>
    `projectMilestones_${userId || "guest"}`;

export const getProjectMilestones = (userId, projectId) => {
    try {
        const data = JSON.parse(
            localStorage.getItem(getStorageKey(userId)) || "{}"
        );

        return data[projectId] || [];
    } catch {
        return [];
    }
};

export const saveProjectMilestones = (userId, projectId, milestones) => {
    try {
        const key = getStorageKey(userId);

        const data = JSON.parse(localStorage.getItem(key) || "{}");

        data[projectId] = milestones;

        localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
        console.error("Unable to save milestones:", error);
    }
};

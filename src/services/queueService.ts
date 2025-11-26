import Bull from "bull";
import { config } from "../config";
import { RenderJob } from "../types";

export const renderQueue = new Bull<RenderJob>("video-render", {
    redis: {
        host: config.redis.host,
        port: config.redis.port,
    },
});

// Clean up completed jobs after 24 hours
renderQueue.clean(24 * 3600 * 1000, "completed");

console.log("📋 Render queue initialized");

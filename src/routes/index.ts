import express, { Request, Response } from "express";
import { renderQueue } from "../services/queueService";
import { jobStatuses } from "../workers/renderWorker";
import { RenderJob } from "../types";

const router = express.Router();

// Health check
router.get("/health", (req: Request, res: Response) => {
    res.json({
        status: "ok",
        service: "render-service",
        timestamp: new Date(),
    });
});

// Submit a render job
router.post("/render", async (req: Request, res: Response) => {
    try {
        const { videoUrl, captions, style } = req.body as RenderJob;

        // Validate input
        if (!videoUrl || !captions || !style) {
            return res.status(400).json({
                error: "Missing required fields: videoUrl, captions, style",
            });
        }

        if (!Array.isArray(captions) || captions.length === 0) {
            return res.status(400).json({
                error: "Captions must be a non-empty array",
            });
        }

        // Add job to queue
        const job = await renderQueue.add({
            videoUrl,
            captions,
            style,
        });

        const jobId = job.id?.toString() || "unknown";

        // Initialize job status
        jobStatuses.set(jobId, {
            id: jobId,
            status: "pending",
            progress: 0,
            message: "Job queued",
            createdAt: new Date(),
        });

        console.log(`📥 New render job submitted: ${jobId}`);

        res.json({
            success: true,
            jobId,
            message: "Render job submitted successfully",
            statusUrl: `/status/${jobId}`,
        });
    } catch (error) {
        console.error("❌ Error submitting job:", error);
        res.status(500).json({
            error: "Failed to submit render job",
            details: error instanceof Error ? error.message : "Unknown error",
        });
    }
});

// Get job status
router.get("/status/:jobId", async (req: Request, res: Response) => {
    try {
        const { jobId } = req.params;

        // Check in-memory status first
        const status = jobStatuses.get(jobId);

        if (status) {
            return res.json(status);
        }

        // If not in memory, check Bull queue
        const job = await renderQueue.getJob(jobId);

        if (!job) {
            return res.status(404).json({
                error: "Job not found",
                jobId,
            });
        }

        const state = await job.getState();

        res.json({
            id: jobId,
            status: state,
            progress: job.progress(),
            createdAt: new Date(job.timestamp),
        });
    } catch (error) {
        console.error("❌ Error fetching job status:", error);
        res.status(500).json({
            error: "Failed to fetch job status",
            details: error instanceof Error ? error.message : "Unknown error",
        });
    }
});

// Get all job statuses (for monitoring)
router.get("/jobs", async (req: Request, res: Response) => {
    try {
        const jobs = Array.from(jobStatuses.values());
        res.json({
            total: jobs.length,
            jobs: jobs.sort(
                (a, b) =>
                    new Date(b.createdAt ?? 0).getTime() -
                    new Date(a.createdAt ?? 0).getTime()
            ),
        });
    } catch (error) {
        console.error("❌ Error fetching jobs:", error);
        res.status(500).json({
            error: "Failed to fetch jobs",
            details: error instanceof Error ? error.message : "Unknown error",
        });
    }
});

// Queue statistics
router.get("/stats", async (req: Request, res: Response) => {
    try {
        const [waiting, active, completed, failed] = await Promise.all([
            renderQueue.getWaitingCount(),
            renderQueue.getActiveCount(),
            renderQueue.getCompletedCount(),
            renderQueue.getFailedCount(),
        ]);

        res.json({
            waiting,
            active,
            completed,
            failed,
            total: waiting + active + completed + failed,
        });
    } catch (error) {
        console.error("❌ Error fetching stats:", error);
        res.status(500).json({
            error: "Failed to fetch queue statistics",
            details: error instanceof Error ? error.message : "Unknown error",
        });
    }
});

export default router;

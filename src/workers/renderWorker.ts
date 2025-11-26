import { renderQueue } from "../services/queueService";
import { renderVideo } from "../services/renderService";
import { uploadToS3 } from "../services/s3Service";
import { config } from "../config";
import * as fs from "fs";
import * as path from "path";
import { JobStatus } from "../types";

// Store job statuses in memory (in production, use Redis or database)
export const jobStatuses = new Map<string, Partial<JobStatus>>();

renderQueue.process(async (job) => {
    const jobId = job.id?.toString() || "unknown";

    console.log(`\n🚀 Processing job ${jobId}`);

    // Update status to processing
    jobStatuses.set(jobId, {
        id: jobId,
        status: "processing",
        progress: 0,
        message: "Starting render...",
        createdAt: new Date(),
    });

    try {
        // Render the video
        const outputPath = await renderVideo(job.data, async (progress) => {
            const progressPercent = Math.round(progress * 100);

            // Update progress
            jobStatuses.set(jobId, {
                ...jobStatuses.get(jobId),
                progress: progressPercent,
                message: `Rendering: ${progressPercent}%`,
            });

            // Update job progress in Bull
            job.progress(progressPercent);

            // Send progress update via webhook (throttled every 5%)
            if (config.webhookUrl && progressPercent % 5 === 0) {
                try {
                    await fetch(config.webhookUrl, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            jobId,
                            status: "processing",
                            progress: progressPercent,
                            message: `Rendering: ${progressPercent}%`,
                        }),
                    });
                } catch (webhookError) {
                    // Silently fail for progress updates
                }
            }
        });

        // Upload to S3
        console.log("☁️  Uploading to S3...");
        jobStatuses.set(jobId, {
            ...jobStatuses.get(jobId),
            message: "Uploading to S3...",
        });

        const fileName = path.basename(outputPath);
        const s3Key = `rendered-videos/${fileName}`;
        const s3Url = await uploadToS3(outputPath, s3Key);

        // Clean up local file
        fs.unlinkSync(outputPath);
        console.log("🗑️  Cleaned up local file");

        // Update status to completed
        jobStatuses.set(jobId, {
            id: jobId,
            status: "completed",
            progress: 100,
            message: "Render complete!",
            videoUrl: s3Url,
            createdAt: jobStatuses.get(jobId)?.createdAt,
            completedAt: new Date(),
        });

        console.log(`✅ Job ${jobId} completed successfully!`);
        console.log(`📺 Video URL: ${s3Url}\n`);

        // Send webhook if configured
        if (config.webhookUrl) {
            try {
                await fetch(config.webhookUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        jobId,
                        status: "completed",
                        videoUrl: s3Url,
                    }),
                });
                console.log("📡 Webhook sent successfully");
            } catch (webhookError) {
                console.error("⚠️  Webhook error:", webhookError);
            }
        }

        return { success: true, videoUrl: s3Url };
    } catch (error) {
        console.error(`❌ Job ${jobId} failed:`, error);

        // Update status to failed
        jobStatuses.set(jobId, {
            id: jobId,
            status: "failed",
            progress: 0,
            message: "Render failed",
            error: error instanceof Error ? error.message : "Unknown error",
            createdAt: jobStatuses.get(jobId)?.createdAt,
            completedAt: new Date(),
        });

        // Send failure webhook
        if (config.webhookUrl) {
            try {
                await fetch(config.webhookUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        jobId,
                        status: "failed",
                        error:
                            error instanceof Error
                                ? error.message
                                : "Unknown error",
                    }),
                });
            } catch (webhookError) {
                console.error("⚠️  Webhook error:", webhookError);
            }
        }

        throw error;
    }
});

console.log("👷 Worker initialized and listening for jobs...");

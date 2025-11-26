import express from "express";
import cors from "cors";
import { config } from "./config";
import routes from "./routes";
import "./workers/renderWorker"; // Initialize worker

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Request logging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// Routes
app.use("/api", routes);

// Root endpoint
app.get("/", (req, res) => {
    res.json({
        service: "Qaption Render Service",
        version: "1.0.0",
        status: "running",
        endpoints: {
            health: "/api/health",
            render: "POST /api/render",
            status: "GET /api/status/:jobId",
            jobs: "GET /api/jobs",
            stats: "GET /api/stats",
        },
    });
});

// Error handler
app.use(
    (
        err: Error,
        req: express.Request,
        res: express.Response,
        _next: express.NextFunction
    ) => {
        console.error("💥 Unhandled error:", err);
        res.status(500).json({
            error: "Internal server error",
            message: err.message,
        });
    }
);

// Start server
app.listen(config.port, () => {
    console.log("\n🎬 ================================");
    console.log("🎥 Qaption Render Service");
    console.log("🎬 ================================");
    console.log(`🚀 Server running on port ${config.port}`);
    console.log(`📍 http://localhost:${config.port}`);
    console.log(`🔗 Redis: ${config.redis.host}:${config.redis.port}`);
    console.log(`☁️  S3 Bucket: ${config.s3.bucket}`);
    console.log("🎬 ================================\n");
});

// Graceful shutdown
process.on("SIGTERM", () => {
    console.log("👋 SIGTERM received, shutting down gracefully...");
    process.exit(0);
});

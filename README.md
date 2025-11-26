# Render Service

Video rendering microservice for Qaption platform.

## Features

-   🎬 Video rendering with Remotion
-   📋 Job queue management with Bull + Redis
-   ☁️ Automatic S3 upload
-   📊 Real-time progress tracking
-   🔔 Webhook notifications
-   🐳 Docker support

## Prerequisites

-   Node.js 20+
-   Redis (or use Docker Compose)
-   AWS S3 credentials

## Setup

1. **Install dependencies:**

```bash
npm install
```

2. **Configure environment:**
   Copy `.env` and update with your credentials.

3. **Start Redis:**

```bash
# Option 1: Using Docker
docker run -d -p 6379:6379 redis:7-alpine

# Option 2: Using Docker Compose (recommended)
docker-compose up redis -d
```

## Development

```bash
npm run dev
```

Server will start on `http://localhost:3001`

## Production

```bash
# Build
npm run build

# Start
npm start
```

## Docker

```bash
# Build and run everything (service + Redis)
docker-compose up --build

# Run in background
docker-compose up -d

# Stop
docker-compose down
```

## API Endpoints

### Health Check

```
GET /api/health
```

### Submit Render Job

```
POST /api/render
Content-Type: application/json

{
  "videoUrl": "https://...",
  "captions": [...],
  "style": "bottom-centered"
}
```

Response:

```json
{
    "success": true,
    "jobId": "123",
    "message": "Render job submitted successfully",
    "statusUrl": "/status/123"
}
```

### Check Job Status

```
GET /api/status/:jobId
```

Response:

```json
{
    "id": "123",
    "status": "completed",
    "progress": 100,
    "videoUrl": "https://s3...",
    "createdAt": "...",
    "completedAt": "..."
}
```

### List All Jobs

```
GET /api/jobs
```

### Queue Statistics

```
GET /api/stats
```

## Job Statuses

-   `pending` - Job is queued
-   `processing` - Job is being rendered
-   `completed` - Job finished successfully
-   `failed` - Job failed with error

## Integration with Next.js App

Update your Next.js app to use the render service:

```typescript
// Submit render job
const response = await fetch("http://localhost:3001/api/render", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ videoUrl, captions, style }),
});

const { jobId } = await response.json();

// Poll for status
const checkStatus = async () => {
    const res = await fetch(`http://localhost:3001/api/status/${jobId}`);
    const status = await res.json();

    if (status.status === "completed") {
        console.log("Video ready:", status.videoUrl);
    }
};
```

## Environment Variables

-   `PORT` - Service port (default: 3001)
-   `REDIS_HOST` - Redis host
-   `REDIS_PORT` - Redis port
-   `S3_BUCKET` - AWS S3 bucket name
-   `S3_REGION` - AWS region
-   `S3_ACCESS_KEY` - AWS access key
-   `S3_SECRET_KEY` - AWS secret key
-   `WEBHOOK_URL` - Optional webhook URL for job completion

## Architecture

```
Client → Next.js App → Render Service → Redis Queue → Worker
                                            ↓
                                         Remotion
                                            ↓
                                           S3
```

## Troubleshooting

**Redis connection error:**

-   Ensure Redis is running: `docker ps` or check your Redis service
-   Verify `REDIS_HOST` and `REDIS_PORT` in `.env`

**Render fails:**

-   Check if Remotion files are accessible
-   Verify video URL is publicly accessible
-   Check S3 credentials and permissions

**Out of memory:**

-   Increase Node.js memory: `NODE_OPTIONS=--max-old-space-size=4096`
-   Scale horizontally with multiple service instances

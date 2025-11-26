import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import * as path from "path";
import * as fs from "fs";
import { RenderJob } from "../types";
import { v4 as uuidv4 } from "uuid";

export async function renderVideo(
    jobData: RenderJob,
    onProgress: (progress: number) => void
): Promise<string> {
    const { videoUrl, captions, style } = jobData;
    const outputFileName = `render-${uuidv4()}.mp4`;
    const outputDir = path.join(process.cwd(), "temp");
    const outputPath = path.join(outputDir, outputFileName);

    // Ensure temp directory exists
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    try {
        console.log("🎬 Starting video render...");
        console.log(`📹 Video URL: ${videoUrl}`);
        console.log(`✍️  Captions: ${captions.length} items`);
        console.log(`🎨 Style: ${style}`);

        // Bundle the Remotion project
        console.log("📦 Bundling Remotion project...");
        const remotionRoot = path.join(
            process.cwd(),
            "..",
            "remotion",
            "Root.tsx"
        );

        const bundled = await bundle({
            entryPoint: remotionRoot,
            webpackOverride: (config) => config,
        });

        console.log("✅ Bundling complete");

        // Get composition
        const composition = await selectComposition({
            serveUrl: bundled,
            id: "VideoWithCaptions",
            inputProps: {
                videoUrl,
                captions,
                style,
            },
        });

        console.log(
            `📐 Composition: ${composition.width}x${composition.height} @ ${composition.fps}fps`
        );

        // Render the video
        console.log("🎥 Rendering video...");
        await renderMedia({
            composition,
            serveUrl: bundled,
            codec: "h264",
            outputLocation: outputPath,
            inputProps: {
                videoUrl,
                captions,
                style,
            },
            onProgress: ({ progress }) => {
                const percentage = Math.round(progress * 100);
                console.log(`⏳ Render progress: ${percentage}%`);
                onProgress(progress);
            },
        });

        console.log("✅ Video render complete!");
        console.log(`📁 Output: ${outputPath}`);

        return outputPath;
    } catch (error) {
        console.error("❌ Render error:", error);
        throw error;
    }
}

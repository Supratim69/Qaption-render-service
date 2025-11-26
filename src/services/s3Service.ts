import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { config } from "../config";
import * as fs from "fs";
import * as path from "path";

const s3Client = new S3Client({
    region: config.s3.region,
    credentials: {
        accessKeyId: config.s3.accessKey,
        secretAccessKey: config.s3.secretKey,
    },
});

export async function uploadToS3(
    filePath: string,
    key: string
): Promise<string> {
    try {
        const fileContent = fs.readFileSync(filePath);
        const fileName = path.basename(filePath);

        const command = new PutObjectCommand({
            Bucket: config.s3.bucket,
            Key: key,
            Body: fileContent,
            ContentType: "video/mp4",
        });

        await s3Client.send(command);

        // Return the S3 URL
        const s3Url = `https://${config.s3.bucket}.s3.${config.s3.region}.amazonaws.com/${key}`;
        console.log(`✅ Uploaded ${fileName} to S3: ${s3Url}`);

        return s3Url;
    } catch (error) {
        console.error("❌ S3 upload error:", error);
        throw error;
    }
}

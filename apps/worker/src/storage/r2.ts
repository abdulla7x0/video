import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { validateServerEnv } from "@ai-video-studio/validation";

function getWorkerR2Client(): { client: S3Client; bucket: string } {
  const env = validateServerEnv(process.env);
  if (!env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY || !env.R2_BUCKET_NAME || !env.R2_ENDPOINT) {
    throw new Error("Worker R2 environment variables are not configured.");
  }
  const client = new S3Client({
    region: "auto",
    endpoint: env.R2_ENDPOINT,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    },
  });
  return { client, bucket: env.R2_BUCKET_NAME };
}

export async function downloadObjectToFile(storageKey: string, destPath: string): Promise<void> {
  const { client, bucket } = getWorkerR2Client();
  await fsp.mkdir(path.dirname(destPath), { recursive: true });
  const result = await client.send(new GetObjectCommand({ Bucket: bucket, Key: storageKey }));
  if (!result.Body) {
    throw new Error(`Empty response body downloading R2 key: ${storageKey}`);
  }
  await pipeline(result.Body as Readable, fs.createWriteStream(destPath));
}

export async function uploadFileToR2(input: {
  localPath: string;
  storageKey: string;
  contentType: string;
}): Promise<void> {
  const { client, bucket } = getWorkerR2Client();
  const body = fs.createReadStream(input.localPath);
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: input.storageKey,
      Body: body,
      ContentType: input.contentType,
    }),
  );
}

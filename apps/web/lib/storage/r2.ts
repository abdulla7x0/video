import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getServerEnv } from "@/lib/env";

let cachedClient: S3Client | null = null;

export function isR2Configured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.R2_ACCOUNT_ID &&
      env.R2_ACCESS_KEY_ID &&
      env.R2_SECRET_ACCESS_KEY &&
      env.R2_BUCKET_NAME &&
      env.R2_ENDPOINT,
  );
}

function getR2Client(): { client: S3Client; bucket: string } {
  if (typeof window !== "undefined") {
    throw new Error("R2 storage helpers must only run on the server.");
  }
  const env = getServerEnv();
  if (!env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY || !env.R2_BUCKET_NAME || !env.R2_ENDPOINT) {
    throw new Error(
      "Cloudflare R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_ENDPOINT.",
    );
  }
  if (!cachedClient) {
    cachedClient = new S3Client({
      region: "auto",
      endpoint: env.R2_ENDPOINT,
      credentials: {
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      },
    });
  }
  return { client: cachedClient, bucket: env.R2_BUCKET_NAME };
}

export async function createPresignedUploadUrl(input: {
  storageKey: string;
  contentType: string;
  contentLength: number;
  expiresInSeconds?: number;
}): Promise<string> {
  const { client, bucket } = getR2Client();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: input.storageKey,
    ContentType: input.contentType,
    ContentLength: input.contentLength,
  });
  return getSignedUrl(client, command, { expiresIn: input.expiresInSeconds ?? 600 });
}

export async function createPresignedDownloadUrl(input: {
  storageKey: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const { client, bucket } = getR2Client();
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: input.storageKey,
  });
  return getSignedUrl(client, command, { expiresIn: input.expiresInSeconds ?? 900 });
}

export async function headStoredObject(storageKey: string): Promise<{
  contentLength: number;
  contentType: string | undefined;
}> {
  const { client, bucket } = getR2Client();
  const result = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: storageKey }));
  return {
    contentLength: result.ContentLength ?? 0,
    contentType: result.ContentType,
  };
}

export async function readStoredObjectPrefix(
  storageKey: string,
  byteLength = 64,
): Promise<Uint8Array> {
  const { client, bucket } = getR2Client();
  const endByte = Math.max(0, byteLength - 1);
  const result = await client.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: storageKey,
      Range: `bytes=0-${endByte}`,
    }),
  );
  if (!result.Body) {
    return new Uint8Array();
  }
  return result.Body.transformToByteArray();
}

export async function readStoredObjectBytes(storageKey: string): Promise<Uint8Array> {
  const { client, bucket } = getR2Client();
  const result = await client.send(new GetObjectCommand({ Bucket: bucket, Key: storageKey }));
  if (!result.Body) {
    return new Uint8Array();
  }
  return result.Body.transformToByteArray();
}

export async function uploadBufferToR2(input: {
  storageKey: string;
  body: Uint8Array;
  contentType: string;
}): Promise<void> {
  const { client, bucket } = getR2Client();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: input.storageKey,
      Body: input.body,
      ContentType: input.contentType,
      ContentLength: input.body.byteLength,
    }),
  );
}

export async function deleteStoredObject(storageKey: string): Promise<void> {
  const { client, bucket } = getR2Client();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: storageKey }));
}

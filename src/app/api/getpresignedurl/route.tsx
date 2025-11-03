import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { NextRequest, NextResponse } from "next/server";

const s3 = new S3Client({
  
  endpoint: "http://localhost:9444",
  region: process.env.AWS_REGION!,
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY!,
    secretAccessKey: process.env.S3_SECRET_KEY!,
  }
});


export async function POST(request: NextRequest) {
  try {
    const { filename, mimetype } = await request.json();

    if (!filename || !mimetype) {
      return NextResponse.json(
        { error: "Filename and mimetype are required" },
        { status: 400 }
      );
    }

    const key = `uploads/raw/${Date.now()}_${filename}`;
    const command = new PutObjectCommand({
      Bucket: process.env.AWS_BUCKET,
      Key: key,
      ContentType: mimetype,
    });

    const signedUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });
    
    return NextResponse.json({ signedUrl, key });
  } catch (error) {
    console.error("Error generating presigned URL:", error);
    return NextResponse.json(
      { error: "Failed to generate presigned URL" },
      { status: 500 }
    );
  }
}
import { exec } from "child_process";
import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import * as fs from "fs";
import * as path from "path";
import { NextRequest, NextResponse } from "next/server";
import { promisify } from "util";

const execAsync = promisify(exec);

const s3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT!,
  region: process.env.AWS_REGION!,
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY!,
    secretAccessKey: process.env.S3_SECRET_KEY!,
  },
});
const TMP_DIR = "/tmp/videos";

function getAllFiles(dir: string): string[] {
  let results: string[] = [];
  const list = fs.readdirSync(dir, { withFileTypes: true });
  for (const file of list) {
    const filePath = path.join(dir, file.name);
    if (file.isDirectory()) {
      results = results.concat(getAllFiles(filePath));
    } else {
      results.push(filePath);
    }
  }
  return results;
}
export async function POST(request: NextRequest) {
  try {
    const { videoKey, videoId } = await request.json();

    if (!videoKey || !videoId) {
      return NextResponse.json(
        { error: "videoKey and videoId are required" },
        { status: 400 }
      );
    }

    const localPath = path.join(TMP_DIR, path.basename(videoKey));

    // Ensure TMP_DIR exists
    fs.mkdirSync(TMP_DIR, { recursive: true });

    // 1. Download from S3
    const file = await s3.send(
      new GetObjectCommand({ Bucket: process.env.AWS_BUCKET, Key: videoKey })
    );

    if (!file.Body) {
      return NextResponse.json(
        { error: "File body is empty or undefined" },
        { status: 400 }
      );
    }
    await fs.promises.writeFile(
      localPath,
      await file.Body.transformToByteArray()
    );

    // 2. Run FFmpeg
    const outputDir = path.join(TMP_DIR, `hls_${videoId}`);
    fs.mkdirSync(outputDir, { recursive: true });

    try {
      //   const cmd = `
      //   ffmpeg -i ${localPath} \
      //   -filter:v:0 scale=-2:1080 -c:v:0 libx264 -b:v:0 5000k -preset fast -c:a aac -b:a 192k \
      //   -filter:v:1 scale=-2:720  -c:v:1 libx264 -b:v:1 2800k -preset fast -c:a aac -b:a 128k \
      //   -filter:v:2 scale=-2:480  -c:v:2 libx264 -b:v:2 1200k -preset fast -c:a aac -b:a 96k \
      //   -f hls -hls_time 6 -hls_playlist_type vod \
      //   -master_pl_name master.m3u8 \
      //   -hls_segment_filename "${outputDir}/%v/segment_%03d.ts" \
      //   -var_stream_map "v:0,a:0 v:1,a:1 v:2,a:2" \
      //   ${outputDir}/%v.m3u8
      // `;
      console.log(`ffmpeg -i ${localPath}`);
      const cmd = `
  ffmpeg -i ${localPath} -filter_complex "
    [0:v]split=3[v1080][v720][v480];
    [v1080]scale=-2:1080[v1080out];
    [v720]scale=-2:720[v720out];
    [v480]scale=-2:480[v480out]
  " -map "[v1080out]" -map 0:a -c:v:0 libx264 -b:v:0 5000k -c:a:0 aac -b:a:0 192k \
    -map "[v720out]" -map 0:a -c:v:1 libx264 -b:v:1 2800k -c:a:1 aac -b:a:1 128k \
    -map "[v480out]" -map 0:a -c:v:2 libx264 -b:v:2 1200k -c:a:2 aac -b:a:2 96k \
    -f hls -hls_time 6 -hls_playlist_type vod \
    -master_pl_name master.m3u8 \
    -hls_segment_filename "${outputDir}/%v/segment_%03d.ts" \
    -var_stream_map "v:0,a:0,name:0 v:1,a:1,name:1 v:2,a:2,name:2" \
    ${outputDir}/%v/stream.m3u8
`;

      await execAsync(cmd);
    } catch (error: any) {
      console.error("Error running FFmpeg:", error);
      return NextResponse.json(
        { error: "Failed to convert video", details: error.message },
        { status: 500 }
      );
    }

    const files = getAllFiles(outputDir);
    for (const filePath of files) {
      const body = fs.readFileSync(filePath);
      await s3.send(
        new PutObjectCommand({
          Bucket: process.env.AWS_BUCKET,
          Key: `uploads/hls/${videoId}/${path.relative(outputDir, filePath)}`,
          Body: body,
          ContentType: filePath.endsWith(".m3u8")
            ? "application/vnd.apple.mpegurl"
            : "video/MP2T",
        })
      );
    }

    fs.rmSync(localPath, { force: true });
    fs.rmSync(outputDir, { recursive: true, force: true });

    console.log(`Video ${videoId} transcoded successfully.`);
    return NextResponse.json({
      message: `Video ${videoId} transcoded successfully.`,
    });
  } catch (error: any) {
    console.error("Error converting video server:", error);
    return NextResponse.json(
      { error: "Failed to convert video", details: error.message },
      { status: 500 }
    );
  }
}

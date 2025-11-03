"use client";

import VideoJSPlayer from "@/app/components/VideoPlayer";

export default function WatchPage() {
  const mockHlsUrl =
    "http://localhost:9444/justsafe/uploads/hls/1761831438158/master.m3u8";
  // const mockHlsUrl = 'http://localhost:9444/justsafe/uploads/hls/1761832059106/master.m3u8';

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">My Video</h1>
      <VideoJSPlayer src={mockHlsUrl} autoplay={false} />
    </div>
  );
}

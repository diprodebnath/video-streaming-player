"use client";
import React, { useState } from "react";

const FileUpload: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string>("");

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
      setUploadStatus("");
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setUploadStatus("Please select a file first.");
      return;
    }

    setUploadStatus("Generating presigned URL...");
    try {
      const response = await fetch("/api/getpresignedurl", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          filename: selectedFile.name,
          mimetype: selectedFile.type,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to get presigned URL: ${response.statusText}`);
      }

      const { signedUrl, key } = await response.json();
      setUploadStatus("Uploading file to S3...");

      const uploadResponse = await fetch(signedUrl, {
        method: "PUT",
        headers: {
          "Content-Type": selectedFile.type,
        },
        body: selectedFile,
      });

      if (!uploadResponse.ok) {
        throw new Error(
          `Failed to upload file to S3: ${uploadResponse.statusText}`
        );
      }

      setUploadStatus(
        `Upload successful! File key: ${key}. Initiating video conversion...`
      );

      const videoId = Date.now().toString();
      const convertResponse = await fetch("/api/convertvideo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          videoKey: key,
          videoId: videoId,
        }),
      });

      if (!convertResponse.ok) {
        throw new Error(
          `Failed to initiate video conversion: ${convertResponse.statusText}`
        );
      }

      setUploadStatus(
        `Upload successful and conversion initiated for video ID: ${videoId}`
      );
      setSelectedFile(null);
    } catch (error: any) {
      setUploadStatus(`Upload failed: ${error.message}`);
      console.error("Upload error:", error);
    }
  };

  return (
    <div>
      <input
        type="file"
        onChange={handleFileChange}
        style={{
          border: "2px solid #4CAF50",
          padding: "12px 20px",
          borderRadius: "8px",
        }}
      />
      <button
        onClick={handleUpload}
        disabled={!selectedFile}
        style={{
          backgroundColor: "#4CAF50",
          color: "white",
          padding: "16px 20px",
          borderRadius: "8px",
          cursor: "pointer",
        }}
      >
        Upload to S3
      </button>
      {uploadStatus && <p>{uploadStatus}</p>}
    </div>
  );
};

export default FileUpload;

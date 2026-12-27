import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ error: "Local media storage is disabled on Cloudflare Workers. Use HTTPS, Google Drive, or Cloudinary image URLs." }, { status: 404 });
}

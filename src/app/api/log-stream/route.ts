import { createHash, timingSafeEqual } from "node:crypto";
import { createRenderLogStream } from "@/lib/renderLogStream";

export const maxDuration = 60;

function digest(value: string) {
    return createHash("sha256").update(value).digest();
}

export function GET(request: Request) {
    const headers = { "Cache-Control": "private, no-store, no-transform" };
    const { RENDER_API_KEY, RENDER_OWNER_ID, RENDER_SERVICE_ID, LOG_STREAM_ACCESS_KEY } = process.env;
    const accessKey = LOG_STREAM_ACCESS_KEY?.trim();
    if (!RENDER_API_KEY?.trim() || !RENDER_OWNER_ID?.trim() || !RENDER_SERVICE_ID?.trim() ||
        !accessKey || accessKey.length < 24) {
        return Response.json({ error: "Trang log chưa được cấu hình trên máy chủ." }, { status: 503, headers });
    }

    const authorization = request.headers.get("authorization") ?? "";
    if (!timingSafeEqual(digest(authorization), digest(`Bearer ${accessKey}`))) {
        return Response.json({ error: "Khóa truy cập không hợp lệ." }, { status: 401, headers });
    }

    const now = Date.now();
    const since = Number(new URL(request.url).searchParams.get("since"));
    const startTime = Number.isFinite(since) && since > 0
        ? Math.max(now - 300_000, Math.min(now, since))
        : now - 60_000;
    const upstream = new URL("wss://api.render.com/v1/logs/subscribe");
    upstream.search = new URLSearchParams({
        ownerId: RENDER_OWNER_ID.trim(),
        resource: RENDER_SERVICE_ID.trim(),
        startTime: new Date(startTime).toISOString(),
        limit: "100",
    }).toString();

    return new Response(createRenderLogStream(upstream, RENDER_API_KEY.trim(), request.signal), {
        headers: { ...headers, "Content-Type": "application/x-ndjson; charset=utf-8" },
    });
}

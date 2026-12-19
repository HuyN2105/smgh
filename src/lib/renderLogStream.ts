import WebSocket from "ws";
import type { RenderLog, RenderLogEvent } from "@/types/renderLogs";

const encoder = new TextEncoder();

function parseLog(message: string): RenderLog | null {
    const value = JSON.parse(message);
    if (!value || typeof value.id !== "string" || !value.id ||
        typeof value.message !== "string" || typeof value.timestamp !== "string" ||
        !Number.isFinite(Date.parse(value.timestamp))) return null;

    const labels: unknown[] = Array.isArray(value.labels) ? value.labels : [];
    function label(name: string) {
        for (const item of labels) {
            if (item && typeof item === "object" && "name" in item && item.name === name &&
                "value" in item && typeof item.value === "string") return item.value;
        }
    }

    return {
        id: value.id,
        timestamp: value.timestamp,
        message: value.message,
        level: label("level"),
        source: label("type"),
    };
}

export function createRenderLogStream(url: URL, apiKey: string, signal: AbortSignal) {
    let cleanup = () => {};
    return new ReadableStream<Uint8Array>({
        start(controller) {
            const socket = new WebSocket(url, {
                headers: { Authorization: `Bearer ${apiKey}` },
                handshakeTimeout: 8_000,
                maxPayload: 256 * 1024,
                perMessageDeflate: false,
            });
            let closed = false;

            function finish() {
                if (closed) return;
                cleanup();
                controller.close();
            }

            function send(event: RenderLogEvent) {
                if (closed) return;
                if ((controller.desiredSize ?? 0) <= 0) {
                    finish();
                    return;
                }
                controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
            }

            const deadline = setTimeout(finish, 50_000);
            const heartbeat = setInterval(() => send({ type: "heartbeat" }), 12_000);
            cleanup = () => {
                if (closed) return;
                closed = true;
                clearTimeout(deadline);
                clearInterval(heartbeat);
                signal.removeEventListener("abort", finish);
                socket.terminate();
            };

            socket.on("open", () => send({ type: "connected" }));
            socket.on("message", (data) => {
                let log: RenderLog | null;
                try {
                    log = parseLog(data.toString());
                } catch {
                    return;
                }
                if (log) send({ type: "log", log });
            });
            socket.on("unexpected-response", (_request, response) => {
                const status = response.statusCode;
                response.destroy();
                if (status === 429) {
                    send({ type: "error", message: "Render đang giới hạn số kết nối.", retryAfterMs: 30_000 });
                } else if (status && status >= 400 && status < 500) {
                    send({ type: "error", message: `Render từ chối kết nối (HTTP ${status}). Kiểm tra API key, workspace và service ID.` });
                }
                finish();
            });
            socket.on("error", finish);
            socket.on("close", finish);

            signal.addEventListener("abort", finish, { once: true });
            if (signal.aborted) finish();
        },
        cancel() {
            cleanup();
        },
    }, { highWaterMark: 512 * 1024, size: (chunk) => chunk.byteLength });
}

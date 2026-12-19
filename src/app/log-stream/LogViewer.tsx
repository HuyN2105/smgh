"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { RenderLog, RenderLogEvent } from "@/types/renderLogs";

const MAX_LOGS = 500;
const dateFormat = new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "medium",
});

const statusText = {
    idle: "Chưa kết nối",
    connecting: "Đang kết nối",
    live: "Đang nhận log",
    retrying: "Đang thử kết nối lại",
};

function delay(ms: number, signal: AbortSignal) {
    return new Promise<void>((resolve) => {
        if (signal.aborted) {
            resolve();
            return;
        }
        const timer = window.setTimeout(done, ms);
        function done() {
            window.clearTimeout(timer);
            signal.removeEventListener("abort", done);
            resolve();
        }
        signal.addEventListener("abort", done, { once: true });
    });
}

export function LogViewer() {
    const session = useRef<AbortController | null>(null);
    const [status, setStatus] = useState<keyof typeof statusText>("idle");
    const [message, setMessage] = useState("");
    const [logs, setLogs] = useState<RenderLog[]>([]);

    useEffect(() => () => session.current?.abort(), []);

    function disconnect() {
        session.current?.abort();
        session.current = null;
        setStatus("idle");
        setMessage("");
        setLogs([]);
    }

    async function connect(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (session.current) return;
        const form = event.currentTarget;
        const key = String(new FormData(form).get("accessKey") ?? "").trim();
        if (!key) return;
        form.reset();

        const connection = new AbortController();
        session.current = connection;
        const signal = connection.signal;
        setStatus("connecting");
        setMessage("");
        let lastTimestamp = 0;
        let waitMs = 2_000;

        try {
            while (!signal.aborted) {
                let retryAfter = waitMs;
                try {
                    const query = lastTimestamp ? `?since=${lastTimestamp - 1_000}` : "";
                    const response = await fetch(`/api/log-stream${query}`, {
                        headers: { Authorization: `Bearer ${key}` },
                        cache: "no-store",
                        signal,
                    });
                    if (signal.aborted) return;
                    if (response.status === 401) {
                        setMessage("Khóa truy cập không hợp lệ.");
                        return;
                    }
                    if (response.status === 503 && response.headers.get("Content-Type")?.includes("application/json")) {
                        setMessage("Trang log chưa được cấu hình trên máy chủ.");
                        return;
                    }
                    if (!response.ok || !response.body ||
                        !response.headers.get("Content-Type")?.includes("application/x-ndjson")) throw new Error();

                    const reader = response.body.getReader();
                    const decoder = new TextDecoder();
                    let pending = "";
                    try {
                        while (!signal.aborted) {
                            const { value, done } = await reader.read();
                            if (done || signal.aborted) break;
                            pending += decoder.decode(value, { stream: true });
                            const lines = pending.split("\n");
                            pending = lines.pop() ?? "";
                            const batch: RenderLog[] = [];
                            for (const line of lines) {
                                const item: RenderLogEvent = JSON.parse(line);
                                if (item.type === "connected") {
                                    setStatus("live");
                                    setMessage("");
                                    retryAfter = waitMs = 2_000;
                                } else if (item.type === "log") {
                                    batch.push(item.log);
                                    lastTimestamp = Math.max(lastTimestamp, Date.parse(item.log.timestamp));
                                } else if (item.type === "error") {
                                    setMessage(item.message);
                                    if (!item.retryAfterMs) return;
                                    retryAfter = item.retryAfterMs;
                                }
                            }
                            if (batch.length) {
                                setLogs((current) => [...new Map([...current, ...batch].map((log) => [log.id, log])).values()]
                                    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
                                    .slice(0, MAX_LOGS));
                            }
                        }
                    } finally {
                        await reader.cancel().catch(() => {});
                    }
                } catch {
                    if (!signal.aborted) setMessage("Kết nối nhận log bị gián đoạn.");
                }
                if (signal.aborted) break;
                setStatus("retrying");
                await delay(retryAfter, signal);
                waitMs = Math.min(retryAfter * 2, 30_000);
            }
        } finally {
            if (session.current === connection) {
                session.current = null;
                setStatus("idle");
            }
        }
    }

    return (
        <section className="surface-bg theme-border rounded-xl border">
            <div className="theme-border flex flex-wrap items-end justify-between gap-4 border-b p-4 sm:p-5">
                {status === "idle" ? (
                    <form onSubmit={connect} className="flex flex-wrap items-end gap-3">
                        <label className="grid gap-1.5 text-sm">
                            Khóa truy cập
                            <input
                                type="password"
                                name="accessKey"
                                autoComplete="off"
                                required
                                className="subtle-bg theme-border w-60 max-w-full rounded-md border px-3 py-2"
                            />
                        </label>
                        <button type="submit" className="bg-accent rounded-md px-4 py-2 text-sm font-medium">Kết nối</button>
                    </form>
                ) : (
                    <button type="button" onClick={disconnect} className="theme-border hover-row rounded-md border px-4 py-2 text-sm">
                        Ngắt kết nối
                    </button>
                )}
                <p role="status" className={`text-sm ${status === "live" ? "text-accent" : "text-muted"}`}>{statusText[status]}</p>
                {message && <p role="alert" className="w-full text-sm text-alert">{message}</p>}
            </div>
            <div aria-label="Log mới nhất" tabIndex={0} className="max-h-[65vh] min-h-56 overflow-auto">
                {logs.length ? (
                    <ul className="font-mono text-xs leading-relaxed">
                        {logs.map((log) => (
                            <li key={log.id} className="theme-border border-b px-4 py-2 sm:grid sm:grid-cols-[12rem_1fr] sm:gap-2 sm:px-5">
                                <div className="flex flex-wrap gap-x-2 text-muted">
                                    <time dateTime={log.timestamp}>{dateFormat.format(new Date(log.timestamp))}</time>
                                    {log.level && <span className="uppercase">{log.level}</span>}
                                    {log.source && <span>{log.source}</span>}
                                </div>
                                <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{log.message}</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="p-5 text-sm text-muted">{status === "live" ? "Đang chờ log từ dịch vụ Render." : "Kết nối để xem log của dịch vụ."}</p>
                )}
            </div>
        </section>
    );
}

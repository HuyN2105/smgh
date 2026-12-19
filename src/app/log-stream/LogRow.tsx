import { memo } from "react";
import { ChevronRight } from "lucide-react";
import type { LogGroup } from "./logMessage";

const clock = new Intl.DateTimeFormat("vi-VN", { timeStyle: "medium" });
const calendar = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short" });
const preciseClock = new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit", minute: "2-digit", second: "2-digit", fractionalSecondDigits: 3,
});

const eventNames = new Map([
    ["server", "Máy chủ"],
    ["http", "HTTP"],
    ["device_register", "Đăng ký thiết bị"],
    ["device_list", "Danh sách thiết bị"],
    ["sensor_ws", "WebSocket cảm biến"],
    ["telemetry_hub", "Dữ liệu cảm biến"],
    ["telemetry_history", "Lịch sử cảm biến"],
    ["dashboard_ws", "WebSocket dashboard"],
    ["image_ingest", "Camera / AI"],
    ["image_latest", "Ảnh phân tích"],
]);

const detailNames = new Map([
    ["event", "Luồng"],
    ["stage", "Bước xử lý"],
    ["reason", "Lý do"],
    ["request_id", "Mã yêu cầu"],
    ["connection_id", "Mã kết nối"],
    ["device_id", "Thiết bị"],
    ["response_bytes", "Dung lượng phản hồi (byte)"],
    ["error_kind", "Nhóm lỗi"],
    ["error_type", "Loại lỗi"],
]);

function severity(value?: string) {
    switch (value?.toUpperCase()) {
        case "WARNING":
        case "WARN":
            return { label: "WARN", color: "bg-amber-500/10 text-amber-800 [.dark_&]:text-amber-300" };
        case "ERROR":
        case "FATAL":
        case "CRITICAL":
            return { label: value.toUpperCase(), color: "bg-rose-500/10 text-rose-700 [.dark_&]:text-rose-300" };
        case "INFO":
            return { label: "INFO", color: "bg-sky-500/10 text-sky-800 [.dark_&]:text-sky-300" };
        default:
            return value ? { label: value.toUpperCase(), color: "subtle-bg text-muted" } : null;
    }
}

export const LogRow = memo(function LogRow({ group }: { group: LogGroup }) {
    const { logs, parsed } = group;
    const log = logs[0];
    const repeated = logs.length > 1;
    const fields = parsed?.fields;
    const level = severity(fields?.get("level") || log.level);
    const timestamp = new Date(log.timestamp);
    const event = fields?.get("event");
    const eventName = event && (eventNames.get(event) ?? event);
    const legacyName = !event && parsed ? eventNames.get(parsed.summary) : undefined;
    const route = fields?.get("route");
    const status = fields?.get("status");
    const statusText = fields?.get("status_text");
    const upstreamStatus = fields?.get("upstream_status");
    const duration = fields?.get("duration_ms");
    const aiDuration = fields?.get("ai_duration_ms");
    const errorKind = fields?.get("error_kind");
    const context = [
        route ? [fields?.get("method"), route].filter(Boolean).join(" ") : (legacyName ? fields?.get("stage") : eventName),
        status && [status, statusText].filter(Boolean).join(" "),
        upstreamStatus && `AI HTTP ${upstreamStatus}`,
        duration && `${repeated ? "Mới nhất " : ""}${duration} ms`,
        aiDuration && `AI ${repeated ? "mới nhất " : ""}${aiDuration} ms`,
        fields?.get("device_id"),
        fields?.get("reason") || (errorKind !== "unknown" && errorKind),
    ].filter(Boolean);
    const details = [...(fields ?? [])].filter(([key]) => key !== "time" && key !== "level" && key !== "msg");

    return (
        <li className="theme-border border-b last:border-b-0">
            <details className="group">
                <summary className="hover-row grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 px-4 py-3 outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-[var(--accent)] sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:gap-4 sm:px-5 [&::-webkit-details-marker]:hidden">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <time dateTime={log.timestamp} className="flex flex-wrap items-baseline gap-x-2 font-mono tabular-nums text-muted sm:block">
                            <span className="font-medium text-main">{clock.format(timestamp)}</span>
                            <span className="sm:ml-2">{calendar.format(timestamp)}</span>
                        </time>
                        {level && <span className={`rounded px-1.5 py-0.5 text-[0.6875rem] font-semibold tracking-wide ${level.color}`}>{level.label}</span>}
                    </div>
                    <div className="col-span-2 col-start-1 row-start-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-1">
                        <span className="line-clamp-2 text-sm font-semibold leading-5 text-main [overflow-wrap:anywhere]">
                            {legacyName ?? parsed?.summary ?? log.message}
                        </span>
                        {context.length > 0 && (
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                                {context.map((value, index) => (
                                    <span key={index} className="min-w-0 font-mono [overflow-wrap:anywhere]">
                                        {index > 0 && <span aria-hidden="true" className="mr-2">·</span>}
                                        {value}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="col-start-2 row-start-1 flex items-center justify-end gap-1.5 sm:col-start-3">
                        {repeated && (
                            <span className="subtle-bg theme-border rounded border px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-accent">
                                <span aria-hidden="true">×{logs.length}</span>
                                <span className="sr-only">{logs.length} lần liên tiếp</span>
                            </span>
                        )}
                        <ChevronRight aria-hidden="true" className="size-4 text-muted transition-transform group-open:rotate-90" />
                    </div>
                </summary>
                <div className="subtle-bg space-y-3 px-4 py-3 sm:px-5">
                    {(details.length > 0 || log.source) && (
                        <dl className="grid gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
                            {log.source && (
                                <div className="min-w-0">
                                    <dt className="text-muted">Nguồn Render</dt>
                                    <dd className="font-mono [overflow-wrap:anywhere]">{log.source}</dd>
                                </div>
                            )}
                            {details.map(([key, value]) => (
                                <div key={key} className="min-w-0">
                                    <dt className="text-muted">{detailNames.get(key) ?? key}</dt>
                                    <dd className="whitespace-pre-wrap font-mono [overflow-wrap:anywhere]">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    <div className="space-y-2">
                        <p className="text-xs font-medium text-muted">{repeated ? `Log gốc (${logs.length} dòng)` : "Log gốc"}</p>
                        {logs.map((entry) => (
                            <div key={entry.id} className="app-bg theme-border rounded-md border p-2.5 font-mono text-xs leading-relaxed">
                                {repeated && (
                                    <time dateTime={entry.timestamp} className="mb-1 block text-muted">
                                        {preciseClock.format(new Date(entry.timestamp))} · {calendar.format(new Date(entry.timestamp))}
                                    </time>
                                )}
                                <pre className="whitespace-pre-wrap [overflow-wrap:anywhere]">{entry.message}</pre>
                            </div>
                        ))}
                    </div>
                </div>
            </details>
        </li>
    );
});

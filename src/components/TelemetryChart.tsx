//
// Created by HuyN on 2026/11/26.
// Description: Thành phần biểu đồ đường SVG hiển thị biến thiên thông số cảm biến theo thời gian thực,
// hỗ trợ tương tác di chuột và giao diện Xanh biển tối.
//

"use client";

import React, { useState } from "react";
import type { ChartReading } from "@/hooks/useTelemetryWindow";

interface TelemetryChartProps {
    readings: ChartReading[];
    gapMs: number;
    storedCount?: number;
    from: number;
    to: number;
    metricKey: string;
    unit: string;
    label: string;
    isDark?: boolean;
}

const localTime = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const localDay = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit",
});
const fullDateTime = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "medium",
});

export function TelemetryChart({
                                   readings,
                                   gapMs,
                                   storedCount,
                                   from,
                                   to,
                                   metricKey,
                                   unit,
                                   label,
                                   isDark = false,
                               }: TelemetryChartProps) {
    const [hoverTime, setHoverTime] = useState<number | null>(null);

    const [zoomCenter, setZoomCenter] = useState<number | null>(null);
    const hour = 3_600_000;
    const zoomed = zoomCenter !== null && to - from > hour && zoomCenter >= from && zoomCenter <= to;
    const start = zoomed ? Math.max(from, Math.min(to - hour, zoomCenter - hour / 2)) : from;
    const end = zoomed ? start + hour : to;
    const validPoints = readings
        .filter((r) => r.time >= start && r.time <= end && Number.isFinite(r.metrics?.[metricKey]))
        .map((r) => ({
            time: r.time,
            value: r.metrics[metricKey],
        }));

    if (validPoints.length === 0) {
        return (
            <div className="h-64 flex flex-col items-center justify-center border border-dashed theme-border rounded-lg subtle-bg text-muted text-sm">
                <p>Chưa có dữ liệu {label} trong khoảng đã chọn.</p>
                {zoomed && <button type="button" className="underline" onClick={() => setZoomCenter(null)}>Xem toàn khoảng</button>}
            </div>
        );
    }

    const width = 720;
    const height = 240;
    const padLeft = 52;
    const padRight = 20;
    const padTop = 20;
    const padBottom = 32;

    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const values = validPoints.map((p) => p.value);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const margin = rawMax === rawMin ? 1 : (rawMax - rawMin) * 0.15;
    const minVal = rawMin - margin;
    const maxVal = rawMax + margin;

    const getX = (time: number) => padLeft + ((time - start) / (end - start)) * plotW;

    const getY = (val: number) => {
        return padTop + plotH - ((val - minVal) / (maxVal - minVal)) * plotH;
    };

    const segments: (typeof validPoints)[] = [];
    for (const point of validPoints) {
        const segment = segments.at(-1);
        if (!segment || point.time - segment[segment.length - 1].time > gapMs) {
            segments.push([point]);
        } else {
            segment.push(point);
        }
    }
    const latestPoint = validPoints[validPoints.length - 1];
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minVal + t * (maxVal - minVal));
    const hovered = hoverTime === null ? undefined : validPoints.reduce((closest, point) =>
        Math.abs(point.time - hoverTime) < Math.abs(closest.time - hoverTime) ? point : closest);
    const activePoint = hovered ?? latestPoint;
    const duration = end - start;
    const formatTick = (time: number) => duration <= 3_600_000 ? localTime.format(time) :
        duration <= 86_400_000 ? `${localDay.format(time)} ${localTime.format(time)}` : localDay.format(time);

    const strokeColor = isDark ? "#38BDF8" : "#12372A";
    const gridColor = isDark ? "#1E3A52" : "#E4EBE7";
    const pointBorder = isDark ? "#0D1E2E" : "#FFFFFF";
    const formatVal = (v: number) =>
        metricKey === "lux" || metricKey === "co2_ppm" ? v.toFixed(0) : v.toFixed(1);

    return (
        <div className="w-full">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold text-main font-mono tabular-nums">
            {formatVal(activePoint.value)}
          </span>
                    <span className="text-sm font-medium text-muted">{unit}</span>
                </div>
                <span className="text-xs font-mono text-muted tabular-nums">
          {fullDateTime.format(activePoint.time)} (UTC+7)
        </span>
            </div>

            <div className="flex flex-wrap justify-between gap-2 text-xs text-muted mb-2">
                <span>{validPoints.length} điểm {label}{storedCount !== undefined && ` · ${storedCount} bản ghi đã lưu trong kỳ`}</span>
                {zoomed
                    ? <button type="button" className="underline" onClick={() => setZoomCenter(null)}>Xem toàn khoảng</button>
                    : duration > hour && <button type="button" className="underline" onClick={() => setZoomCenter(activePoint.time)}>Phóng to 1 giờ</button>}
            </div>
            <div className="relative w-full overflow-hidden">
                <svg
                    viewBox={`0 0 ${width} ${height}`}
                    className="w-full h-auto select-none overflow-visible"
                    onPointerLeave={() => setHoverTime(null)}
                >
                    <defs>
                        <linearGradient id="oceanAreaGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={strokeColor} stopOpacity={isDark ? "0.24" : "0.14"} />
                            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
                        </linearGradient>
                    </defs>

                    {yTicks.map((tickVal, idx) => {
                        const yPos = getY(tickVal);
                        return (
                            <g key={idx}>
                                <line
                                    x1={padLeft}
                                    y1={yPos}
                                    x2={width - padRight}
                                    y2={yPos}
                                    stroke={gridColor}
                                    strokeDasharray="3 3"
                                    strokeWidth="1"
                                />
                                <text
                                    x={padLeft - 8}
                                    y={yPos + 4}
                                    textAnchor="end"
                                    fill="var(--text-secondary)"
                                    className="text-[11px] font-mono"
                                >
                                    {formatVal(tickVal)}
                                </text>
                            </g>
                        );
                    })}

                    {segments.map((segment, index) => {
                        const first = segment[0];
                        if (segment.length === 1) {
                            return <circle key={index} cx={getX(first.time)} cy={getY(first.value)} r="3.5" fill={strokeColor} />;
                        }
                        const line = segment.map((point, i) =>
                            `${i ? "L" : "M"} ${getX(point.time)} ${getY(point.value)}`).join(" ");
                        const base = padTop + plotH;
                        const area = `${line} L ${getX(segment[segment.length - 1].time)} ${base} L ${getX(first.time)} ${base} Z`;
                        return <g key={index}>
                            <path d={area} fill="url(#oceanAreaGradient)" />
                            <path d={line} fill="none" stroke={strokeColor} strokeWidth="2.2" strokeLinejoin="round" />
                        </g>;
                    })}

                    <circle
                        cx={getX(latestPoint.time)}
                        cy={getY(latestPoint.value)}
                        r="4.5"
                        fill={strokeColor}
                        stroke={pointBorder}
                        strokeWidth="2"
                    />

                    {hovered && (
                        <g pointerEvents="none">
                            <line x1={getX(hovered.time)} x2={getX(hovered.time)} y1={padTop} y2={padTop + plotH}
                                stroke={strokeColor} strokeDasharray="2 2" />
                            <circle cx={getX(hovered.time)} cy={getY(hovered.value)} r="5"
                                fill="#F97316" stroke={pointBorder} strokeWidth="2" />
                        </g>
                    )}
                    <rect x={padLeft} y={padTop} width={plotW} height={plotH} fill="transparent"
                        className="cursor-crosshair"
                        onClick={(event) => {
                            if (duration <= hour) return;
                            const rect = event.currentTarget.getBoundingClientRect();
                            const time = start + (event.clientX - rect.left) / rect.width * duration;
                            const nearest = validPoints.reduce((a, b) => Math.abs(a.time - time) <= Math.abs(b.time - time) ? a : b);
                            setZoomCenter(nearest.time);
                            setHoverTime(null);
                        }}
                        onPointerMove={(event) => {
                            const rect = event.currentTarget.getBoundingClientRect();
                            if (rect.width > 0) setHoverTime(start + ((event.clientX - rect.left) / rect.width) * duration);
                        }}
                        onPointerLeave={() => setHoverTime(null)}
                    />
                    {[0, 0.25, 0.5, 0.75, 1].map((fraction) => (
                        <text key={fraction} x={padLeft + fraction * plotW} y={height - 8}
                            textAnchor={fraction === 0 ? "start" : fraction === 1 ? "end" : "middle"}
                            fill="var(--text-secondary)" className="text-[11px] font-mono">
                            {formatTick(start + fraction * duration)}
                        </text>
                    ))}
                </svg>
            </div>
        </div>
    );
}

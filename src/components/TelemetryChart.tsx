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
                                   metricKey,
                                   unit,
                                   label,
                                   isDark = false,
                               }: TelemetryChartProps) {
    const [hoverIndex, setHoverIndex] = useState<number | null>(null);
    const [selection, setSelection] = useState<{ time: number; value: number } | null>(null);
    const validPoints = readings
        .filter((r) => Number.isFinite(r.metrics?.[metricKey]))
        .map((r, index) => ({
            index,
            time: r.time,
            value: r.metrics[metricKey],
        }));

    if (validPoints.length === 0) {
        return (
            <div className="h-64 flex flex-col items-center justify-center border border-dashed theme-border rounded-lg subtle-bg text-muted text-sm">
                <p>Chưa có dữ liệu {label} trong khoảng đã chọn.</p>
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

    // Khoảng thời gian đã được lọc trước. Trải đều các mẫu để đọc được từng điểm.
    const getX = (point: (typeof validPoints)[number]) => {
        if (validPoints.length === 1) return padLeft + plotW / 2;
        return padLeft + point.index / (validPoints.length - 1) * plotW;
    };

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
    const selectedPoint = selection && validPoints.find((point) => point.time === selection.time && point.value === selection.value);
    const hovered = (hoverIndex !== null ? validPoints[hoverIndex] : undefined) ?? selectedPoint;
    const activePoint = hovered ?? latestPoint;
    const tickCount = Math.min(validPoints.length, 4);
    const ticks = Array.from({ length: tickCount }, (_, index) => {
        const pointIndex = tickCount === 1 ? 0 : Math.round(index * (validPoints.length - 1) / (tickCount - 1));
        return validPoints[pointIndex];
    });
    const showDate = localDay.format(validPoints[0].time) !== localDay.format(latestPoint.time);

    const strokeColor = isDark ? "#38BDF8" : "#12372A";
    const gridColor = isDark ? "#1E3A52" : "#E4EBE7";
    const pointBorder = isDark ? "#0D1E2E" : "#FFFFFF";
    const formatVal = (v: number) =>
        metricKey === "lux" || metricKey === "co2_ppm" ? v.toFixed(0) : v.toFixed(1);

    function pointAtPointer(event: React.MouseEvent<SVGRectElement>) {
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return undefined;
        const fraction = (event.clientX - rect.left) / rect.width;
        const index = Math.round(fraction * (validPoints.length - 1));
        return validPoints[Math.min(validPoints.length - 1, Math.max(0, index))];
    }

    return (
        <div className="w-full">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <div className="flex items-baseline gap-2">
                    <span className="text-xs text-muted">{hovered ? "Mẫu đang xem" : "Mẫu cuối"}</span>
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
                {segments.length > 1 && <span>Nét đứt biểu thị khoảng trống giữa các mẫu</span>}
            </div>
            <div className="relative w-full overflow-hidden">
                <svg
                    viewBox={`0 0 ${width} ${height}`}
                    className="w-full h-auto select-none overflow-visible"
                    onPointerLeave={() => setHoverIndex(null)}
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
                            return <circle key={index} cx={getX(first)} cy={getY(first.value)} r="3.5" fill={strokeColor} />;
                        }
                        const line = segment.map((point, i) =>
                            `${i ? "L" : "M"} ${getX(point)} ${getY(point.value)}`).join(" ");
                        const base = padTop + plotH;
                        const area = `${line} L ${getX(segment[segment.length - 1])} ${base} L ${getX(first)} ${base} Z`;
                        return <g key={index}>
                            <path d={area} fill="url(#oceanAreaGradient)" />
                            <path d={line} fill="none" stroke={strokeColor} strokeWidth="2.2" strokeLinejoin="round" />
                        </g>;
                    })}

                    {segments.slice(1).map((segment, index) => {
                        const previousSegment = segments[index];
                        const previous = previousSegment[previousSegment.length - 1];
                        const next = segment[0];
                        return <line key={next.index}
                            x1={getX(previous)} y1={getY(previous.value)}
                            x2={getX(next)} y2={getY(next.value)}
                            stroke={strokeColor} strokeWidth="1.5" strokeDasharray="2 2" />;
                    })}

                    <circle
                        cx={getX(latestPoint)}
                        cy={getY(latestPoint.value)}
                        r="4.5"
                        fill={strokeColor}
                        stroke={pointBorder}
                        strokeWidth="2"
                    />

                    {hovered && (
                        <g pointerEvents="none">
                            <line x1={getX(hovered)} x2={getX(hovered)} y1={padTop} y2={padTop + plotH}
                                stroke={strokeColor} strokeDasharray="2 2" />
                            <circle cx={getX(hovered)} cy={getY(hovered.value)} r="5"
                                fill="#F97316" stroke={pointBorder} strokeWidth="2" />
                        </g>
                    )}
                    <rect x={padLeft} y={padTop} width={plotW} height={plotH} fill="transparent"
                        className="cursor-crosshair"
                        onClick={(event) => {
                            setSelection(pointAtPointer(event) ?? null);
                        }}
                        onPointerMove={(event) => {
                            setHoverIndex(pointAtPointer(event)?.index ?? null);
                        }}
                        onPointerLeave={(event) => { if (event.pointerType !== "touch") setHoverIndex(null); }}
                    />
                    {ticks.map((point) => (
                        <text key={point.index} x={getX(point)} y={height - 8}
                            textAnchor={ticks.length === 1 ? "middle" : point.index === 0 ? "start" : point === latestPoint ? "end" : "middle"}
                            fill="var(--text-secondary)" className="text-[11px] font-mono">
                            {showDate && `${localDay.format(point.time)} `}{localTime.format(point.time)}
                        </text>
                    ))}
                </svg>
            </div>
        </div>
    );
}

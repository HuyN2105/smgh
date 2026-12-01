//
// Created by HuyN on 2026/11/26.
// Description: Custom React Hook quản lý luồng dữ liệu kết hợp giữa REST API lịch sử
// và WebSocket thời gian thực từ Central Server, hỗ trợ tự động kết nối lại.
//

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { SensorReading, ConnectionStatus } from "@/types/telemetry";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "https://handshake.huyn.site";
const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "wss://handshake.huyn.site/ws/dashboard";
const MAX_HISTORY_POINTS = 60;

export function useGreenhouseStream(deviceId: string, cameraId: string) {
    const [history, setHistory] = useState({
        deviceId: "",
        readings: [] as SensorReading[],
        loading: false,
        error: null as string | null,
    });
    const [status, setStatus] = useState<ConnectionStatus>("connecting");
    const [cameraRevision, setCameraRevision] = useState(0);

    const wsRef = useRef<WebSocket | null>(null);
    const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null);
    const historyRequest = useRef<AbortController | null>(null);

    // Nạp dữ liệu lịch sử qua REST API
    const fetchRecentTelemetry = useCallback(async () => {
        if (!deviceId) return;
        historyRequest.current?.abort();
        const controller = new AbortController();
        historyRequest.current = controller;
        setHistory((prev) => ({
            deviceId,
            readings: prev.deviceId === deviceId ? prev.readings : [],
            loading: true,
            error: null,
        }));
        try {
            const url = `${API_BASE}/api/v1/telemetry/recent?device_id=${encodeURIComponent(
                deviceId
            )}&limit=${MAX_HISTORY_POINTS}`;

            const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
            if (!res.ok) {
                throw new Error(`Lỗi máy chủ (${res.status}) khi tải dữ liệu lịch sử`);
            }

            const data: SensorReading[] = await res.json();
            // Đảm bảo dữ liệu sắp xếp theo thứ tự thời gian tăng dần để vẽ biểu đồ từ trái sang phải
            const sorted = Array.isArray(data)
                ? [...data].sort((a, b) => a.timestamp.localeCompare(b.timestamp))
                : [];
            if (!controller.signal.aborted) {
                setHistory({ deviceId, readings: sorted, loading: false, error: null });
            }
        } catch (err) {
            if (!controller.signal.aborted) {
                const error = err instanceof Error ? err.message : "Không thể kết nối tới API lịch sử";
                setHistory((prev) => ({ ...prev, loading: false, error }));
            }
        }
    }, [deviceId]);

    // Kết nối WebSocket nhận dữ liệu nhảy trực tiếp
    useEffect(() => {
        let isMounted = true;

        const init = async () => {
            await fetchRecentTelemetry();
            if (isMounted) {
                connectWS();
            }
        };

        const connectWS = () => {
            if (!isMounted) return;
            setStatus("connecting");

            const ws = new WebSocket(WS_URL);
            wsRef.current = ws;

            ws.onopen = () => {
                if (!isMounted) return;
                setStatus("connected");
                setCameraRevision((revision) => revision + 1);
            };

            ws.onmessage = (event) => {
                const payload: unknown = event.data;
                if (!isMounted || typeof payload !== "string") return;
                const batch: SensorReading[] = [];
                for (const line of payload.split("\n")) {
                    try {
                        const incoming: (SensorReading & { type?: undefined }) | { type: "image_analysis"; device_id: string } = JSON.parse(line);
                        if (incoming.type === "image_analysis") {
                            if (incoming.device_id === cameraId) setCameraRevision((revision) => revision + 1);
                        } else if (deviceId && incoming.metrics && incoming.device_id === deviceId) {
                            batch.push(incoming);
                        }
                    } catch {
                        // Một gói lỗi không làm mất những gói còn lại trong frame.
                    }
                }
                if (batch.length > 0) {
                    setHistory((prev) => prev.deviceId === deviceId
                        ? { ...prev, readings: [...prev.readings, ...batch].slice(-MAX_HISTORY_POINTS) }
                        : prev);
                }
            };

            ws.onerror = () => {
                if (!isMounted) return;
                setStatus("error");
            };

            ws.onclose = () => {
                if (!isMounted) return;
                setStatus("disconnected");
                // Tự động thử kết nối lại sau 3 giây
                reconnectTimerRef.current = setTimeout(connectWS, 3000);
            };
        };

        init();

        return () => {
            isMounted = false;
            historyRequest.current?.abort();
            if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
            if (wsRef.current) wsRef.current.close();
        };
    }, [deviceId, cameraId, fetchRecentTelemetry]);

    const currentHistory = history.deviceId === deviceId ? history : null;
    const readings = currentHistory?.readings ?? [];
    const latestReading = readings.at(-1) ?? null;

    return {
        readings,
        latestReading,
        status: deviceId ? status : "disconnected",
        isLoadingHistory: Boolean(deviceId) && (currentHistory?.loading ?? true),
        errorMessage: currentHistory?.error ?? null,
        cameraRevision,
        refreshHistory: fetchRecentTelemetry,
    };
}

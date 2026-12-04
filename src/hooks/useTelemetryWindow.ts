//
// Description: Tải lịch sử biểu đồ theo khoảng thời gian và ghép các bản đo mới từ WebSocket.
//

import { useEffect, useState } from "react";
import type { SensorReading } from "@/types/telemetry";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "https://handshake.huyn.site";
const REFRESH_MS = 60_000;

export const TELEMETRY_RANGES = [
    { value: "1h", label: "1 giờ" },
    { value: "1d", label: "1 ngày" },
    { value: "1w", label: "1 tuần" },
    { value: "1m", label: "1 tháng" },
] as const;

export type TelemetryRange = (typeof TELEMETRY_RANGES)[number]["value"];

interface WindowResponse {
    from: string;
    to: string;
    bucket_seconds: number;
    total_readings?: number;
    readings: SensorReading[];
}

export interface ChartReading {
    time: number;
    metrics: SensorReading["metrics"];
}

function sensorTime(timestamp: string) {
    const local = /^(\d{4})\/(\d{2})\/(\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(timestamp);
    return Date.parse(local ? `${local[1]}-${local[2]}-${local[3]}T${local[4]}+07:00` : timestamp);
}

export function useTelemetryWindow(deviceId: string, range: TelemetryRange, recent: SensorReading[]) {
    const key = `${deviceId}:${range}`;
    const [state, setState] = useState<{ key: string; data?: WindowResponse; error?: string }>();
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        if (!deviceId) return;
        const controller = new AbortController();
        let timer: ReturnType<typeof setTimeout>;
        const load = async () => {
            try {
                const query = new URLSearchParams({ device_id: deviceId, range });
                const response = await fetch(`${API_BASE}/api/v1/telemetry/recent?${query}`, {
                    cache: "no-store",
                    signal: controller.signal,
                });
                if (!response.ok) throw new Error(`Không thể tải dữ liệu biểu đồ (HTTP ${response.status}).`);
                const data: WindowResponse = await response.json();
                if (!Array.isArray(data?.readings) || !(data.bucket_seconds > 0) ||
                    !(Date.parse(data.to) > Date.parse(data.from))) {
                    throw new Error("Máy chủ chưa trả về dữ liệu theo khoảng thời gian.");
                }
                if (!controller.signal.aborted) setState({ key, data });
            } catch (error) {
                if (!controller.signal.aborted) {
                    const message = error instanceof Error ? error.message : "Không thể tải dữ liệu biểu đồ.";
                    setState((prev) => ({ key, data: prev?.key === key ? prev.data : undefined, error: message }));
                }
            } finally {
                if (!controller.signal.aborted) timer = setTimeout(load, REFRESH_MS);
            }
        };
        void load();
        return () => {
            controller.abort();
            clearTimeout(timer);
        };
    }, [deviceId, key, range, revision]);

    const current = state?.key === key ? state : undefined;
    const data = current?.data;
    const error = current?.error;
    const retry = () => setRevision((value) => value + 1);
    if (!data) return { chart: null, error, loading: Boolean(deviceId) && !error, retry };

    const snapshotEnd = Date.parse(data.to);
    const duration = snapshotEnd - Date.parse(data.from);
    const live = recent.filter((reading) => reading.device_id === deviceId).map((reading) => ({
        time: sensorTime(reading.timestamp), metrics: reading.metrics,
    }));
    const to = live.reduce((end, point) => point.time <= snapshotEnd + REFRESH_MS ? Math.max(end, point.time) : end, snapshotEnd);
    const from = to - duration;
    const history = data.readings.map((reading) => ({
        time: sensorTime(reading.timestamp), metrics: reading.metrics,
    })).filter((point) => point.time >= from && point.time <= to);
    // REST đã chọn điểm đại diện. Giữ cả các bản ghi có cùng giây.
    // Bộ đệm trực tiếp cũng chứa lịch sử REST nên chỉ nối phần mới hơn điểm cuối.
    const lastSaved = history.at(-1)?.time ?? -Infinity;
    const additions = live.filter((point) => point.time > lastSaved && point.time >= from && point.time <= to);
    const readings = history.concat(additions).sort((a, b) => a.time - b.time);
    return {
        chart: { from, to, readings, gapMs: 2 * data.bucket_seconds * 1000, storedCount: data.total_readings },
        error, loading: false, retry,
    };
}

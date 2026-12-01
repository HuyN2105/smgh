"use client";

import { useEffect, useState } from "react";
import type { ImageAnalysis } from "@/types/telemetry";

export const CAMERA_ID = process.env.NEXT_PUBLIC_CAMERA_DEVICE_ID || "esp32_cam_01";
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "https://handshake.huyn.site";

export function useCameraAnalysis(revision: number) {
    const [analysis, setAnalysis] = useState<ImageAnalysis | null>(null);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [reload, setReload] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const url = `${API_BASE}/api/v1/devices/${encodeURIComponent(CAMERA_ID)}/image/latest`;

        async function load() {
            try {
                const response = await fetch(url, { cache: "no-store", signal: controller.signal });
                if (!response.ok) {
                    throw new Error(`Không thể tải kết quả AI (HTTP ${response.status}).`);
                }
                const result: ImageAnalysis | null = response.status === 204 ? null : await response.json();
                if (!controller.signal.aborted) {
                    setAnalysis(result);
                    setError(null);
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setError(err instanceof Error ? err.message : "Không thể kết nối CentralServer để tải kết quả AI.");
                }
            } finally {
                if (!controller.signal.aborted) setLoaded(true);
            }
        }

        void load();
        return () => controller.abort();
    }, [revision, reload]);

    return { analysis, loaded, error, refresh: () => setReload((value) => value + 1) };
}

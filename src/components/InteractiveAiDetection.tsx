"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { DiseaseInfo, ImageAnalysis, ImageDetection } from "@/types/telemetry";
import { FALLBACK_DISEASE_INFO } from "./aiDiseaseFallback";

const ANALYSIS_STATUS = {
    DISEASE_DETECTED: "Phát hiện bệnh",
    HEALTHY: "Khỏe mạnh",
    NO_OBJECT: "Không phát hiện lá hoặc quả",
};

type Box = [number, number, number, number];
type Crop = { src: string; box: Box | null };
type ImageSize = { width: number; height: number };

function jpegSource(base64: string) {
    return base64.startsWith("data:image/jpeg;base64,") ? base64 : `data:image/jpeg;base64,${base64}`;
}

function normalizeBox(coords: number[] | null | undefined, width = 1, height = 1): Box | null {
    if (coords?.length !== 4 || !coords.every(Number.isFinite) || width <= 0 || height <= 0) return null;
    const clamp = (value: number) => Math.min(1, Math.max(0, value));
    const [left, top, right, bottom] = coords;
    const box: Box = [clamp(left / width), clamp(top / height), clamp(right / width), clamp(bottom / height)];
    return box[2] > box[0] && box[3] > box[1] ? box : null;
}

function boxStyle([left, top, right, bottom]: Box) {
    return {
        left: `${left * 100}%`,
        top: `${top * 100}%`,
        width: `${(right - left) * 100}%`,
        height: `${(bottom - top) * 100}%`,
    };
}

function detectionBox(detection: ImageDetection, size: ImageSize) {
    return normalizeBox(detection.bbox_norm) ?? normalizeBox(detection.bbox, size.width, size.height);
}

function detectionName(detection: ImageDetection) {
    return detection.disease_info?.display_name_vi ||
        FALLBACK_DISEASE_INFO[detection.disease_name]?.display_name_vi || detection.disease_name;
}

function confidence(detection: ImageDetection) {
    return `${(detection.confidence * 100).toFixed(1)}%`;
}

async function loadCrop(src: string, detection: ImageDetection, size: ImageSize): Promise<Crop> {
    if (detection.crop_image_base64) {
        const cleanCrop = new Image();
        cleanCrop.src = jpegSource(detection.crop_image_base64);
        if (await cleanCrop.decode().then(() => true, () => false)) {
            return { src: cleanCrop.src, box: normalizeBox(detection.crop_bbox_norm) };
        }
    }

    const image = new Image();
    image.src = src;
    await image.decode();
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    const box = detectionBox(detection, size.width && size.height ? size : { width, height });
    if (!box) return { src, box: null };

    const [left, top, right, bottom] = box;
    const padX = (right - left) * 0.18;
    const padY = (bottom - top) * 0.18;
    const x = Math.max(0, Math.floor((left - padX) * width));
    const y = Math.max(0, Math.floor((top - padY) * height));
    const cropWidth = Math.min(width, Math.ceil((right + padX) * width)) - x;
    const cropHeight = Math.min(height, Math.ceil((bottom + padY) * height)) - y;

    const canvas = document.createElement("canvas");
    canvas.width = cropWidth;
    canvas.height = cropHeight;
    const context = canvas.getContext("2d");
    if (!context) return { src, box };

    context.drawImage(image, x, y, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
    return {
        src: canvas.toDataURL("image/jpeg", 0.92),
        box: normalizeBox([left * width - x, top * height - y, right * width - x, bottom * height - y], cropWidth, cropHeight),
    };
}

function DetectionDetails({ detection, src, size, onClose }: {
    detection: ImageDetection;
    src: string;
    size: ImageSize;
    onClose: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const [crop, setCrop] = useState<Crop | null>();
    const [zoom, setZoom] = useState(1.5);
    const [showOutline, setShowOutline] = useState(true);
    const { width, height } = size;

    useEffect(() => {
        dialog.current?.showModal();
    }, []);

    useEffect(() => {
        let active = true;
        loadCrop(src, detection, { width, height }).then(
            (result) => { if (active) setCrop(result); },
            () => { if (active) setCrop(null); },
        );
        return () => { active = false; };
    }, [src, detection, width, height]);

    const info: DiseaseInfo = { ...FALLBACK_DISEASE_INFO[detection.disease_name], ...detection.disease_info };
    const details = [
        { label: "Triệu chứng", value: info.symptoms },
        { label: "Tác nhân", value: info.cause },
        { label: "Khuyến nghị", value: info.recommendation },
    ].filter(({ value }) => value);

    return (
        <dialog
            ref={dialog}
            aria-labelledby={titleId}
            onClose={onClose}
            onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
            className="surface-bg text-main theme-border m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-4xl overscroll-contain rounded-xl border backdrop:bg-black/65"
        >
            <div className="space-y-4 p-4 sm:p-6">
                <header className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <h3 id={titleId} className="break-words text-lg font-semibold">{detectionName(detection)}</h3>
                        <p className="mt-1 text-sm text-muted">
                            {[info.part, info.severity, `Độ tin cậy ${confidence(detection)}`].filter(Boolean).join(" · ")}
                        </p>
                    </div>
                    <button type="button" onClick={() => dialog.current?.close()} className="hover-row theme-border rounded-md border px-3 py-1.5 text-sm">
                        Đóng
                    </button>
                </header>
                <div className="grid gap-5 md:grid-cols-2">
                    <div className="min-w-0 space-y-3">
                        <div className="subtle-bg theme-border max-h-[42dvh] overflow-auto rounded-lg border">
                            {crop ? (
                                <div className="relative" style={{ width: `${zoom * 100}%` }}>
                                    {/* eslint-disable-next-line @next/next/no-img-element -- Ảnh Base64 từ AI hoặc canvas phía trình duyệt. */}
                                    <img src={crop.src} alt="Vùng nhận diện phóng to" className="block h-auto w-full" />
                                    {showOutline && crop.box && (
                                        <span aria-hidden="true" className="pointer-events-none absolute rounded border-2 border-dashed border-sky-400" style={boxStyle(crop.box)} />
                                    )}
                                </div>
                            ) : (
                                <p role="status" className="p-4 text-sm text-muted">
                                    {crop === null ? "Không thể tải ảnh phóng to." : "Đang chuẩn bị ảnh phóng to…"}
                                </p>
                            )}
                        </div>
                        {crop && (
                            <div className="flex flex-wrap items-center gap-3 text-sm">
                                <label className="flex flex-wrap items-center gap-2">
                                    Phóng to {zoom.toFixed(1)}×
                                    <input type="range" min="1" max="3" step="0.1" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} />
                                </label>
                                {crop.box && (
                                    <button type="button" onClick={() => setShowOutline((value) => !value)} className="hover-row theme-border rounded-md border px-2.5 py-1">
                                        {showOutline ? "Ẩn khung" : "Hiện khung"}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                    {details.length > 0 ? (
                        <dl className="min-w-0 space-y-3">
                            {details.map(({ label, value }) => (
                                <div key={label} className="subtle-bg theme-border rounded-lg border px-3 py-2.5">
                                    <dt className="text-sm font-semibold">{label}</dt>
                                    <dd className="mt-1 break-words text-sm leading-relaxed text-muted">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    ) : <p className="text-sm text-muted">Kết quả này chưa có thông tin chi tiết.</p>}
                </div>
            </div>
        </dialog>
    );
}

export function InteractiveAiDetection({ prediction }: { prediction: ImageAnalysis }) {
    const [naturalSize, setNaturalSize] = useState<ImageSize | null>(null);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
    const src = jpegSource(prediction.bbox_image_base64);
    const size = naturalSize ?? { width: prediction.image_width ?? 0, height: prediction.image_height ?? 0 };
    const detections = prediction.detections ?? [];
    const selected = selectedIndex === null ? null : detections[selectedIndex];

    return (
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-8">
            <div className="subtle-bg theme-border grid place-items-center overflow-hidden rounded-lg border">
                <div className="relative w-full" style={{ maxWidth: size.height > 0 ? 384 * size.width / size.height : undefined }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- Dùng kích thước tự nhiên của JPEG để căn khung cho cả bản ghi cũ. */}
                    <img
                        src={src}
                        alt={`Ảnh đã phân tích từ ${prediction.device_id}`}
                        className="block h-auto w-full"
                        onLoad={({ currentTarget }) => setNaturalSize({ width: currentTarget.naturalWidth, height: currentTarget.naturalHeight })}
                    />
                    {detections.map((detection, index) => {
                        const box = detectionBox(detection, size);
                        if (!box) return null;
                        const label = `Vùng ${index + 1}: ${detectionName(detection)} (${confidence(detection)})`;
                        return (
                            <button
                                type="button"
                                key={index}
                                aria-label={label}
                                aria-haspopup="dialog"
                                title={label}
                                onClick={() => setSelectedIndex(index)}
                                className={`absolute cursor-zoom-in rounded border-2 hover:bg-white/20 focus-visible:z-10 focus-visible:bg-white/20 focus-visible:outline-2 focus-visible:outline-white ${detection.is_healthy ? "border-green-400" : "border-red-400"}`}
                                style={boxStyle(box)}
                            />
                        );
                    })}
                </div>
            </div>
            <div className="min-w-0 space-y-3">
                <p className="break-words font-mono text-xs text-muted">{prediction.device_id} · {prediction.timestamp}</p>
                <h3 className="text-xl font-semibold text-main">{ANALYSIS_STATUS[prediction.status]}</h3>
                <p className="text-sm leading-relaxed text-main">{prediction.message}</p>
                {detections.length > 0 && (
                    <>
                        <p className="text-xs text-muted">Chọn khung trên ảnh hoặc chọn một vùng bên dưới để xem chi tiết.</p>
                        <ul className="space-y-2">
                            {detections.map((detection, index) => (
                                <li key={index}>
                                    <button type="button" aria-haspopup="dialog" onClick={() => setSelectedIndex(index)}
                                        className="hover-row theme-border flex w-full items-center justify-between gap-3 rounded-md border px-3 py-2 text-left text-sm text-main">
                                        <span className="min-w-0 break-words font-medium">{index + 1}. {detectionName(detection)}</span>
                                        <span className="shrink-0 tabular-nums text-muted">{confidence(detection)}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </div>
            {selected && <DetectionDetails detection={selected} src={src} size={size} onClose={() => setSelectedIndex(null)} />}
        </div>
    );
}

//
// Created by HuyN on 2026/11/26.
// Description: Định nghĩa các kiểu dữ liệu TypeScript cho bản ghi cảm biến (SensorReading)
// và phản hồi đăng ký thiết bị từ Central Server.
//

export interface SensorReading {
    id?: string;
    device_id: string;
    timestamp: string; // Định dạng "yyyy/mm/dd hh:mm:ss" từ Go server
    metrics: Record<string, number>; // Map động: temperature, humidity, soil_moisture, light...
}

export interface RegisterDeviceResponse {
    device_id: string;
    token: string;
    message?: string;
}

export interface DiseaseInfo {
    display_name_vi?: string;
    part?: string;
    is_healthy?: boolean;
    severity?: string;
    cause?: string;
    symptoms?: string;
    recommendation?: string;
}

export interface ImageDetection {
    class_id: number;
    disease_name: string;
    confidence: number;
    is_healthy: boolean;
    bbox: number[] | null;
    bbox_norm?: number[];
    crop_image_base64?: string;
    crop_bbox_norm?: number[];
    disease_info?: DiseaseInfo;
}

export interface ImageAnalysis {
    image_id: string;
    device_id: string;
    timestamp: string;
    status: "DISEASE_DETECTED" | "HEALTHY" | "NO_OBJECT";
    message: string;
    diseases: string[];
    image_width?: number;
    image_height?: number;
    detections: ImageDetection[] | null;
    bbox_image_base64: string;
}

export type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

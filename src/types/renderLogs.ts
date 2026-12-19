export interface RenderLog {
    id: string;
    timestamp: string;
    message: string;
    level?: string;
    source?: string;
}

export type RenderLogEvent =
    | { type: "connected" | "heartbeat" }
    | { type: "log"; log: RenderLog }
    | { type: "error"; message: string; retryAfterMs?: number };

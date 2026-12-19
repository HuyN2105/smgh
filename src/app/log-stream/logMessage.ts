import type { RenderLog } from "@/types/renderLogs";

const token = /("(?:[^"\\]|\\.)*"|[^\s="]+)=("(?:[^"\\]|\\.)*"|[^\s"]+)(?:[ \t]+|$)/gy;

const escapeCharacters: Readonly<Record<string, string>> = {
    a: "\x07", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t", v: "\v", '"': '"', "\\": "\\",
};

function decodeValue(value: string) {
    if (!value.startsWith('"')) return value;
    return value.slice(1, -1).replace(/\\(x[\da-fA-F]{2}|u[\da-fA-F]{4}|U[\da-fA-F]{8}|.)/g, (sequence, escape: string) => {
        if (escape.length === 1) return escapeCharacters[escape] ?? sequence;
        const codePoint = Number.parseInt(escape.slice(1), 16);
        return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : sequence;
    });
}

// Central Server dùng slog TextHandler. Giữ nguyên log của Render nếu dòng
// không có đủ time, level và msg hoặc không đọc được toàn bộ cặp key=value.
export function parseLogMessage(message: string) {
    const input = message.trim();
    const fields = new Map<string, string>();
    token.lastIndex = 0;
    while (token.lastIndex < input.length) {
        const pair = token.exec(input);
        if (!pair) return null;
        fields.set(decodeValue(pair[1]), decodeValue(pair[2]));
    }
    const summary = fields.get("msg");
    if (!summary || !fields.has("time") || !fields.has("level")) return null;
    return { summary, fields };
}
type ParsedLog = ReturnType<typeof parseLogMessage>;

export interface LogGroup {
    oldestId: string;
    logs: [RenderLog, ...RenderLog[]];
    parsed: ParsedLog;
}

const occurrenceFields = new Set([
    "time", "request_id", "connection_id", "duration_ms", "ai_duration_ms", "response_bytes",
]);

function logSignature(log: RenderLog, parsed: ParsedLog) {
    if (!parsed) return JSON.stringify([log.source, log.level, log.message]);

    const fields = [...parsed.fields.keys()].filter((key) => !occurrenceFields.has(key)).sort();
    return JSON.stringify([log.source, fields.map((key) => [key, parsed.fields.get(key)])]);
}

// Input đã xếp từ mới đến cũ. Chỉ so với dòng liền trước để giữ đúng thứ tự sự kiện.
export function groupConsecutiveLogs(logs: readonly RenderLog[]): LogGroup[] {
    const groups: LogGroup[] = [];
    let current: LogGroup | undefined;
    let previousSignature: string | undefined;

    for (const log of logs) {
        const parsed = parseLogMessage(log.message);
        const signature = logSignature(log, parsed);
        if (current && previousSignature === signature) {
            current.logs.push(log);
            current.oldestId = log.id;
        } else {
            current = { oldestId: log.id, logs: [log], parsed };
            groups.push(current);
            previousSignature = signature;
        }
    }
    return groups;
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Terminal } from "lucide-react";
import { LogViewer } from "./LogViewer";

export const metadata: Metadata = {
    title: "Log Render | Central Dashboard",
    robots: { index: false, follow: false },
};

export default function LogStreamPage() {
    return (
        <main className="mx-auto min-h-screen max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
            <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-muted hover:underline">
                <ArrowLeft size={16} aria-hidden="true" /> Về dashboard
            </Link>
            <h1 className="mb-5 flex items-center gap-3 text-2xl font-semibold tracking-tight sm:text-3xl">
                <Terminal className="text-accent" size={28} aria-hidden="true" /> Log trực tiếp từ Render
            </h1>
            <LogViewer />
        </main>
    );
}

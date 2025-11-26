export interface Caption {
    id: string;
    text: string;
    start: number;
    end: number;
    confidence?: number;
}

export type CaptionStyle = "bottom-centered" | "karaoke" | "top-bar";

export interface RenderJob {
    videoUrl: string;
    captions: Caption[];
    style: CaptionStyle;
}

export interface JobStatus {
    id: string;
    status: "pending" | "processing" | "completed" | "failed";
    progress: number;
    message?: string;
    videoUrl?: string;
    error?: string;
    createdAt: Date;
    completedAt?: Date;
}

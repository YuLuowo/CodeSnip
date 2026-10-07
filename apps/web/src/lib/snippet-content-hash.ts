import { createHash } from "crypto";

type SnippetContentInput = {
    title: string;
    desc: string;
    language: string;
    tags: string[];
    code: string;
    isAiDoc?: boolean;
    aiDocType?: string;
};

export function computeSnippetContentHash(snippet: SnippetContentInput): string {
    const normalized = JSON.stringify({
        title: snippet.title,
        desc: snippet.desc,
        language: snippet.language,
        tags: [...snippet.tags].sort(),
        code: snippet.code,
        isAiDoc: snippet.isAiDoc ?? false,
        aiDocType: snippet.aiDocType ?? "",
    });

    return createHash("sha256").update(normalized).digest("hex");
}

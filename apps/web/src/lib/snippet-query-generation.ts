import { ISnippet } from "@codesnip/db";
import { generateAssistantReply } from "./gemini";

const SNIPPET_QUERY_SOURCE = "gemini-3.1-flash-lite";
const MIN_QUERIES = 3;
const MAX_QUERIES = 5;

function buildPrompt(snippet: ISnippet): string {
    return `
You are generating search queries for a code snippet search engine.

Given the snippet information below, write ${MIN_QUERIES} to ${MAX_QUERIES} different English search queries
that a developer might type to find this exact snippet. Vary the phrasing: some queries can be
keyword-style, some can be natural-language questions, some can describe the use case.

Only generate search queries that can be supported
by the provided snippet title, description, tags,
language, and code.

Do not invent features, libraries, APIs,
error messages, or behavior that are not present
in the snippet.

Respond ONLY with a JSON array of strings, e.g. ["query one", "query two"]. Do not include
any explanation or markdown formatting.

Title: ${snippet.title}
Description: ${snippet.desc}
Language: ${snippet.language}
Tags: ${snippet.tags.join(", ")}
Code:
${snippet.code.slice(0, 1500)}
`.trim();
}

function parseQueries(raw: string): string[] {
    let parsed: unknown;

    try {
        parsed = JSON.parse(raw);
    } catch {
        return [];
    }

    if (!Array.isArray(parsed)) return [];

    const queries = parsed
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter((item) => item.length > 0);

    return Array.from(new Set(queries)).slice(0, MAX_QUERIES);
}

export async function generateQueriesForSnippet(snippet: ISnippet): Promise<string[]> {
    const prompt = buildPrompt(snippet);
    const raw = await generateAssistantReply(prompt, { json: true });

    return parseQueries(raw);
}

export { SNIPPET_QUERY_SOURCE };

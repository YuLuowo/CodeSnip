import { NextRequest, NextResponse } from "next/server";
import { connectDB, Snippet, SnippetQuery, ISnippet } from "@codesnip/db";
import { verifyInternalRequest, verifyCronRequest } from "@/lib/internal-auth";
import { generateQueriesForSnippet, SNIPPET_QUERY_SOURCE } from "@/lib/snippet-query-generation";
import { computeSnippetContentHash } from "@/lib/snippet-content-hash";

async function ensureContentHash(snippet: ISnippet): Promise<string> {
    if (snippet.contentHash) return snippet.contentHash;

    const hash = computeSnippetContentHash({
        title: snippet.title,
        desc: snippet.desc,
        language: snippet.language,
        tags: snippet.tags,
        code: snippet.code,
        isAiDoc: snippet.isAiDoc,
        aiDocType: snippet.aiDocType,
    });

    await Snippet.updateOne({ _id: snippet._id }, { contentHash: hash });
    snippet.contentHash = hash;

    return hash;
}

const DEFAULT_BATCH_SIZE = 15;

export async function GET(req: NextRequest) {
    if (!verifyCronRequest(req)) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    return runSnippetQueryWorker(req);
}

export async function POST(req: NextRequest) {
    if (!verifyInternalRequest(req)) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    return runSnippetQueryWorker(req);
}

async function runSnippetQueryWorker(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const rawBatchSize = parseInt(searchParams.get("batchSize") ?? "", 10);
    const batchSize = Number.isNaN(rawBatchSize)
        ? DEFAULT_BATCH_SIZE
        : Math.min(Math.max(rawBatchSize, 1), 50);

    try {
        await connectDB();

        const baseFilter = { isPublic: true, isAiDoc: false };

        const existingSnippetIds = await SnippetQuery.distinct("snippet");
        const newSnippets = await Snippet.find({
            ...baseFilter,
            _id: { $nin: existingSnippetIds },
        })
            .select("title desc language tags code contentHash")
            .sort({ createdAt: -1 });

        const currentHashBySnippetId = new Map(
            (
                await Snippet.find({ ...baseFilter, _id: { $in: existingSnippetIds } }).select(
                    "title desc language tags code contentHash"
                )
            ).map((snippet) => [snippet.id, snippet])
        );

        const latestHashPerSnippet = await SnippetQuery.aggregate([
            { $match: { snippet: { $in: existingSnippetIds } } },
            { $sort: { createdAt: -1 } },
            {
                $group: {
                    _id: "$snippet",
                    snippetContentHash: { $first: "$snippetContentHash" },
                },
            },
        ]);

        const staleSnippets = latestHashPerSnippet
            .map(({ _id, snippetContentHash }) => {
                const snippet = currentHashBySnippetId.get(_id.toString());
                if (!snippet) return null;
                if (snippet.contentHash && snippet.contentHash === snippetContentHash) return null;
                return snippet;
            })
            .filter((snippet): snippet is NonNullable<typeof snippet> => snippet !== null);

        const pendingSnippets = [...newSnippets, ...staleSnippets].slice(0, batchSize);
        const totalPending = newSnippets.length + staleSnippets.length;

        const results = {
            processed: 0,
            created: 0,
            failed: [] as string[],
        };

        for (const snippet of pendingSnippets) {
            results.processed += 1;

            try {
                await ensureContentHash(snippet);
                const queries = await generateQueriesForSnippet(snippet);

                if (!queries.length) {
                    results.failed.push(snippet.id);
                    continue;
                }

                await SnippetQuery.deleteMany({ snippet: snippet._id });

                await SnippetQuery.insertMany(
                    queries.map((query) => ({
                        snippet: snippet._id,
                        query,
                        language: snippet.language,
                        tags: snippet.tags,
                        source: SNIPPET_QUERY_SOURCE,
                        snippetContentHash: snippet.contentHash,
                    }))
                );

                results.created += queries.length;
            } catch (error) {
                console.error(`Failed to generate queries for snippet ${snippet.id}:`, error);
                results.failed.push(snippet.id);
            }
        }

        return NextResponse.json({
            totalPending,
            remaining: Math.max(totalPending - results.processed, 0),
            ...results,
        });
    } catch (error) {
        console.error("Error generating snippet queries:", error);
        return NextResponse.json({ message: "Failed to generate snippet queries" }, { status: 500 });
    }
}

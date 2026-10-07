import { NextResponse } from "next/server";
import { connectDB, Snippet, SnippetQuery } from "@codesnip/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createEmbedding } from "@/lib/embedding";
import { computeSnippetContentHash } from "@/lib/snippet-content-hash";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
    try {
        await connectDB();
        const session = await getServerSession(authOptions);
        const { id } = await context.params;
        const snippet = await Snippet.findById(id)
            .select("-embedding")
            .populate("author", "name username email");
        if (!snippet?.isPublic && snippet?.author.toString() !== session?.user?.id) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }
        if (!snippet) return NextResponse.json({ message: "Snippet not found" }, { status: 404 });
        return NextResponse.json(snippet, { status: 200 });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ message: "Failed to fetch snippet" }, { status: 500 });
    }
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
    try {
        await connectDB();
        const session = await getServerSession(authOptions);
        const { id } = await context.params;

        if (!session?.user?.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const snippet = await Snippet.findById(id);
        if (!snippet) return NextResponse.json({ message: "Snippet not found" }, { status: 404 });
        if (snippet.author.toString() !== session.user.id) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        const { title, desc, code, tags, isPublic, isAiDoc, aiDocType } = await request.json();

        const embeddingText = isAiDoc
            ? `Title: ${title}\nDescription: ${desc}\nType: ${aiDocType}\nTags: ${tags.join(", ")}\nContent: ${code.slice(0, 1500)}`
            : `Title: ${title}\nDescription: ${desc}\nLanguage: ${snippet.language}\nTags: ${tags.join(", ")}\nCode: ${code.slice(0, 1000)}`;

        const embedding = await createEmbedding(embeddingText);
        const contentHash = computeSnippetContentHash({
            title,
            desc,
            language: snippet.language,
            tags,
            code,
            isAiDoc,
            aiDocType,
        });

        const updated = await Snippet.findByIdAndUpdate(
            id,
            { title, desc, code, tags, isPublic, isAiDoc, aiDocType, embedding, contentHash },
            { new: true }
        );

        return NextResponse.json(updated, { status: 200 });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ message: "Failed to update snippet" }, { status: 500 });
    }
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
    try {
        await connectDB();
        const session = await getServerSession(authOptions);
        const { id } = await context.params;
        if (!session?.user?.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const snippet = await Snippet.findById(id);
        if (!snippet) return NextResponse.json({ message: "Snippet not found" }, { status: 404 });

        if (snippet.author.toString() !== session.user.id) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        await Snippet.findByIdAndDelete(id);
        await SnippetQuery.deleteMany({ snippet: id });
        return NextResponse.json({ message: "Snippet deleted" }, { status: 200 });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ message: "Failed to delete snippet" }, { status: 500 });
    }
}

import mongoose, { Schema, Document, Model, Types } from "mongoose";
import { ISnippet } from "./Snippet";

export interface ISnippetQuery extends Document {
    snippet: Types.ObjectId | ISnippet;
    query: string;
    language: string;
    tags: string[];
    source: string;
    snippetContentHash: string;
    createdAt: Date;
}

const SnippetQuerySchema = new Schema<ISnippetQuery>({
    snippet: { type: Schema.Types.ObjectId, ref: "Snippet", required: true },
    query: { type: String, required: true },
    language: { type: String, default: "" },
    tags: { type: [String], default: [] },
    source: { type: String, required: true },
    snippetContentHash: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
});

SnippetQuerySchema.index({ snippet: 1 });

const SnippetQuery: Model<ISnippetQuery> =
    mongoose.models.SnippetQuery || mongoose.model<ISnippetQuery>("SnippetQuery", SnippetQuerySchema);
export default SnippetQuery;

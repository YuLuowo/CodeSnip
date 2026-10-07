import mongoose, { Schema, Document, Model, Types } from "mongoose";
import { IUser } from "./User";

export interface ISnippet extends Document {
    title: string;
    desc: string;
    language: string;
    code: string;
    tags: string[];
    isPublic: boolean;
    author: Types.ObjectId | IUser;
    likes: Types.ObjectId[];
    likesCount: number;
    commentsCount: number;
    embedding: number[];
    contentHash: string;
    isAiDoc: boolean;
    aiDocType: string;
    createdAt: Date;
    updatedAt: Date;
}

const SnippetSchema = new Schema<ISnippet>({
    title: { type: String, required: true },
    desc: { type: String, default: "" },
    language: { type: String, required: true },
    code: { type: String, required: true },
    tags: { type: [String], default: [] },
    isPublic: { type: Boolean, default: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    likes: { type: [{ type: Schema.Types.ObjectId, ref: "User" }], default: [] },
    likesCount: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },
    embedding: { type: [Number], required: true },
    contentHash: { type: String, default: "" },
    isAiDoc: { type: Boolean, default: false },
    aiDocType: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
}, { timestamps: true });

SnippetSchema.index({ author: 1, isPublic: 1, createdAt: -1 });

const Snippet: Model<ISnippet> = mongoose.models.Snippet || mongoose.model<ISnippet>("Snippet", SnippetSchema);
export default Snippet;

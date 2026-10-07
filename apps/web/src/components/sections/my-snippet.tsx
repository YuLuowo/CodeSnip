"use client";

import { useEffect, useState } from "react";
import SnippetFilter from "@/components/custom/snippet/filter";
import { useSession } from "next-auth/react";
import { getLanguageLabel } from "@/configs/maps";
import { FolderCode, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";
import {
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from "@/components/ui/empty"
import { useTranslations } from "use-intl";
import SnippetCard from "@/components/custom/snippet/card";
import { ISnippetClient } from "@/configs/types";
import SnippetCardSkeleton from "@/components/custom/snippet/card-skeleton";

export function MySnippet() {
    const {data: session} = useSession();
    const [snippets, setSnippets] = useState<ISnippetClient[]>([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        title: "",
        language: "",
        tags: [] as string[],
    });

    const [pagination, setPagination] = useState({
        page: 1,
        totalPages: 1,
    });

    const t = useTranslations("MySnippets");
    const tTags = useTranslations("SnippetTags");

    const handleSearch = (newFilters: typeof filters) => {
        setFilters(newFilters);
        setPagination((prev) => ({ ...prev, page: 1 }));
    };

    const changePage = (page: number) => {
        setPagination((prev) => ({ ...prev, page }));
    };

    useEffect(() => {
        const fetchSnippets = async () => {
            if (!session?.user?.id) return;

            setLoading(true);

            try {
                const params = new URLSearchParams();
                params.set("scope", "me");
                params.set("page", String(pagination.page));

                if (filters.title.trim()) {
                    params.set("q", filters.title.trim());
                }

                if (filters.language) {
                    params.set("language", filters.language);
                }

                filters.tags.forEach((tag) => params.append("tag", tag));

                const res = await fetch(`/api/snippets?${params.toString()}`);
                if (!res.ok) throw new Error("Failed to fetch snippets");

                const data = await res.json();

                if (data.pagination.totalPages > 0 && data.pagination.page > data.pagination.totalPages) {
                    setPagination((prev) => ({ ...prev, page: data.pagination.totalPages }));
                    return;
                }

                setSnippets(data.data);
                setPagination(data.pagination);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchSnippets();
    }, [session, filters, pagination.page]);

    return (
        <section>
            <SnippetFilter onSearch={handleSearch}/>
            <div className="flex justify-between mt-6 mb-3">
                <h3 className="text-2xl font-semibold">{t("title")}</h3>
                <Link href="/snippets/create">
                    <Button variant="outline" className="cursor-pointer">
                        <Plus/>
                        {t("create")}
                    </Button>
                </Link>
            </div>
            <Separator/>
            <div className="w-full max-w-5xl grid items-center my-4 gap-4">
                {loading ? (
                    <div className="grid gap-4">
                        {Array.from({ length: 10 }).map((_, index) => (
                            <SnippetCardSkeleton
                                key={index}
                            />
                        ))}
                    </div>
                ) : snippets.length === 0 ? (
                    pagination.page > 1 ? (
                        <p className="text-muted-foreground">
                            {t("no_snip")}
                            {filters.title && ` ${t("for")} "${filters.title}"`}
                            {filters.language && ` ${t("in")} ${getLanguageLabel(filters.language)}`}
                            {filters.tags.length > 0 &&
                                ` ${t("with_tags")} ${filters.tags
                                    .map((tag) => tTags(`tags.${tag}`))
                                    .join(", ")}`
                            }
                            .
                        </p>
                    ) : (
                        <Empty>
                            <EmptyHeader>
                                <EmptyMedia variant="icon">
                                    <FolderCode/>
                                </EmptyMedia>
                                <EmptyTitle>{t("empty_snip.title")}</EmptyTitle>
                                <EmptyDescription>
                                    {t("empty_snip.desc")}
                                </EmptyDescription>
                            </EmptyHeader>
                            <EmptyContent>
                                <Link href="/snippets/create">
                                    <Button size="sm" className="hover:cursor-pointer">{t("empty_snip.create")}</Button>
                                </Link>
                            </EmptyContent>
                        </Empty>
                    )
                ) : (
                    <>
                        {snippets.map((snippet) => {
                            return (
                                <SnippetCard key={String(snippet._id)} snippet={snippet} userId={session?.user?.id}></SnippetCard>
                            );
                        })}

                        <div className="flex items-center justify-center gap-3 pt-6">
                            <Button
                                variant="outline"
                                disabled={pagination.page <= 1}
                                onClick={() => changePage(pagination.page - 1)}
                            >
                                {t("prev")}
                            </Button>

                            <span className="text-sm text-muted-foreground">
                                {pagination.page} / {pagination.totalPages}
                            </span>

                            <Button
                                variant="outline"
                                disabled={pagination.page >= pagination.totalPages}
                                onClick={() => changePage(pagination.page + 1)}
                            >
                                {t("next")}
                            </Button>
                        </div>
                    </>
                )}
            </div>
        </section>
    )
}

import Link from "next/link";
import { getTranslations } from "next-intl/server";

const GITHUB_REPO_URL = "https://github.com/YuLuowo/CodeSnip";
const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID ?? "1550780666155630714";
const DISCORD_INVITE_URL = `https://discord.com/oauth2/authorize?client_id=${DISCORD_CLIENT_ID}&permissions=0&scope=bot%20applications.commands`;

interface MenuItem {
    title: string;
    links: {
        text: string;
        url: string;
    }[];
}

interface FooterProps {
    tagline?: string;
    menuItems?: MenuItem[];
    copyright?: string;
}

const Footer = async ({
                          tagline,
                          menuItems,
                          copyright,
                      }: FooterProps) => {

    const t = await getTranslations("Footer");
    const tProduct = await getTranslations("Footer.product");
    const tResources = await getTranslations("Footer.resources");
    const tSocial = await getTranslations("Footer.social");

    tagline ??= t("desc");

    menuItems ??= [
        {
            title: tProduct("title"),
            links: [
                { text: tProduct("explore"), url: "/search?page=1&sort=popular" },
                { text: tProduct("create"), url: "/snippets/create" },
                { text: tProduct("my_snippet"), url: "/snippets" },
                { text: tProduct("docs"), url: `${GITHUB_REPO_URL}#readme` },
            ],
        },
        {
            title: tResources("title"),
            links: [
                { text: tResources("ai_resources"), url: "/ai-resources" },
                { text: tResources("assistant"), url: "/assistant" },
                { text: tResources("categories"), url: "/categories" },
            ],
        },
        {
            title: tSocial("title"),
            links: [
                { text: tSocial("github"), url: GITHUB_REPO_URL },
                { text: tSocial("discord"), url: DISCORD_INVITE_URL },
            ],
        },
    ];

    copyright ??= `© ${new Date().getFullYear()} CodeSnip. ${t("copyright")}`;

    return (
        <section className="flex flex-col items-center p-8 border-t">
            <div className="container">
                <footer>
                    <div className="grid grid-cols-2 gap-8 lg:grid-cols-5">
                        <div className="col-span-2 mb-8 lg:mb-0">
                            <h2 className="text-2xl font-bold">{t("title")}</h2>
                            <p className="mt-4 font-semibold">{tagline}</p>
                        </div>

                        {menuItems.map((section, sectionIdx) => (
                            <div key={sectionIdx}>
                                <h3 className="mb-4 font-bold">{section.title}</h3>
                                <ul className="text-muted-foreground space-y-4">
                                    {section.links.map((link, linkIdx) => {
                                        const isExternal = link.url.startsWith("http");
                                        return (
                                            <li key={linkIdx} className="hover:text-primary font-medium">
                                                {isExternal ? (
                                                    <a href={link.url} target="_blank" rel="noopener noreferrer">
                                                        {link.text}
                                                    </a>
                                                ) : (
                                                    <Link href={link.url}>{link.text}</Link>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ))}
                    </div>

                    <div className="text-muted-foreground mt-24 flex justify-center gap-4 border-t pt-8 font-medium">
                        <p>{copyright}</p>
                    </div>
                </footer>
            </div>
        </section>
    );
};

export { Footer };
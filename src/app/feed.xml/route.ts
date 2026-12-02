import { getAllArticles, getArticleBySlug } from "@/lib/articles";
import { getSiteUrl } from "@/lib/site-url";

export const revalidate = 300;

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function escapeCdata(value: string): string {
  return value.replaceAll("]]>", "]]]]><![CDATA[>");
}

function formatInlineMarkdown(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );
}

function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      blocks.push("</ul>");
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }

    if (line.startsWith("### ")) {
      closeList();
      blocks.push(`<h3>${formatInlineMarkdown(line.slice(4))}</h3>`);
      continue;
    }

    if (line.startsWith("## ")) {
      closeList();
      blocks.push(`<h2>${formatInlineMarkdown(line.slice(3))}</h2>`);
      continue;
    }

    if (line.startsWith("# ")) {
      closeList();
      blocks.push(`<h2>${formatInlineMarkdown(line.slice(2))}</h2>`);
      continue;
    }

    if (line.startsWith("> ")) {
      closeList();
      blocks.push(
        `<blockquote><p>${formatInlineMarkdown(line.slice(2))}</p></blockquote>`
      );
      continue;
    }

    if (line.startsWith("- ") || line.startsWith("* ")) {
      if (!inList) {
        blocks.push("<ul>");
        inList = true;
      }
      blocks.push(`<li>${formatInlineMarkdown(line.slice(2))}</li>`);
      continue;
    }

    if (line === "---") {
      closeList();
      blocks.push("<hr />");
      continue;
    }

    closeList();
    blocks.push(`<p>${formatInlineMarkdown(line)}</p>`);
  }

  closeList();
  return blocks.join("\n");
}

export async function GET(request: Request) {
  const baseUrl = getSiteUrl();
  const { searchParams } = new URL(request.url);
  const excludeSubstack = searchParams.get("exclude") === "substack";
  const afterRaw = searchParams.get("after")?.trim() ?? "";

  let afterTs: number | null = null;
  if (afterRaw) {
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(afterRaw)
      ? `${afterRaw}T23:59:59-03:00`
      : afterRaw;
    const parsed = new Date(normalized).getTime();
    if (Number.isFinite(parsed)) {
      afterTs = parsed;
    }
  }

  const allArticles = await getAllArticles();
  const filteredArticles = allArticles.filter((article) => {
    if (excludeSubstack && article.slug.startsWith("substack-")) {
      return false;
    }
    if (afterTs !== null) {
      const articleTs = new Date(article.publishedAt).getTime();
      if (!Number.isFinite(articleTs) || articleTs <= afterTs) {
        return false;
      }
    }
    return true;
  });

  const itemsXml: string[] = [];

  for (const meta of filteredArticles) {
    const full = await getArticleBySlug(meta.slug);
    const articleUrl = `${baseUrl}/artigos/${meta.slug}`;
    const coverUrl = meta.coverImage.startsWith("http")
      ? meta.coverImage
      : `${baseUrl}${meta.coverImage}`;
    const pubDate = new Date(meta.publishedAt).toUTCString();

    const bodyHtml = full ? markdownToHtml(full.content) : `<p>${meta.excerpt}</p>`;
    const fullHtml = `<figure><img src="${escapeXml(coverUrl)}" alt="${escapeXml(meta.title)}" /></figure>
${bodyHtml}
<hr />
<p><em>Publicado originalmente em <a href="${articleUrl}">Homem Abusado</a>. Acesse também o <a href="${baseUrl}/haroldo">H.Aroldo</a> e o <a href="${baseUrl}/termometro">Termômetro de Sinais</a> gratuitamente.</em></p>`;

    itemsXml.push(`    <item>
      <title><![CDATA[${escapeCdata(meta.title)}]]></title>
      <link>${escapeXml(articleUrl)}</link>
      <guid isPermaLink="true">${escapeXml(articleUrl)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <dc:creator><![CDATA[${escapeCdata(meta.author)}]]></dc:creator>
      <category><![CDATA[${escapeCdata(meta.category)}]]></category>
      <description><![CDATA[${escapeCdata(meta.excerpt)}]]></description>
      <enclosure url="${escapeXml(coverUrl)}" length="0" type="image/png" />
      <media:content url="${escapeXml(coverUrl)}" medium="image" type="image/png" />
      <content:encoded><![CDATA[${escapeCdata(fullHtml)}]]></content:encoded>
    </item>`);
  }

  const selfParams = new URLSearchParams();
  if (excludeSubstack) selfParams.set("exclude", "substack");
  if (afterRaw && afterTs !== null) selfParams.set("after", afterRaw);
  const selfQuery = selfParams.toString();
  const selfUrl = selfQuery
    ? `${baseUrl}/feed.xml?${selfQuery}`
    : `${baseUrl}/feed.xml`;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Homem Abusado</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>Informação clara, acolhimento sigiloso e guias práticos para homens que vivem ou viveram relacionamentos abusivos.</description>
    <language>pt-BR</language>
    <lastBuildDate>${escapeXml(new Date().toUTCString())}</lastBuildDate>
    <atom:link href="${escapeXml(selfUrl)}" rel="self" type="application/rss+xml" />
${itemsXml.join("\n")}
  </channel>
</rss>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}

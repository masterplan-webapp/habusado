import crypto from "node:crypto";
import { sendEmailSafe } from "@/lib/resend";
import { getSiteUrl } from "@/lib/site-url";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import {
  renderEmailArticleCard,
  renderEmailButton,
  renderEmailLayout,
} from "@/lib/email-template";
import type { ArticleMeta } from "@/lib/types";

export interface NewsletterArticleSummary {
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  readTime?: string;
}

function getUnsubscribeSecret(): string {
  return (
    process.env.CRON_SECRET?.trim() ||
    process.env.ADMIN_PASSWORD?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "homem-abusado-unsubscribe-fallback"
  );
}

export function createUnsubscribeToken(email: string): string {
  const normalized = email.trim().toLowerCase();
  return crypto
    .createHmac("sha256", getUnsubscribeSecret())
    .update(`unsubscribe:${normalized}`, "utf8")
    .digest("hex");
}

export function verifyUnsubscribeToken(email: string, token: string): boolean {
  const expected = createUnsubscribeToken(email);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(token.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function buildUnsubscribeUrl(email: string): string {
  const baseUrl = getSiteUrl();
  const normalized = email.trim().toLowerCase();
  const token = createUnsubscribeToken(normalized);
  return `${baseUrl}/api/newsletter/unsubscribe?email=${encodeURIComponent(
    normalized
  )}&token=${encodeURIComponent(token)}`;
}

export function buildWelcomeDigestHtml(
  articles: ArticleMeta[],
  recipientEmail: string
): string {
  const baseUrl = getSiteUrl();
  const unsubscribeUrl = buildUnsubscribeUrl(recipientEmail);
  const recentArticles = articles.slice(0, 5);

  const articlesHtml = recentArticles
    .map((article) =>
      renderEmailArticleCard({
        title: article.title,
        href: `${baseUrl}/artigos/${article.slug}`,
        excerpt: article.excerpt,
        category: article.category,
        readTime: article.readTime,
      })
    )
    .join("");

  const supportCalloutHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 22px 0 6px 0; background-color: #021729; border: 1px solid #1E3A52; border-radius: 10px;">
      <tr>
        <td style="padding: 18px 20px;">
          <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 600; color: #FFFFFF;">
            Ferramentas gratuitas e sigilosas
          </p>
          <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #CBD5E1;">
            Se precisar organizar seus pensamentos hoje, você pode conversar em modo efêmero com o H.Aroldo ou responder ao Termômetro de Sinais.
          </p>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td style="padding: 0 10px 8px 0;">
                ${renderEmailButton({
                  href: `${baseUrl}/haroldo`,
                  label: "Conversar com o H.Aroldo",
                  variant: "primary",
                })}
              </td>
              <td style="padding: 0 0 8px 0;">
                ${renderEmailButton({
                  href: `${baseUrl}/termometro`,
                  label: "Termômetro de Sinais",
                  variant: "secondary",
                })}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;

  return renderEmailLayout({
    preheader:
      "Inscrição confirmada. Veja os artigos mais recentes do portal Homem Abusado.",
    eyebrow: "Newsletter",
    title: "Inscrição confirmada",
    intro:
      "Olá. Seu e-mail foi cadastrado de forma discreta. Toda terça-feira às 10h (horário de Brasília), enviamos o novo artigo publicado no portal. Para começar, reunimos abaixo os textos mais recentes:",
    bodyHtml: `${articlesHtml}${supportCalloutHtml}`,
    unsubscribeUrl,
    footerNote: `Este e-mail foi enviado porque você se inscreveu em ${baseUrl}.`,
  });
}

export function buildWeeklyArticleEmailHtml(
  article: NewsletterArticleSummary,
  recipientEmail: string
): string {
  const baseUrl = getSiteUrl();
  const articleUrl = `${baseUrl}/artigos/${article.slug}`;
  const unsubscribeUrl = buildUnsubscribeUrl(recipientEmail);

  const articleCardHtml = renderEmailArticleCard({
    title: article.title,
    href: articleUrl,
    excerpt: article.excerpt,
    category: article.category,
    readTime: article.readTime,
  });

  const haroldoNoteHtml = `
    <p style="margin: 6px 0 0 0; font-size: 14px; line-height: 1.65; color: #CBD5E1;">
      Se este tema mexeu com algo que você está vivendo agora, o <a href="${baseUrl}/haroldo" target="_blank" rel="noopener noreferrer" style="color: #2DD4BF; font-weight: 600; text-decoration: underline;">H.Aroldo</a> oferece escuta sigilosa e gratuita a qualquer hora.
    </p>
  `;

  return renderEmailLayout({
    preheader: article.excerpt,
    eyebrow: "Edição semanal",
    title: article.title,
    intro:
      "O artigo desta terça-feira já está no ar. Leia com calma no seu ritmo.",
    bodyHtml: `${articleCardHtml}${haroldoNoteHtml}`,
    primaryCta: {
      href: articleUrl,
      label: "Ler artigo completo no site",
    },
    secondaryCta: {
      href: `${baseUrl}/artigos`,
      label: "Ver todos os artigos",
    },
    unsubscribeUrl,
    footerNote:
      "Você recebeu esta edição porque assinou a newsletter do Homem Abusado.",
  });
}

export async function sendWeeklyNewsletterToSubscribers(
  articles: NewsletterArticleSummary[]
): Promise<{
  totalSubscribers: number;
  sentCount: number;
  failedCount: number;
}> {
  const supabase = getSupabaseAdminClient();
  if (!supabase || articles.length === 0) {
    return { totalSubscribers: 0, sentCount: 0, failedCount: 0 };
  }

  const { data: subscribers, error } = await supabase
    .from("subscribers")
    .select("email")
    .eq("active", true);

  if (error || !subscribers || subscribers.length === 0) {
    return { totalSubscribers: 0, sentCount: 0, failedCount: 0 };
  }

  const primaryArticle = articles[0];
  let sentCount = 0;
  let failedCount = 0;

  for (const row of subscribers) {
    const email = typeof row.email === "string" ? row.email.trim() : "";
    if (!email) continue;

    const result = await sendEmailSafe({
      to: email,
      subject: `Novo artigo: ${primaryArticle.title}`,
      html: buildWeeklyArticleEmailHtml(primaryArticle, email),
    });

    if (result.sent) {
      sentCount += 1;
    } else if (!result.skipped) {
      failedCount += 1;
    }
  }

  return {
    totalSubscribers: subscribers.length,
    sentCount,
    failedCount,
  };
}

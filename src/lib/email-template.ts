import { getSiteUrl } from "@/lib/site-url";

const FONT_STACK =
  "'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export function escapeEmailHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderEmailButton(options: {
  href: string;
  label: string;
  variant?: "primary" | "secondary";
}): string {
  const variant = options.variant ?? "primary";
  const safeHref = escapeEmailHtml(options.href);
  const safeLabel = escapeEmailHtml(options.label);

  const isPrimary = variant === "primary";
  const bgColor = isPrimary ? "#015E57" : "#021729";
  const borderStyle = isPrimary ? "1px solid #015E57" : "1px solid #015E57";
  const textColor = isPrimary ? "#FFFFFF" : "#2DD4BF";

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse: separate;">
      <tr>
        <td align="center" bgcolor="${bgColor}" style="background-color: ${bgColor}; border: ${borderStyle}; border-radius: 8px;">
          <a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 12px 22px; font-family: ${FONT_STACK}; font-size: 14px; font-weight: 600; line-height: 1.2; color: ${textColor}; text-decoration: none; border-radius: 8px;">
            ${safeLabel}
          </a>
        </td>
      </tr>
    </table>
  `;
}

export function renderEmailKeyValueBox(
  rows: Array<{ label: string; value: string }>
): string {
  if (rows.length === 0) return "";

  const rowsHtml = rows
    .map((row, index) => {
      const borderTop =
        index === 0 ? "" : "border-top: 1px solid #1E3A52; padding-top: 10px;";
      const paddingBottom =
        index === rows.length - 1 ? "padding-bottom: 0;" : "padding-bottom: 10px;";

      return `
        <tr>
          <td style="${borderTop} ${paddingBottom} font-family: ${FONT_STACK}; font-size: 13px; line-height: 1.55;">
            <span style="display: block; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #94A3B8; margin-bottom: 2px;">
              ${escapeEmailHtml(row.label)}
            </span>
            <span style="color: #FFFFFF; font-size: 14px; font-weight: 500;">
              ${escapeEmailHtml(row.value)}
            </span>
          </td>
        </tr>
      `;
    })
    .join("");

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 18px 0; background-color: #021729; border: 1px solid #1E3A52; border-radius: 10px;">
      <tr>
        <td style="padding: 16px 18px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            ${rowsHtml}
          </table>
        </td>
      </tr>
    </table>
  `;
}

export function renderEmailQuoteBox(label: string, text: string): string {
  const safeText = escapeEmailHtml(text).replaceAll("\n", "<br />");

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 18px 0; background-color: #021729; border: 1px solid #1E3A52; border-left: 3px solid #015E57; border-radius: 10px;">
      <tr>
        <td style="padding: 16px 18px; font-family: ${FONT_STACK};">
          <p style="margin: 0 0 8px 0; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #2DD4BF;">
            ${escapeEmailHtml(label)}
          </p>
          <p style="margin: 0; font-size: 14px; line-height: 1.65; color: #CBD5E1;">
            ${safeText}
          </p>
        </td>
      </tr>
    </table>
  `;
}

export function renderEmailArticleCard(article: {
  title: string;
  href: string;
  excerpt: string;
  category: string;
  readTime?: string;
}): string {
  const safeHref = escapeEmailHtml(article.href);
  const metaText = article.readTime
    ? `${escapeEmailHtml(article.category)} | ${escapeEmailHtml(article.readTime)}`
    : escapeEmailHtml(article.category);

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 16px 0; background-color: #021729; border: 1px solid #1E3A52; border-radius: 10px;">
      <tr>
        <td style="padding: 18px 20px; font-family: ${FONT_STACK};">
          <p style="margin: 0 0 8px 0; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #2DD4BF;">
            ${metaText}
          </p>
          <h3 style="margin: 0 0 8px 0; font-size: 17px; font-weight: 600; line-height: 1.35; color: #FFFFFF;">
            <a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="color: #FFFFFF; text-decoration: none;">
              ${escapeEmailHtml(article.title)}
            </a>
          </h3>
          <p style="margin: 0 0 14px 0; font-size: 14px; line-height: 1.65; color: #CBD5E1;">
            ${escapeEmailHtml(article.excerpt)}
          </p>
          <a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="font-size: 13px; font-weight: 600; color: #2DD4BF; text-decoration: underline;">
            Ler artigo completo
          </a>
        </td>
      </tr>
    </table>
  `;
}

export function renderEmailLayout(options: {
  preheader: string;
  eyebrow?: string;
  title: string;
  intro?: string;
  bodyHtml: string;
  primaryCta?: { href: string; label: string };
  secondaryCta?: { href: string; label: string };
  unsubscribeUrl?: string;
  footerNote?: string;
}): string {
  const siteUrl = getSiteUrl();
  const safeSiteUrl = escapeEmailHtml(siteUrl);
  const safePreheader = escapeEmailHtml(options.preheader);

  const eyebrowHtml = options.eyebrow
    ? `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 14px 0;">
        <tr>
          <td style="background-color: #0B3A3A; border: 1px solid #015E57; border-radius: 999px; padding: 4px 12px; font-family: ${FONT_STACK}; font-size: 11px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #2DD4BF;">
            ${escapeEmailHtml(options.eyebrow)}
          </td>
        </tr>
      </table>
    `
    : "";

  const introHtml = options.intro
    ? `<p style="margin: 0 0 20px 0; font-family: ${FONT_STACK}; font-size: 15px; line-height: 1.65; color: #CBD5E1;">${escapeEmailHtml(options.intro)}</p>`
    : "";

  let ctaHtml = "";
  if (options.primaryCta || options.secondaryCta) {
    const primaryCell = options.primaryCta
      ? `<td style="padding: 0 12px 10px 0;">${renderEmailButton({
          href: options.primaryCta.href,
          label: options.primaryCta.label,
          variant: "primary",
        })}</td>`
      : "";
    const secondaryCell = options.secondaryCta
      ? `<td style="padding: 0 0 10px 0;">${renderEmailButton({
          href: options.secondaryCta.href,
          label: options.secondaryCta.label,
          variant: "secondary",
        })}</td>`
      : "";

    ctaHtml = `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 22px 0 8px 0;">
        <tr>
          ${primaryCell}
          ${secondaryCell}
        </tr>
      </table>
    `;
  }

  const footerNoteHtml = options.footerNote
    ? `<p style="margin: 0 0 10px 0; font-family: ${FONT_STACK}; font-size: 12px; line-height: 1.6; color: #94A3B8;">${escapeEmailHtml(options.footerNote)}</p>`
    : "";

  const unsubscribeHtml = options.unsubscribeUrl
    ? `<p style="margin: 0 0 12px 0; font-family: ${FONT_STACK}; font-size: 12px; line-height: 1.6; color: #94A3B8;">Se preferir não receber novas mensagens, clique em <a href="${escapeEmailHtml(options.unsubscribeUrl)}" target="_blank" rel="noopener noreferrer" style="color: #2DD4BF; text-decoration: underline;">cancelar inscrição</a>.</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="dark" />
  <meta name="supported-color-schemes" content="dark" />
  <title>${escapeEmailHtml(options.title)}</title>
</head>
<body bgcolor="#021729" style="margin: 0; padding: 0; background-color: #021729; color: #CBD5E1; font-family: ${FONT_STACK}; -webkit-font-smoothing: antialiased;">
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; mso-hide: all; font-size: 1px; line-height: 1px; color: #021729;">
    ${safePreheader}
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#021729" style="background-color: #021729; width: 100%;">
    <tr>
      <td align="center" style="padding: 32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; width: 100%; background-color: #112536; border: 1px solid #1E3A52; border-top: 4px solid #015E57; border-radius: 12px; overflow: hidden;">
          <!-- Brand Header -->
          <tr>
            <td style="padding: 26px 28px 20px 28px; border-bottom: 1px solid #1E3A52;">
              <a href="${safeSiteUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration: none; display: inline-block;">
                <span style="display: block; font-family: ${FONT_STACK}; font-size: 24px; font-weight: 700; line-height: 1; letter-spacing: -0.02em; color: #FFFFFF;">h<span style="color: #2DD4BF;">/</span>a</span>
                <span style="display: block; margin-top: 5px; font-family: ${FONT_STACK}; font-size: 10px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: #94A3B8;">HOMEM ABUSADO</span>
              </a>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 28px 28px 26px 28px; font-family: ${FONT_STACK}; font-size: 15px; line-height: 1.65; color: #CBD5E1;">
              ${eyebrowHtml}
              <h1 style="margin: 0 0 14px 0; font-family: ${FONT_STACK}; font-size: 23px; font-weight: 700; line-height: 1.3; letter-spacing: -0.015em; color: #FFFFFF;">
                ${escapeEmailHtml(options.title)}
              </h1>
              ${introHtml}
              ${options.bodyHtml}
              ${ctaHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 22px 28px 26px 28px; background-color: #0B1D2E; border-top: 1px solid #1E3A52; font-family: ${FONT_STACK};">
              <p style="margin: 0 0 12px 0; font-size: 12px; line-height: 1.6; color: #CBD5E1;">
                Precisa de ajuda imediata? <strong style="color: #FFFFFF;">CVV 188</strong> (24h, gratuito e sigiloso) | <strong style="color: #FFFFFF;">Polícia Militar 190</strong>
              </p>
              <p style="margin: 0 0 12px 0; font-size: 12px; line-height: 1.6; color: #94A3B8;">
                <a href="${safeSiteUrl}" target="_blank" rel="noopener noreferrer" style="color: #2DD4BF; text-decoration: none;">homemabusado.com.br</a>
                &nbsp;|&nbsp;
                <a href="https://www.instagram.com/bloghomemabusado/" target="_blank" rel="noopener noreferrer" style="color: #94A3B8; text-decoration: underline;">Instagram</a>
                &nbsp;|&nbsp;
                <a href="https://homemabusado.substack.com" target="_blank" rel="noopener noreferrer" style="color: #94A3B8; text-decoration: underline;">Substack</a>
              </p>
              ${footerNoteHtml}
              ${unsubscribeHtml}
              <p style="margin: 12px 0 0 0; font-size: 11px; line-height: 1.5; color: #94A3B8;">
                Feito com ❤️ por <a href="https://masterplanai.com.br" target="_blank" rel="noopener noreferrer" style="color: #CBD5E1; text-decoration: underline;">MasterPlan</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

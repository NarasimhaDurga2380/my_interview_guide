import { marked } from "marked";
import sanitizeHtml, { type IOptions } from "sanitize-html";

export const richTextSanitizeOptions: IOptions = {
  allowedTags: [
    "a",
    "blockquote",
    "br",
    "code",
    "del",
    "em",
    "h1",
    "h2",
    "h3",
    "hr",
    "li",
    "ol",
    "p",
    "pre",
    "s",
    "strong",
    "table",
    "tbody",
    "td",
    "th",
    "thead",
    "tr",
    "u",
    "ul",
  ],
  allowedAttributes: {
    a: ["href", "title"],
    ol: ["start"],
    li: ["value"],
    td: ["colspan", "rowspan"],
    th: ["colspan", "rowspan"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { a: ["http", "https", "mailto"] },
  allowProtocolRelative: false,
};

export function sanitizeRichText(html: string) {
  return sanitizeHtml(html, richTextSanitizeOptions);
}

export function markdownToRichText(markdown: string) {
  const html = marked.parse(markdown, { async: false, gfm: true });

  if (typeof html !== "string") {
    throw new Error("Markdown conversion unexpectedly returned a promise.");
  }

  return sanitizeRichText(html);
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function richTextToPlainText(html: string) {
  const withBoundaries = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|li|h[1-6]|blockquote|pre|tr|div)>/gi, "\n");

  return sanitizeHtml(withBoundaries, {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

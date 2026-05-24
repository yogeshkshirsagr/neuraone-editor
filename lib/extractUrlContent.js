import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";

export async function extractUrlContent(url) {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch URL (${response.status})`);
    }

    const html = await response.text();

    const dom = new JSDOM(html, {
      url,
    });

    const doc = dom.window.document;
    const reader =
      new Readability(doc);

    const article =
      reader.parse();

    const siteName =
      doc
        .querySelector('meta[property="og:site_name"]')
        ?.getAttribute("content")
        ?.trim() ||
      doc
        .querySelector('meta[name="application-name"]')
        ?.getAttribute("content")
        ?.trim() ||
      new URL(url).hostname.replace(/^www\./, "");

    const title =
      article?.title ||
      doc
        .querySelector('meta[property="og:title"]')
        ?.getAttribute("content")
        ?.trim() ||
      doc.title ||
      "";

    const description =
      article?.excerpt ||
      doc
        .querySelector('meta[name="description"]')
        ?.getAttribute("content")
        ?.trim() ||
      doc
        .querySelector('meta[property="og:description"]')
        ?.getAttribute("content")
        ?.trim() ||
      "";

    const image =
      doc
        .querySelector('meta[property="og:image"]')
        ?.getAttribute("content")
        ?.trim() ||
      "";

    const iconHref =
      doc
        .querySelector('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]')
        ?.getAttribute("href")
        ?.trim() || "/favicon.ico";

    const favicon = new URL(iconHref, url).toString();

    return {
      title,
      description,
      image,
      favicon,
      extractedText:
        article?.textContent || "",

      siteName,
    };
  } catch (error) {
    console.error(
      "URL EXTRACTION ERROR:",
      error
    );

    return {
      title: "",
      description: "",
      image: "",
      favicon: "",
      extractedText: "",
      siteName: "",
    };
  }
}

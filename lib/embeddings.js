import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const EMBEDDING_MODEL =
  "text-embedding-3-small";

export async function createEmbedding(text) {
  if (!text?.trim()) {
    return null;
  }

  const response =
    await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: text.slice(0, 8000),
    });

  return response.data[0].embedding;
}

export async function createEmbeddingsBatch(
  chunks = []
) {
  const validChunks = chunks.filter(
    (chunk) => chunk?.text?.trim()
  );

  if (!validChunks.length) {
    return [];
  }

  const response =
    await openai.embeddings.create({
      model: EMBEDDING_MODEL,

      input: validChunks.map((chunk) =>
        chunk.text.slice(0, 8000)
      ),
    });

  return validChunks.map((chunk, index) => ({
    ...chunk,
    embedding:
      response.data[index]?.embedding || null,
  }));
}

export async function generateAISummary(
  text
) {
  if (!text?.trim()) {
    return "";
  }

  const response =
    await openai.chat.completions.create({
      model: "gpt-4.1-mini",

      messages: [
        {
          role: "system",
          content:
            "You generate concise workspace memory summaries.",
        },

        {
          role: "user",
          content: `
Summarize this document in a concise but information-dense way.

TEXT:
${text.slice(0, 12000)}
          `,
        },
      ],

      temperature: 0.2,
    });

  return (
    response.choices[0]?.message?.content?.trim() ||
    ""
  );
}

export async function extractKeywords(
  text
) {
  if (!text?.trim()) {
    return [];
  }

  const response =
    await openai.chat.completions.create({
      model: "gpt-4.1-mini",

      messages: [
        {
          role: "system",
          content:
            "Extract important semantic keywords from workspace knowledge.",
        },

        {
          role: "user",
          content: `
Extract 8-15 important keywords.

Return ONLY comma-separated keywords.

TEXT:
${text.slice(0, 8000)}
          `,
        },
      ],

      temperature: 0,
    });

  const raw =
    response.choices[0]?.message?.content || "";

  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
import { hybridRetrieveNotes } from "@/lib/retrieval";

const searchNotesTool = {
  name: "search_notes",
  description: "Search workspace notes using hybrid semantic and keyword retrieval.",
  parameters: {
    query: "string",
    limit: "number",
  },
  async execute({ query, workspaceId, limit = 6 }) {
    const relationIntent = /\b(connected|connection|linked|related|relation|backlink|links?)\b/i.test(query || "");
    const results = await hybridRetrieveNotes({
      query,
      workspaceId,
      limit: relationIntent ? Math.min(limit, 4) : limit,
      minScore: relationIntent ? 0.34 : 0.2,
    });

    return {
      results: results.map((row) => ({
        ...row.source,
        score: Number(row.hybridScore || 0).toFixed(3),
        similarity: Number(row.semanticScore || 0).toFixed(3),
        keywordScore: Number(row.keywordScore || 0).toFixed(3),
        chunkContent: row.chunkContent,
      })),
    };
  },
};

export default searchNotesTool;

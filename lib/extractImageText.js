import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function extractImageText(imageUrl) {
  try {
    console.log("IMAGE URL:", imageUrl);

    const response =
      await openai.chat.completions.create({
        model: "gpt-4.1-mini",

        messages: [
          {
            role: "system",

            content: `
You analyze images for an AI memory system.

Return STRICT JSON only.

Format:
{
  "ocrText": "...",
  "aiDescription": "...",
  "aiSummary": "..."
}
`,
          },

          {
            role: "user",

            content: [
              {
                type: "text",

                text:
                  "Analyze this image. Extract all visible text, describe the image, and summarize it.",
              },

              {
                type: "image_url",

                image_url: {
                  url: imageUrl,
                },
              },
            ],
          },
        ],

        temperature: 0.2,
      });

    const raw =
      response.choices?.[0]?.message?.content || "";

    console.log("RAW IMAGE AI:", raw);

    let parsed = {};

    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      console.error(
        "JSON PARSE ERROR:",
        err
      );

      return {
        ocrText: "",
        aiDescription: raw,
        aiSummary: raw,
        extractedText: raw,
      };
    }

    return {
      ocrText:
        parsed.ocrText || "",

      aiDescription:
        parsed.aiDescription || "",

      aiSummary:
        parsed.aiSummary || "",

      extractedText: [
        parsed.ocrText || "",
        parsed.aiDescription || "",
      ]
        .filter(Boolean)
        .join("\n\n"),
    };
  } catch (error) {
    console.error(
      "IMAGE EXTRACTION ERROR:",
      error
    );

    return {
      ocrText: "",
      aiDescription: "",
      aiSummary: "",
      extractedText: "",
    };
  }
}
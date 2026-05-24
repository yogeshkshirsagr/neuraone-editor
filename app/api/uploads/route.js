import { auth } from "@clerk/nextjs/server";
import OpenAI from "openai";

import prisma from "@/lib/prisma";

import { rebuildMemoryItemIndex } from "@/lib/memoryIndexing";

import {
  createInitialMemoryContent,
  getMemoryPreviewText,
} from "@/lib/memoryTypes";

import { uploadFileToSupabaseStorage } from "@/lib/supabaseStorage";

import { extractTextFromFile } from "@/lib/extractText";

import { extractImageText } from "@/lib/extractImageText";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const ALLOWED_TYPES = {
  document: new Set([
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
  ]),

  image: new Set([
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
  ]),
};

async function verifyWorkspaceAccess(
  userId,
  workspaceId
) {
  const membership =
    await prisma.workspaceMember.findFirst({
      where: {
        userId,
        workspaceId,
      },

      select: {
        id: true,
      },
    });

  return Boolean(membership);
}

export async function POST(req) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const formData = await req.formData();

    const workspaceId = String(
      formData.get("workspaceId") || ""
    );

    const collectionId =
      String(formData.get("collectionId") || "") ||
      null;

    const spaceId =
      String(formData.get("spaceId") || "") ||
      null;

    const requestedType = String(
      formData.get("type") || "document"
    );

    const title = String(
      formData.get("title") || ""
    ).trim();

    const file = formData.get("file");

    if (
      !workspaceId ||
      !file ||
      typeof file === "string"
    ) {
      return Response.json(
        {
          error: "Missing workspace or file",
        },
        { status: 400 }
      );
    }

    if (
      !ALLOWED_TYPES[requestedType]?.has(
        file.type
      )
    ) {
      return Response.json(
        {
          error: `Unsupported ${requestedType} file type`,
        },
        { status: 400 }
      );
    }

    const hasAccess =
      await verifyWorkspaceAccess(
        userId,
        workspaceId
      );

    if (!hasAccess) {
      return Response.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    let resolvedSpaceId = spaceId;

    if (collectionId && !resolvedSpaceId) {
      const collection =
        await prisma.collection.findFirst({
          where: {
            id: collectionId,
            workspaceId,
          },

          select: {
            spaceId: true,
          },
        });

      resolvedSpaceId =
        collection?.spaceId || null;
    }

    const upload =
      await uploadFileToSupabaseStorage({
        file,
        workspaceId,
        type: requestedType,
      });

    let extractedText = "";
    let aiSummary = "";
    let keywords = [];

    let ocrText = "";
    let aiDescription = "";

    /*
    =========================================
    DOCUMENT PIPELINE
    =========================================
    */

    if (requestedType === "document") {
      try {
        extractedText =
          await extractTextFromFile(file);

        if (extractedText?.trim()) {
          const summaryResponse =
            await openai.chat.completions.create({
              model: "gpt-4.1-mini",

              messages: [
                {
                  role: "system",

                  content:
                    "Summarize this document in a concise but information-dense way.",
                },

                {
                  role: "user",

                  content:
                    extractedText.slice(
                      0,
                      12000
                    ),
                },
              ],
            });

          aiSummary =
            summaryResponse.choices?.[0]
              ?.message?.content || "";

          const keywordResponse =
            await openai.chat.completions.create({
              model: "gpt-4.1-mini",

              messages: [
                {
                  role: "system",

                  content:
                    "Extract 8-15 important keywords. Return ONLY comma-separated keywords.",
                },

                {
                  role: "user",

                  content:
                    extractedText.slice(
                      0,
                      12000
                    ),
                },
              ],
            });

          keywords =
            keywordResponse.choices?.[0]
              ?.message?.content
              ?.split(",")
              .map((k) => k.trim())
              .filter(Boolean) || [];
        }
      } catch (err) {
        console.error(
          "DOCUMENT AI ERROR:",
          err
        );
      }
    }

    /*
    =========================================
    IMAGE PIPELINE
    =========================================
    */

    if (requestedType === "image") {
      try {
        const imageData =
          await extractImageText(
            upload.fileUrl
          );

        ocrText =
          imageData.ocrText || "";

        aiDescription =
          imageData.aiDescription || "";

        aiSummary =
          imageData.aiSummary || "";

        extractedText =
          imageData.extractedText || "";

        if (extractedText?.trim()) {
          const keywordResponse =
            await openai.chat.completions.create({
              model: "gpt-4.1-mini",

              messages: [
                {
                  role: "system",

                  content:
                    "Extract 8-15 important keywords from this image analysis. Return ONLY comma-separated keywords.",
                },

                {
                  role: "user",

                  content:
                    extractedText.slice(
                      0,
                      12000
                    ),
                },
              ],
            });

          keywords =
            keywordResponse.choices?.[0]
              ?.message?.content
              ?.split(",")
              .map((k) => k.trim())
              .filter(Boolean) || [];
        }
      } catch (err) {
        console.error(
          "IMAGE AI ERROR:",
          err
        );
      }
    }

    /*
    =========================================
    CONTENT CREATION
    =========================================
    */

    const content =
      createInitialMemoryContent(
        requestedType,

        requestedType === "document"
          ? {
              description: "",

              fileName: upload.fileName,

              mimeType: upload.mimeType,
fileSize: `${(
  file.size /
  1024 /
  1024
).toFixed(2)} MB`,
              extractedText,

              aiSummary:
                aiSummary ||
                "No summary generated yet.",
            }

          : {
              description: "",

              fileName: upload.fileName,

              mimeType: upload.mimeType,

              fileSize: `${(
    file.size /
    1024 /
    1024
  ).toFixed(2)} MB`,

              ocrText,

              extractedText,

              aiDescription,

              aiSummary,
            }
      );

    /*
    =========================================
    DATABASE
    =========================================
    */

    const memoryItem =
      await prisma.memoryItem.create({
        data: {
          title:
            title || upload.fileName,

          content,

          type: requestedType,

          tags: keywords,

          summary:
            aiSummary ||
            getMemoryPreviewText({
              type: requestedType,
              content,
            }).slice(0, 280),

          fileUrl: upload.fileUrl,

          coverImage:
            requestedType === "image"
              ? upload.fileUrl
              : null,

          workspaceId,

          userId,

          collectionId,

          spaceId: resolvedSpaceId,
        },
      });

    /*
    =========================================
    VECTOR INDEXING
    =========================================
    */

    await rebuildMemoryItemIndex(
      memoryItem
    );

    return Response.json(memoryItem);
  } catch (error) {
    console.error(
      "UPLOAD MEMORY ERROR:",
      error
    );

    return Response.json(
      {
        error:
          error.message ||
          "Failed to upload memory",
      },
      {
        status: 500,
      }
    );
  }
}
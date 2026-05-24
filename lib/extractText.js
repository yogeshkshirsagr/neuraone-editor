import mammoth from "mammoth";
import pdfParse from "pdf-parse/lib/pdf-parse.js";

async function extractPdfText(fileBuffer) {
  const data = await pdfParse(fileBuffer);

  return (data.text || "")
    .replace(/\s+/g, " ")
    .trim();
}

async function extractDocxText(fileBuffer) {
  const result = await mammoth.extractRawText({
    buffer: fileBuffer,
  });

  return (result.value || "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function extractTextFromFile(file) {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (file.type === "application/pdf") {
    return await extractPdfText(buffer);
  }

  if (
    file.type ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return await extractDocxText(buffer);
  }

  if (file.type === "text/plain") {
    return buffer.toString("utf-8");
  }

  return "";
}
const DEFAULT_CHUNK_SIZE = 850;
const DEFAULT_OVERLAP = 150;

function stripHtml(value) {
  return (value || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");
}

function normalizeForChunking(text) {
  return stripHtml(text)
    .replace(/\u00a0/g, " ")
    .replace(/\t/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitParagraphIntoSentences(paragraph) {
  const sentenceRegex = /[^.!?\n]+(?:[.!?]+|$)/g;
  const matches = paragraph.match(sentenceRegex);
  if (!matches) {
    return [paragraph.trim()].filter(Boolean);
  }

  return matches.map((item) => item.trim()).filter(Boolean);
}

function chunkLongParagraph(paragraph, chunkSize) {
  const sentences = splitParagraphIntoSentences(paragraph);
  const parts = [];
  let current = "";

  for (const sentence of sentences) {
    const separator = current ? " " : "";
    if ((current + separator + sentence).length <= chunkSize) {
      current += separator + sentence;
      continue;
    }

    if (current) {
      parts.push(current.trim());
      current = "";
    }

    if (sentence.length <= chunkSize) {
      current = sentence;
      continue;
    }

    let start = 0;
    while (start < sentence.length) {
      const end = Math.min(start + chunkSize, sentence.length);
      parts.push(sentence.slice(start, end).trim());
      start = end;
    }
  }

  if (current.trim()) {
    parts.push(current.trim());
  }

  return parts;
}

function splitIntoBlocks(text, chunkSize) {
  const paragraphs = text
    .replace(/\n(#{1,6}\s+)/g, "\n\n$1")
    .replace(/\n([-*]\s+)/g, "\n\n$1")
    .split(/\n\n+/)
    .map((item) => item.trim())
    .filter(Boolean);

  const blocks = [];

  for (const paragraph of paragraphs) {
    if (paragraph.length <= chunkSize) {
      blocks.push(paragraph);
      continue;
    }

    const splitParagraph = chunkLongParagraph(paragraph, chunkSize);
    blocks.push(...splitParagraph);
  }

  return blocks;
}

function createOverlapSeed(previous, overlap) {
  if (!previous || overlap <= 0) {
    return "";
  }

  if (previous.length <= overlap) {
    return previous;
  }

  const tail = previous.slice(previous.length - overlap);
  const boundary = tail.search(/[.!?]\s+[^.!?]*$/);
  if (boundary > 0) {
    return tail.slice(boundary + 2).trim();
  }

  const wordBoundary = tail.indexOf(" ");
  return wordBoundary > 0 ? tail.slice(wordBoundary + 1).trim() : tail.trim();
}

export function chunkText(
  text,
  chunkSize = DEFAULT_CHUNK_SIZE,
  overlap = DEFAULT_OVERLAP
) {
  const normalized = normalizeForChunking(text);

  if (!normalized) {
    return [];
  }

  const blocks = splitIntoBlocks(normalized, chunkSize);

  const chunks = [];

  let current = "";

  for (const block of blocks) {
    const separator = current ? "\n\n" : "";

    const nextValue = `${current}${separator}${block}`;

    if (nextValue.length <= chunkSize) {
      current = nextValue;
      continue;
    }

    if (current.trim()) {
      chunks.push(current.trim());

      const seed = createOverlapSeed(current, overlap);

      current = seed
        ? `${seed}\n\n${block}`
        : block;

      if (current.length > chunkSize) {
        const splitCurrent = chunkLongParagraph(
          current,
          chunkSize
        );

        if (splitCurrent.length) {
          chunks.push(
            ...splitCurrent.slice(0, -1)
          );

          current =
            splitCurrent[
              splitCurrent.length - 1
            ];
        }
      }

      continue;
    }

    chunks.push(block.trim());
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks
    .filter(Boolean)
    .map((chunk, index) => ({
      index,
      text: chunk,
      charCount: chunk.length,

      tokenEstimate: Math.ceil(
        chunk.split(/\s+/).length * 1.35
      ),
    }));
}

import mammoth from "mammoth";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface ExtractedFileResult {
  text: string;
  fileType: "pdf" | "docx" | "doc";
  warnings: string[];
}

export function validateResumeFile(fileName: string, fileSize: number): {
  valid: boolean;
  ext: "pdf" | "docx" | "doc" | null;
  error?: string;
} {
  if (!fileName) {
    return { valid: false, ext: null, error: "File name is required." };
  }
  if (fileSize <= 0) {
    return { valid: false, ext: null, error: "Uploaded file is empty." };
  }
  if (fileSize > MAX_FILE_SIZE_BYTES) {
    return { valid: false, ext: null, error: "File exceeds the 5 MB upload limit." };
  }

  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) return { valid: true, ext: "pdf" };
  if (lower.endsWith(".docx")) return { valid: true, ext: "docx" };
  if (lower.endsWith(".doc")) return { valid: true, ext: "doc" };

  return {
    valid: false,
    ext: null,
    error: "Unsupported file format. Please upload a PDF, DOCX, or DOC resume.",
  };
}

export async function extractTextFromResumeBuffer(
  buffer: Buffer,
  fileType: "pdf" | "docx" | "doc"
): Promise<ExtractedFileResult> {
  const warnings: string[] = [];

  if (fileType === "pdf") {
    // Dynamic import avoids pdf-parse test-file side effects during build
    const pdfParseModule = await import("pdf-parse");
    const pdfParse = pdfParseModule.default || (pdfParseModule as unknown as (buf: Buffer) => Promise<{ text: string; numpages: number }>);
    const data = await pdfParse(buffer);
    const text = (data.text || "").replace(/\r\n/g, "\n").trim();
    if (text.length < 40) {
      warnings.push(
        "Very little selectable text was extracted from this PDF. If it is a scanned image PDF, ATS systems will not be able to read it."
      );
    }
    return { text, fileType, warnings };
  }

  if (fileType === "docx") {
    const result = await mammoth.extractRawText({ buffer });
    const text = (result.value || "").replace(/\r\n/g, "\n").trim();
    if (result.messages && result.messages.length > 0) {
      warnings.push("Document contained complex formatting elements that were flattened during extraction.");
    }
    if (text.length < 40) {
      warnings.push("Extracted text is unusually short. Ensure the resume content is not embedded as images.");
    }
    return { text, fileType, warnings };
  }

  // Legacy .doc binary fallback: extract readable ASCII/UTF-16 strings
  const utf8Text = buffer
    .toString("latin1")
    .replace(/[^\x20-\x7E\n\r\t]/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  warnings.push("Legacy .doc format detected. Converting to .docx or text-based .pdf is recommended for reliable ATS parsing.");
  return { text: utf8Text, fileType, warnings };
}

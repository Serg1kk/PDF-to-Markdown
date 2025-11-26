import { GoogleGenAI } from "@google/genai";

// Declare Mammoth globally from the CDN script
declare global {
  interface Window {
    mammoth: any;
  }
}

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please check your environment configuration.");
  }
  return new GoogleGenAI({ apiKey });
};

/**
 * Converts a File object to a Base64 string.
 */
export const fileToGenericBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data URL prefix (e.g., "data:application/pdf;base64,")
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = error => reject(error);
    reader.readAsDataURL(file);
  });
};

/**
 * Sends the Document to Gemini to convert to Markdown.
 * Supports PDF natively and DOCX via text extraction.
 */
export const convertDocumentToMarkdown = async (file: File): Promise<string> => {
  const ai = getAiClient();
  const modelId = 'gemini-2.5-flash';

  const basePrompt = `
    You are an expert document converter. 
    Task: Convert the provided document content strictly into standard Markdown format.
    
    Guidelines:
    1. Preserve the document structure (headings, paragraphs, lists).
    2. Convert tables to Markdown tables.
    3. Do NOT include any conversational filler, intro, or outro (like "Here is the markdown...").
    4. Start directly with the markdown content.
    5. If there are code blocks, format them as code blocks.
    6. Ignore page numbers or headers/footers if they interrupt the flow.
  `;

  let parts: any[] = [];

  // Determine file type handling
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isDocx = file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || file.name.toLowerCase().endsWith('.docx');
  const isDoc = file.type === 'application/msword' || file.name.toLowerCase().endsWith('.doc');

  try {
    if (isPdf) {
      // PDF: Native Multimodal handling
      const base64Data = await fileToGenericBase64(file);
      parts = [
        { text: basePrompt },
        {
          inlineData: {
            mimeType: 'application/pdf',
            data: base64Data
          }
        }
      ];
    } else if (isDocx) {
      // DOCX: Extract HTML via Mammoth, then process with Gemini
      if (!window.mammoth) {
        throw new Error("Библиотека для обработки DOCX не загружена.");
      }
      const arrayBuffer = await file.arrayBuffer();
      const result = await window.mammoth.convertToHtml({ arrayBuffer });
      const extractedHtml = result.value;

      if (!extractedHtml || extractedHtml.trim().length === 0) {
        throw new Error("Не удалось извлечь текст из DOCX файла. Возможно, файл пуст или содержит только изображения.");
      }

      parts = [
        { 
          text: `${basePrompt}\n\nHere is the content of the Word document converted to HTML. Please reformat it to clean Markdown:\n\n${extractedHtml}` 
        }
      ];
    } else if (isDoc) {
      // Legacy DOC: Hard to support in browser without backend
      throw new Error("Формат .doc (Word 97-2003) не поддерживается в браузере. Пожалуйста, сохраните файл как .docx или .pdf и попробуйте снова.");
    } else {
      throw new Error("Неподдерживаемый формат файла.");
    }

    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: parts
      }
    });

    if (response.text) {
        return response.text;
    } else {
        throw new Error("Модель не вернула текст.");
    }

  } catch (error: any) {
    console.error("Conversion Error:", error);
    throw new Error(error.message || "Ошибка конвертации файла.");
  }
};
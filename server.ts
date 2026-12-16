import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, "data");
const BACKUP_FILE = path.join(DATA_DIR, "stitchmate-backup.json");

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in the environment.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const MEASUREMENT_SCHEMA_DESCRIPTION = `
Valid clothing categories:
- "blouse": keys are shoulder, chest, waist, sleeveLength, sleeveRound, blouseLength, frontNeck, backNeck, armhole
- "chudidhar": keys are topLength, chest, waist, hip, shoulder, sleeveLength, sleeveRound, neckDesign, pantLength, ankleRound
- "saree": keys are sareeFall, pico, edging, otherAlterations
- "other": keys are subType, pants, skirts, gowns, kidswear, customStitching, alterations

Any additional measurement not in the standard list can use a descriptive camelCase key or label and be placed in customFields.
Support both English and Tamil terms (e.g. தோள்பட்டை=shoulder, மார்பு=chest, இடுப்பு=waist, கை நீளம்=sleeveLength, கை சுற்றளவு=sleeveRound, உயரம்/நீளம்=blouseLength/topLength, முன் கழுத்து=frontNeck, பின் கழுத்து=backNeck, ஆர்ம்ஹோல்=armhole, பேண்ட் நீளம்=pantLength, கணுக்கால்=ankleRound, இன்ச்=in, சென்டிமீட்டர்=cm).
`;

const parsedMeasurementResponseSchema = {
  type: Type.OBJECT,
  properties: {
    customerName: {
      type: Type.STRING,
      description: "Customer name if mentioned, otherwise empty string.",
    },
    category: {
      type: Type.STRING,
      description: 'One of: "blouse", "chudidhar", "saree", "other".',
    },
    unit: {
      type: Type.STRING,
      description: 'Measurement unit: "in" or "cm". Default "in" if unspecified.',
    },
    measurements: {
      type: Type.ARRAY,
      description: "Standard extracted measurement key-value pairs.",
      items: {
        type: Type.OBJECT,
        properties: {
          key: { type: Type.STRING },
          value: { type: Type.STRING },
        },
        required: ["key", "value"],
      },
    },
    customFields: {
      type: Type.ARRAY,
      description: "Any extra/custom measurement fields not in standard keys.",
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          value: { type: Type.STRING },
        },
        required: ["label", "value"],
      },
    },
    rawNotes: {
      type: Type.STRING,
      description: "Cleaned transcription or summary of handwritten text.",
    },
  },
  required: ["category", "unit", "measurements", "customFields", "rawNotes"],
};

function handleGeminiError(err: unknown, res: express.Response) {
  const message = err instanceof Error ? err.message : "AI processing failed.";
  const status =
    message.includes("PERMISSION_DENIED") || message.includes("API_KEY_INVALID")
      ? 400
      : message.includes("RESOURCE_EXHAUSTED")
        ? 429
        : 500;
  console.error("[Gemini API Error]", message);
  res.status(status).json({ error: message });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.post("/api/ai/parse-voice", async (req, res) => {
    try {
      const { transcript, categoryHint, language } = req.body as {
        transcript?: string;
        categoryHint?: string;
        language?: string;
      };

      if (!transcript || !transcript.trim()) {
        return res.status(400).json({ error: "Voice transcript is required." });
      }

      const ai = getGeminiClient();
      const prompt = `
You are an expert Indian tailoring assistant extracting measurements from a tailor's spoken voice note.
${MEASUREMENT_SCHEMA_DESCRIPTION}
Category hint from UI: ${categoryHint || "auto-detect"}
Spoken language context: ${language || "English / Tamil"}
Spoken transcript: "${transcript.trim()}"

Extract the customer name (if any), clothing category, unit ("in" or "cm"), standard measurements, and any custom measurements. Return numeric values cleanly as strings (e.g. "34", "14.5", "10"). For text fields like neckDesign or sareeFall, return concise values like "Boat Neck" or "Yes".
`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: parsedMeasurementResponseSchema,
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      handleGeminiError(err, res);
    }
  });

  app.post("/api/ai/ocr-measurements", async (req, res) => {
    try {
      const { imageBase64, mimeType, categoryHint } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        categoryHint?: string;
      };

      if (!imageBase64) {
        return res.status(400).json({ error: "Measurement note image is required." });
      }

      const cleanBase64 = imageBase64.includes(",")
        ? imageBase64.split(",")[1]
        : imageBase64;

      const ai = getGeminiClient();
      const imagePart = {
        inlineData: {
          mimeType: mimeType || "image/jpeg",
          data: cleanBase64,
        },
      };
      const textPart = {
        text: `
You are an expert tailoring notebook OCR assistant. Read the handwritten measurement note in this image (it may be in English, Tamil, or mixed tailoring shorthand like Sh, Ch, W, SL, SR, BL, FN, BN, AH, Hip).
${MEASUREMENT_SCHEMA_DESCRIPTION}
Category hint: ${categoryHint || "auto-detect"}

Extract the customer name if written, detect the clothing category, unit ("in" or "cm"), all matching standard measurements, any extra/custom measurements, and provide a clean summary of all handwritten text in rawNotes.
`,
      };

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: { parts: [imagePart, textPart] },
        config: {
          responseMimeType: "application/json",
          responseSchema: parsedMeasurementResponseSchema,
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      handleGeminiError(err, res);
    }
  });

  app.get("/api/backup", (_req, res) => {
    try {
      if (!fs.existsSync(BACKUP_FILE)) {
        return res.json({ exists: false, data: null });
      }
      const raw = fs.readFileSync(BACKUP_FILE, "utf8");
      const parsed = JSON.parse(raw);
      res.json({ exists: true, data: parsed });
    } catch (err) {
      console.error("[Backup Read Error]", err);
      res.status(500).json({ error: "Unable to read server backup." });
    }
  });

  app.post("/api/backup", (req, res) => {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const payload = {
        ...req.body,
        serverSyncedAt: new Date().toISOString(),
      };
      fs.writeFileSync(BACKUP_FILE, JSON.stringify(payload, null, 2), "utf8");
      res.json({ ok: true, serverSyncedAt: payload.serverSyncedAt });
    } catch (err) {
      console.error("[Backup Write Error]", err);
      res.status(500).json({ error: "Unable to save server backup." });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`STITCHMATE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

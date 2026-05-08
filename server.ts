import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Routes for secure proxying (OpenAI, Stripe, ElevenLabs)
  app.post("/api/ai/story", async (req, res) => {
    try {
      const { prompt } = req.body;
      const { GoogleGenAI } = await import("@google/genai");
      
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
         throw new Error("Your Gemini API key is missing. Please configure it in the Secrets panel.");
      }
      
      const ai = new GoogleGenAI({ apiKey });
      
      const response = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        contents: prompt,
        config: {
          systemInstruction: "You are Animora AI, an assistant for an animation studio. Generate a cartoon story breakdown including title, characters, scene breakdown, dialogue, and ending based on the user's prompt. Format as JSON with keys: title, characters, scenes, dialogue, ending.",
          responseMimeType: "application/json"
        }
      });
      res.json({ result: response.text });
    } catch (e: any) {
      console.error("Gemini Error:", e);
      if (e.message?.includes("API key not valid") || e.message?.includes("API_KEY_INVALID") || e.message?.includes("API key is missing")) {
        res.status(400).json({ error: "Your Gemini API key is invalid or missing. Please configure it in the Secrets panel." });
      } else {
        res.status(500).json({ error: e.message });
      }
    }
  });

  app.post("/api/ai/scene", async (req, res) => {
    try {
      const { prompt, fps, title } = req.body;
      const { GoogleGenAI } = await import("@google/genai");
      
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
         throw new Error("Your Gemini API key is missing. Please configure it in the Secrets panel.");
      }
      
      const ai = new GoogleGenAI({ apiKey });
      
      const response = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        contents: `Project: ${title || "Untitled"} (${fps || 12} fps). Request: ${prompt}`,
        config: {
          systemInstruction: "You are Animora AI. The user wants you to suggest a detailed scene or visual idea for their animation based on the prompt. Return a JSON object with a single key `suggestion` (string).",
          responseMimeType: "application/json"
        }
      });
      res.json({ result: response.text });
    } catch (e: any) {
      console.error("Gemini Scene Error:", e);
      if (e.message?.includes("API key not valid") || e.message?.includes("API_KEY_INVALID") || e.message?.includes("API key is missing")) {
        res.status(400).json({ error: "Your Gemini API key is invalid or missing. Please configure it in the Secrets panel." });
      } else {
        res.status(500).json({ error: e.message });
      }
    }
  });

  app.post("/api/ai/voice", async (req, res) => {
    try {
       const { text } = req.body;
       const apiKey = process.env.ELEVENLABS_API_KEY;
       if (!apiKey) {
         throw new Error("Please configure ELEVENLABS_API_KEY in the Secrets panel to use text-to-speech.");
       }
       
       const { ElevenLabsClient } = await import("elevenlabs");
       const client = new ElevenLabsClient({ apiKey });
       
       const audioStream = await client.textToSpeech.convert("JBFqnCBcs6TW4GNco294", { // Rachel voice default
         text,
         model_id: "eleven_monolingual_v1",
         voice_settings: {
           stability: 0.5,
           similarity_boost: 0.5
         }
       });

       const chunks: Buffer[] = [];
       for await (const chunk of audioStream) {
         chunks.push(chunk as Buffer);
       }
       const audioBuffer = Buffer.concat(chunks);
       const base64Audio = audioBuffer.toString('base64');
       
       res.json({ audio: base64Audio });
    } catch (e: any) {
       console.error("ElevenLabs Error:", e);
       res.status(500).json({ error: e.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Express 4 wildcard catch-all for SPA router
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

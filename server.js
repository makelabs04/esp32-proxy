const express = require("express");
const axios = require("axios");
const FormData = require("form-data");

const app = express();

// ✅ FIX 1 — Accept raw binary from ESP32 (application/octet-stream)
// multer / multipart is WRONG here — ESP32 sends plain WAV bytes
app.use(express.raw({ type: "*/*", limit: "2mb" }));

// ✅ FIX 2 — OpenAI key from environment variable (Render requirement)
// Set OPENAI_KEY in Render dashboard → Environment → Add env var
const OPENAI_KEY = process.env.OPENAI_KEY;

app.post("/stt", async (req, res) => {
  try {
    if (!req.body || req.body.length === 0) {
      console.log("❌ No audio data received");
      return res.status(400).send("No audio data");
    }

    console.log(`📦 Received ${req.body.length} bytes of WAV audio`);

    const form = new FormData();
    form.append("file", req.body, {
      filename: "audio.wav",
      contentType: "audio/wav"
    });
    form.append("model", "whisper-1");

    const response = await axios.post(
      "https://api.openai.com/v1/audio/transcriptions",
      form,
      {
        headers: {
          ...form.getHeaders(),
          Authorization: `Bearer ${process.env.OPENAI_KEY}`
        },
        timeout: 30000
      }
    );

    console.log("✅ Whisper:", response.data.text);
    res.json(response.data);

  } catch (err) {
    console.log("❌ ERROR:", err.response?.data || err.message);
    res.status(500).send("error");
  }
});

// Health check — Render pings this to confirm service is alive
app.get("/ping", (req, res) => res.send("OK"));

// Root route — browser shows this when you open the Render URL
app.get("/", (req, res) => {
  res.send("ESP32 Proxy Running ✅");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Proxy running on port ${PORT}`);
  if (!OPENAI_KEY) {
    console.warn("⚠️  WARNING: OPENAI_KEY env var is not set!");
  } else {
    console.log("✅ OPENAI_KEY loaded from environment");
  }
});

import express from "express";
import axios from "axios";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Backend is running 👍");
});

app.post("/api/generate", async (req, res) => {
  try {
    const { prompt } = req.body;

    // Step 1: Submit generation request
    const response = await axios.post(
      "https://cloud.leonardo.ai/api/rest/v1/generations",
      {
        modelId: "b2614463-296c-462a-9586-aafdb8f00e36",
        prompt,
        num_images: 1,
        width: 512,
        height: 512,
      },
      {
        headers: {
          accept: "application/json",
          authorization: `Bearer ${process.env.LEONARDO_API_KEY}`,
          "content-type": "application/json",
        },
      }
    );

    const generationId = response.data.sdGenerationJob.generationId;
    console.log("Generation ID:", generationId);

    // Step 2: Poll for results
    let images = null;
    let attempts = 0;
    const maxAttempts = 30; // 30 seconds max

    while (!images && attempts < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait 1 second
      
      const result = await axios.get(
        `https://cloud.leonardo.ai/api/rest/v1/generations/${generationId}`,
        {
          headers: {
            accept: "application/json",
            authorization: `Bearer ${process.env.LEONARDO_API_KEY}`,
          },
        }
      );

      if (result.data.generations_by_pk?.status === "COMPLETE") {
        images = result.data.generations_by_pk.generated_images;
        break;
      }

      attempts++;
      console.log(`Polling attempt ${attempts}...`);
    }

    if (!images) {
      return res.status(408).json({ error: "Generation timeout" });
    }

    res.json({ images });
  } catch (err) {
    console.error("Error:", err.response?.data || err.message);
    res.status(500).json({ error: "Generation failed", details: err.message });
  }
});

app.listen(8080, () => {
  console.log("Backend running on http://localhost:8080");
});
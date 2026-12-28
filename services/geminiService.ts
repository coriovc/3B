import { GoogleGenAI, Type } from "@google/genai";

// Fix: Strictly follow Google GenAI SDK initialization guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateEventIdeas = async (theme: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate 3 luxurious decoration ideas for a "${theme}" event. Include specific textures, lighting, and centerpieces consistent with a high-end luxury brand.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              materials: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["title", "description", "materials"]
          }
        }
      }
    });
    // Fix: Correctly access .text property from GenerateContentResponse
    return JSON.parse(response.text || '[]');
  } catch (error) {
    console.error("Gemini AI error:", error);
    return null;
  }
};
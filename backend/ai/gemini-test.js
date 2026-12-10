import { GoogleGenAI } from "@google/genai";

export const analyseContent = (content) => {
    if (!process.env.GEMINI_API_KEY) {
        const error = new Error("GEMINI_API_KEY is not configured.");
        error.code = "GEMINI_API_KEY_MISSING";
        return Promise.reject(error);
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    return ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
        contents: content,
    }).then((response) => {
        const result = response.text?.trim();
        if (!result) {
            throw new Error("Gemini returned an empty response.");
        }
        return result;
    });
};

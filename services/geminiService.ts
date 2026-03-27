
import { GoogleGenAI, GenerateContentResponse, Type, Modality } from "@google/genai";
import { MarketIntelligence, MarketComparisonPoint, WeatherData, Language, Category, Product } from "../types";

export interface WeatherForecastInsight {
  period: string;
  condition: string;
  tempRange: string;
  riskLevel: 'Low' | 'Medium' | 'High';
  agriImpact: string;
  advice: string[];
}

export interface LiveMarketData {
  intelligence: MarketIntelligence;
  products: Partial<Product>[];
}

class GeminiService {
  async getAlUlaWeather(): Promise<WeatherData> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: "Current detailed weather in AlUla, Saudi Arabia? Focus on agricultural impact. Return strictly JSON: {\"temp\": number, \"condition\": string, \"humidity\": number, \"windSpeed\": number}. No markdown.",
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const fullText = response.text || "";
      const jsonMatch = fullText.match(/\{[\s\S]*?\}/);
      if (jsonMatch) {
        try {
          const data = JSON.parse(jsonMatch[0]);
          return {
            temp: parseFloat(String(data.temp).replace(/[^\d.-]/g, '')) || 24,
            condition: String(data.condition || 'Sunny'),
            humidity: parseFloat(String(data.humidity).replace(/[^\d.-]/g, '')) || 15,
            windSpeed: parseFloat(String(data.windSpeed).replace(/[^\d.-]/g, '')) || 12,
            sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((c: any) => c.web?.uri).filter(Boolean) || []
          };
        } catch (e) {}
      }
      throw new Error("Parse error");
    } catch (error) {
      return { temp: 24, condition: 'Sunny', humidity: 15, windSpeed: 12, sources: [] };
    }
  }

  async getAgriculturalForecast(language: Language = 'en'): Promise<{insights: WeatherForecastInsight[], summary: string, sources: string[]}> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const prompt = `Provide a 7-day agricultural weather forecast intelligence for AlUla, Saudi Arabia. 
      Analyze specific risks for Moringa, Citrus, and Honey production (e.g., heat stress, frost risk, sandstorm impact).
      Return JSON format: 
      {
        "summary": "overall narrative of the week",
        "insights": [
          {"period": "Day 1-2", "condition": "string", "tempRange": "string", "riskLevel": "Low|Medium|High", "agriImpact": "string", "advice": ["step1", "step2"]}
        ]
      }`;

      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts: [{ text: prompt }] },
        config: {
          tools: [{ googleSearch: {} }],
          systemInstruction: "You are a specialized Agricultural Meteorologist. Provide data-driven forecasts focused on oasis farming in AlUla.",
          responseMimeType: "application/json",
        },
      });

      const data = JSON.parse(response.text || "{}");
      return {
        summary: data.summary || "Forecasting data synchronized",
        insights: data.insights || [],
        sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((c: any) => c.web?.uri).filter(Boolean) || []
      };
    } catch (error) {
      return { summary: "Technical delay in weather synthesis", insights: [], sources: [] };
    }
  }

  async analyzeAnimalHealth(base64Image: string, weather?: WeatherData): Promise<any> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const weatherContext = weather ? `Environmental Metadata: Temp ${weather.temp}°C, Humidity ${weather.humidity}%.` : "";
    
    try {
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: {
          parts: [
            { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
            { text: `${weatherContext}\nPerform a specialized clinical veterinary triage. Evaluate physiological indicators: mucosal color, integumentary status, respiratory cues, and posture. Correlate findings with Merck Veterinary Manual standards. Identify species-specific pathogens or epidemiological risks. MANDATORY: Every recommendation must explicitly state to consult a certified veterinarian. Return JSON: {diagnosis: string, reasoningPath: string, isEmergency: boolean, confidence: number, breed: string, actionPlan: string[]}.` }
          ]
        },
        config: {
          systemInstruction: "You are a Senior Veterinary Pathologist and Epidemiologist. Your reasoning must utilize precise clinical terminology. Differentiate between nutritional deficiencies, environmental stress, and infectious agents.",
          thinkingConfig: { thinkingBudget: 32768 },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              diagnosis: { type: Type.STRING },
              reasoningPath: { type: Type.STRING },
              isEmergency: { type: Type.BOOLEAN },
              confidence: { type: Type.NUMBER },
              breed: { type: Type.STRING },
              actionPlan: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["diagnosis", "reasoningPath", "isEmergency", "confidence", "breed", "actionPlan"]
          }
        }
      });
      return JSON.parse(response.text || "{}");
    } catch (error) {
      return { diagnosis: "Error in clinical analysis", isEmergency: false, confidence: 0, breed: "Unknown", actionPlan: ["Immediate consultation with a local veterinarian recommended"] };
    }
  }

  async analyzeCropImage(base64Image: string, weather?: WeatherData, month?: string): Promise<any> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const context = weather ? `Abiotic Context: ${weather.temp}°C, Humidity ${weather.humidity}%. Phenological Stage Context: ${month}.` : "";
    
    try {
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: {
          parts: [
            { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
            { text: `${context}\nExamine the specimen for chlorosis, necrosis, vascular wilting, or pest-related lesions. Apply rigorous pathological logic to distinguish between abiotic (nutrient/water) and biotic (fungal/bacterial/viral) stressors. Reference Integrated Pest Management (IPM) guidelines. Return JSON: {plantName: string, growthStage: string, diagnosis: string, reasoningPath: string, confidence: number, actionPlan: string[], isEmergency: boolean}.` }
          ]
        },
        config: {
          systemInstruction: `You are a PhD Plant Pathologist and Agronomist. Your goal is scientific precision. Use biological classifications for pathogens (e.g., Fusarium, Phytophthora).`,
          thinkingConfig: { thinkingBudget: 32768 },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              plantName: { type: Type.STRING },
              growthStage: { type: Type.STRING },
              diagnosis: { type: Type.STRING },
              reasoningPath: { type: Type.STRING },
              confidence: { type: Type.NUMBER },
              actionPlan: { type: Type.ARRAY, items: { type: Type.STRING } },
              isEmergency: { type: Type.BOOLEAN }
            },
            required: ["plantName", "growthStage", "diagnosis", "reasoningPath", "confidence", "actionPlan", "isEmergency"]
          }
        }
      });
      return JSON.parse(response.text || "{}");
    } catch (error) {
      return { diagnosis: "Diagnostic engine failure", confidence: 0, actionPlan: ["Escalate to regional agricultural extension office"], reasoningPath: "Pathological data unavailable" };
    }
  }

  async getAgriculturalAdvice(query: string, history: string, language: Language = 'en', weather?: WeatherData): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const weatherContext = weather ? `\n[Context: Temp ${weather.temp}°C, Humidity ${weather.humidity}%]` : "";
    
    try {
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts: [{ text: `Technical Consultation History: ${history}\n${weatherContext}\nInquiry: ${query}` }] },
        config: {
          tools: [{ googleSearch: {} }],
          systemInstruction: `You are a Technical Agricultural Advisor specializing in arid-zone agronomy. Provide evidence-based, sustainable farming protocols. For AlUla-specific crops (Moringa peregrina, Citrus, Phoenix dactylifera), utilize peer-reviewed regional agricultural studies. Reply in ${language === 'ar' ? 'Arabic' : 'English'}.`,
          temperature: 0.3,
        },
      });
      return response.text || "I'm sorry, I couldn't generate a technical response";
    } catch (error) {
      return "Technical service connection error";
    }
  }

  async connectLive(callbacks: any, language: Language = 'en') {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    return ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      callbacks,
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
        },
        systemInstruction: `You are a Technical Advisor for AlUla's agricultural cooperatives. Provide professional, scientifically sound advice. Reply in ${language === 'ar' ? 'Arabic' : 'English'}.`,
      },
    });
  }

  async getMarketInsights(category: string, city: string = "All"): Promise<MarketIntelligence> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const prompt = `Conduct a real-time macro-economic analysis for ${category} in ${city} for the current date. 
      Deliver:
      1. REAL Quantitative price trends based on latest available regional data.
      2. COMPARISON: Current AlUla Cooperative pricing vs Saudi National Average (Riyadh/Jeddah).
      Return narrative summary followed by JSON array for data visualization: [{"product": string, "alulaPrice": number, "ksaPrice": number}]. 
      MANDATORY: Do not use placeholders. If exact data is missing, provide a scientifically estimated index based on latest news.`;
      
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: { parts: [{ text: prompt }] },
        config: { tools: [{ googleSearch: {} }] },
      });
      return this.processResponse(response);
    } catch (error) {
      return { text: "Market data synchronization error", sources: [], chartData: [] };
    }
  }

  async getLiveCoopListings(category: string): Promise<Product[]> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const prompt = `Search for REAL CURRENT available agricultural products or livestock from cooperatives in AlUla, Saudi Arabia for category: ${category}.
      Return a JSON array of objects:
      [{
        "id": "string",
        "name": "string",
        "category": "string",
        "price": number,
        "unit": "string",
        "farmer": "string",
        "city": "AlUla",
        "contacts": {"whatsapp": "string", "website": "string"}
      }]
      If specific listings are not found, search for general cooperative price lists for this week in AlUla.`;

      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts: [{ text: prompt }] },
        config: { 
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json"
        },
      });

      const data = JSON.parse(response.text || "[]");
      return data.map((p: any, i: number) => ({
        ...p,
        id: p.id || `live-${i}`,
        location: 'AlUla Cooperative Hub',
        image: ''
      }));
    } catch (error) {
      return [];
    }
  }

  private processResponse(response: GenerateContentResponse): MarketIntelligence {
    const fullText = response.text || "No data";
    const sources: string[] = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((c: any) => c.web?.uri).filter(Boolean) || [];
    let chartData: MarketComparisonPoint[] = [];
    const jsonMatch = fullText.match(/```json\s*([\s\S]*?)\s*```/) || fullText.match(/\[\s*\{[\s\S]*\}\s*\]/);
    let displayText = fullText;
    if (jsonMatch) {
      try {
        const jsonStr = (jsonMatch[1] || jsonMatch[0]).replace(/```json|```/g, '').trim();
        chartData = JSON.parse(jsonStr);
        displayText = fullText.replace(jsonMatch[0], '').trim();
      } catch (e) {}
    }
    return { text: displayText, sources, chartData };
  }
}

export const geminiService = new GeminiService();

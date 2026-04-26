import {GoogleGenAI, Modality} from "@google/genai";

const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY || ""});

export type ServiceType = 
  | "accommodation" 
  | "local_operators" 
  | "experiences" 
  | "hidden_gems" 
  | "tourist_guides" 
  | "workshops" 
  | "must_visit"
  | "home_stay";

export type SearchMode = "service" | "city_guide" | "destination_guide";

export interface IntelligenceRequest {
  location: string;
  mode: SearchMode;
  serviceType?: ServiceType;
  subType?: string;
  query?: string;
  loadMore?: boolean;
}

export async function getTourismIntelligence(request: IntelligenceRequest, userLocation?: {lat: number, lng: number}) {
  const { location, mode, serviceType, subType, query, loadMore } = request;
  
  let prompt = "";
  let tools: any[] = [{ googleSearch: {} }];
  
  if (mode === "service") {
    const serviceLabels: Record<ServiceType, string> = {
      accommodation: `accommodations${subType ? ` (specifically: ${subType})` : ' (hotels, boutique, hostels, unique stays)'}`,
      local_operators: "local operators (tour companies, transport, rentals)",
      experiences: `experiences and activities${query ? ` related to "${query}"` : ''}`,
      hidden_gems: "hidden gems and off-the-beaten-path locations",
      tourist_guides: "tourist guides (history, culture, adventure, etc.)",
      workshops: `workshops (gastronomy, crafts, local skills)${query ? ` related to "${query}"` : ''}`,
      must_visit: "must-visit landmarks and attractions",
      home_stay: "home stays (local family stays, traditional houses, community-based tourism)"
    };
    
    prompt = `Act as a Tourism Intelligence Engine. Analyze ${location} for ${serviceLabels[serviceType!]}. 
    Search the web, Instagram, TikTok, and Google Maps to find the most relevant, trending, and highly-rated options.
    ${loadMore ? "Provide 5 ADDITIONAL unique recommendations that were not likely covered in a previous general search. Focus on deep-dive or niche options." : "Provide a detailed breakdown including:"}
    1. ${loadMore ? "5 New Recommendations" : "Top recommendations"} with descriptions.
    2. Social media sentiment (what people are saying on Instagram/TikTok).
    3. Practical tips (best time to visit, booking advice).
    4. Price ranges and categories.
    Format the output in clean Markdown.`;
  } else if (mode === "city_guide") {
    prompt = `Create a comprehensive City Guide for ${location}. 
    Incorporate real-time data from the web, social media (Instagram/TikTok trends), and Google Maps.
    The guide should include:
    - A brief overview/vibe of the city.
    - Top 5 Must-Visit spots.
    - Best neighborhoods to stay in.
    - Local food scene highlights.
    - A suggested 24-hour itinerary.
    - Current trending events or seasonal advice.
    Format the output in clean Markdown with clear headings.`;
  } else if (mode === "destination_guide") {
    prompt = `Create a deep-dive Destination Guide for ${location} (region/country/area). 
    Synthesize intelligence from web searches, social media trends, and geographic data.
    Include:
    - Regional highlights and diversity.
    - Best way to get around.
    - Cultural etiquette and local secrets.
    - Top 3 cities/towns within the destination to explore.
    - Seasonal "intelligence" (when to go for what).
    - Safety and sustainability tips.
    Format the output in clean Markdown with clear headings.`;
  }

  const config: any = {
    tools,
  };

  if (userLocation) {
    config.toolConfig = {
      retrievalConfig: {
        latLng: {
          latitude: userLocation.lat,
          longitude: userLocation.lng
        }
      }
    };
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config
  });

  return {
    text: response.text,
    grounding: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  };
}

import { GoogleGenAI } from "@google/genai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const generateLessonPlan = async (language: string, level: string, topic: string, model: string = "gemini-3-flash-preview") => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model,
    contents: `Sortu ikasgai-plan zehatz bat ${language}ko irakasle batentzat. 
    Maila: ${level}. 
    Gaia: ${topic}. 
    Erantzuna euskaraz eman (irakaslearen argibideak) baina materiala ${language}z.
    Sartu: helburuak, beharrezko materialak, beroketa-jarduera bat, azalpen gramatikala/hiztegia, jarduera praktiko bat eta etxeko lanak.`,
  });
  return response.text;
};

export const generateExercises = async (language: string, level: string, topic: string, type: 'multiple_choice' | 'fill_in_blanks' | 'translation', model: string = "gemini-3-flash-preview") => {
  const ai = getAI();
  const typeText = {
    multiple_choice: 'aukera anitzekoak',
    fill_in_blanks: 'hutsuneak betetzekoak',
    translation: 'itzulpenak'
  }[type];

  const response = await ai.models.generateContent({
    model,
    contents: `Sortu 5 ${typeText} ariketa ${language}ko ikasleentzat. 
    Maila: ${level}. 
    Gaia: ${topic}. 
    Eman soluzioak amaieran. Irakaslearentzako testua euskaraz izan dadila.`,
  });
  return response.text;
};

export const suggestActivities = async (language: string, level: string, topic: string, model: string = "gemini-3-flash-preview") => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model,
    contents: `Proposatu 3 jolas edo jarduera ludiko ${language} irakasteko. 
    Maila: ${level}. 
    Gaia: ${topic}. 
    Ahozko komunikazioan eta parte-hartze aktiboan zentratu. Azalpenak euskaraz eman.`,
  });
  return response.text;
};

export const generateReading = async (language: string, level: string, topic: string, model: string = "gemini-3-flash-preview") => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model,
    contents: `Sortu irakurketa testu bat ${language}z. 
    Maila: ${level}. 
    Gaia: ${topic}. 
    Testuaren ondoren, ulermenari buruzko 3 galdera egin. Irakaslearentzako sarrera euskaraz izan dadila.`,
  });
  return response.text;
};

export const generateVocabulary = async (language: string, level: string, topic: string, model: string = "gemini-3-flash-preview") => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model,
    contents: `Sortu hiztegi zerrenda bat ${language}z. 
    Maila: ${level}. 
    Gaia: ${topic}. 
    Sartu hitza, bere definizioa eta adibide bat. Azalpenak euskaraz eman.`,
  });
  return response.text;
};

export const startChat = (systemInstruction: string, model: string = "gemini-3.1-pro-preview") => {
  const ai = getAI();
  return ai.chats.create({
    model,
    config: {
      systemInstruction,
    },
  });
};


import { GoogleGenAI, Modality, GenerateContentResponse, Type } from "@google/genai";
import type { ImagePart } from '../types';
import { EDITING_MODEL, PANELS_COUNT } from '../constants';

const fileToGenerativePart = (base64Data: string, mimeType: string): ImagePart => {
    return {
        inlineData: {
            data: base64Data,
            mimeType,
        },
    };
};

const extractImagePart = (response: GenerateContentResponse): ImagePart => {
    const content = response.candidates?.[0]?.content;
    
    if (content?.parts) {
        for (const part of content.parts) {
            if (part.inlineData) {
                return part as ImagePart;
            }
        }
    }

    // If we reach here, something went wrong. Provide detailed diagnostics.
    console.error("Failed to extract image part from response:", JSON.stringify(response, null, 2));
    
    const blockReason = response.promptFeedback?.blockReason;
    if (blockReason) {
        throw new Error(`Request was blocked by the API. Reason: ${blockReason}`);
    }
    
    const finishReason = response.candidates?.[0]?.finishReason;
    if (finishReason && finishReason !== 'STOP') {
        throw new Error(`Image generation failed. Reason from API: ${finishReason}`);
    }

    throw new Error("No valid image part found in the API response.");
};

export const generateImageFromText = async (ai: GoogleGenAI, prompt: string): Promise<ImagePart> => {
    const textPart = {
        text: `Generate a full body, family-friendly reference portrait of ${prompt}, in a vibrant comic book style. The background should be simple to ensure the character is the focus.`
    };

    const response = await ai.models.generateContent({
        model: EDITING_MODEL,
        contents: {
            parts: [textPart]
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        }
    });
    return extractImagePart(response);
};

export const generateConsistentPanel = async (ai: GoogleGenAI, characterImage: ImagePart, panelPrompt: string): Promise<ImagePart> => {
    const textPart = {
        text: `Create a family-friendly comic book panel featuring the character from the provided reference image. Scene: ${panelPrompt}. It is crucial to maintain the character's appearance (hair, face, clothing) from the reference image. The style should be vibrant comic book art. Show the full scene, not just a portrait.`
    };
    
    const response = await ai.models.generateContent({
        model: EDITING_MODEL,
        contents: {
            parts: [characterImage, textPart]
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        }
    });
    return extractImagePart(response);
};

export const editPanel = async (ai: GoogleGenAI, originalImage: ImagePart, editPrompt: string): Promise<ImagePart> => {
    const textPart = {
        text: `Perform a safe-for-work edit on the image based on this instruction: "${editPrompt}". It is very important to keep all other details and the overall comic book style exactly the same.`
    };

    const response = await ai.models.generateContent({
        model: EDITING_MODEL,
        contents: {
            parts: [originalImage, textPart]
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        }
    });

    return extractImagePart(response);
};

export const fuseProduct = async (ai: GoogleGenAI, panelImage: ImagePart, productImage: ImagePart, fusePrompt: string): Promise<ImagePart> => {
    const textPart = {
        text: `Integrate the product (second image) into the comic panel scene (first image). ${fusePrompt}. This should be a safe-for-work integration. Adjust lighting and shadows to match the scene naturally. The final image must retain the comic book style.`
    };

    const response = await ai.models.generateContent({
        model: EDITING_MODEL,
        contents: {
            parts: [panelImage, productImage, textPart]
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        }
    });

    return extractImagePart(response);
};

export const generateStoryPrompts = async (ai: GoogleGenAI, characterDescription: string): Promise<string[]> => {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Create a ${PANELS_COUNT}-panel comic strip story arc for the following character: "${characterDescription}". Provide a short, one-sentence prompt for each panel. The story should have a clear beginning, middle, and end.`,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    story_prompts: {
                        type: Type.ARRAY,
                        description: `An array of exactly ${PANELS_COUNT} short, descriptive comic panel prompts.`,
                        items: {
                            type: Type.STRING
                        }
                    }
                },
                required: ['story_prompts']
            },
        },
    });

    try {
        const json = JSON.parse(response.text);
        if (json.story_prompts && Array.isArray(json.story_prompts) && json.story_prompts.length === PANELS_COUNT) {
            return json.story_prompts;
        }
    } catch (e) {
        console.error("Failed to parse story prompts JSON:", e, "Raw text:", response.text);
        throw new Error("Could not parse the story suggestion from the AI.");
    }
    
    throw new Error("The AI returned an invalid format for story prompts.");
};

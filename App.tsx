
import React, { useState, useCallback } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Header } from './components/Header';
import { CharacterCreator } from './components/CharacterCreator';
import { StoryEditor } from './components/StoryEditor';
import { ComicStrip } from './components/ComicStrip';
import { Footer } from './components/Footer';
import type { Panel, ImagePart } from './types';
import { generateImageFromText, generateConsistentPanel, editPanel, fuseProduct, generateStoryPrompts } from './services/geminiService';
import { FALLBACK_IMAGE_URL, PANELS_COUNT } from './constants';
import { FinalComicDisplay } from './components/FinalComicDisplay';

const combineImagesIntoComic = (panelImageUrls: string[]): Promise<ImagePart> => {
    return new Promise((resolve, reject) => {
        const PANEL_SIZE = 512;
        const GAP = 15;
        const BORDER_WIDTH = 4;
        const OUTER_BORDER_WIDTH = 8;

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return reject(new Error('Could not get canvas context'));
        }

        const totalWidth = (PANEL_SIZE * 2) + GAP + (OUTER_BORDER_WIDTH * 2);
        const totalHeight = (PANEL_SIZE * 2) + GAP + (OUTER_BORDER_WIDTH * 2);

        canvas.width = totalWidth;
        canvas.height = totalHeight;

        ctx.fillStyle = '#111827'; // bg-gray-900
        ctx.fillRect(0, 0, totalWidth, totalHeight);

        const images: HTMLImageElement[] = panelImageUrls.map(url => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.src = url;
            return img;
        });

        const allImagesLoaded = images.map(img => new Promise((res, rej) => {
            img.onload = res;
            img.onerror = rej;
        }));

        Promise.all(allImagesLoaded).then(() => {
            const positions = [
                { x: OUTER_BORDER_WIDTH, y: OUTER_BORDER_WIDTH },
                { x: OUTER_BORDER_WIDTH + PANEL_SIZE + GAP, y: OUTER_BORDER_WIDTH },
                { x: OUTER_BORDER_WIDTH, y: OUTER_BORDER_WIDTH + PANEL_SIZE + GAP },
                { x: OUTER_BORDER_WIDTH + PANEL_SIZE + GAP, y: OUTER_BORDER_WIDTH + PANEL_SIZE + GAP },
            ];
            
            ctx.strokeStyle = 'black';

            // Draw outer border
            ctx.lineWidth = OUTER_BORDER_WIDTH;
            ctx.strokeRect(OUTER_BORDER_WIDTH / 2, OUTER_BORDER_WIDTH / 2, totalWidth - OUTER_BORDER_WIDTH, totalHeight - OUTER_BORDER_WIDTH);

            // Draw images and their borders
            images.forEach((img, i) => {
                const pos = positions[i];
                ctx.drawImage(img, pos.x, pos.y, PANEL_SIZE, PANEL_SIZE);
                ctx.lineWidth = BORDER_WIDTH;
                ctx.strokeRect(pos.x, pos.y, PANEL_SIZE, PANEL_SIZE);
            });

            const dataUrl = canvas.toDataURL('image/png');
            const base64Data = dataUrl.split(',')[1];
            
            resolve({
                inlineData: {
                    data: base64Data,
                    mimeType: 'image/png'
                }
            });
        }).catch(() => {
            reject(new Error("Failed to load panel images for final comic generation."));
        });
    });
};


const App: React.FC = () => {
    const [apiKey, setApiKey] = useState<string>(process.env.API_KEY || "");
    const [ai, setAi] = useState<GoogleGenAI | null>(null);

    const [characterDescription, setCharacterDescription] = useState<string>("A brave female astronaut named Nana with short pink hair");
    const [characterImage, setCharacterImage] = useState<ImagePart | null>(null);
    
    const [panelPrompts, setPanelPrompts] = useState<string[]>([
        "Nana floating in space, looking at a distant galaxy",
        "Nana landing on a mysterious alien planet with purple flora",
        "Nana discovering a strange, glowing blue flower",
        "Nana holding the flower, smiling at her discovery"
    ]);

    const [comicPanels, setComicPanels] = useState<Panel[]>(
        Array(PANELS_COUNT).fill(null).map((_, i) => ({
            id: i,
            status: 'idle',
            imageUrl: null,
            prompt: panelPrompts[i],
            editPrompt: ''
        }))
    );
    
    const [productImage, setProductImage] = useState<ImagePart | null>(null);
    const [productPanelIndex, setProductPanelIndex] = useState<number>(2); // Default to panel 3
    const [isGenerating, setIsGenerating] = useState(false);
    const [isSuggestingStory, setIsSuggestingStory] = useState(false);
    const [isGeneratingFinalComic, setIsGeneratingFinalComic] = useState(false);
    const [finalComicImage, setFinalComicImage] = useState<ImagePart | null>(null);
    const [globalError, setGlobalError] = useState<string | null>(null);

    const isBusy = isGenerating || isSuggestingStory || isGeneratingFinalComic;
    
    const initializeAi = useCallback(() => {
        if (apiKey) {
            try {
                const genAI = new GoogleGenAI({ apiKey });
                setAi(genAI);
                setGlobalError(null);
            } catch(error) {
                console.error("Failed to initialize GoogleGenAI:", error);
                setGlobalError("Failed to initialize AI. Please check the API key.");
            }
        }
    }, [apiKey]);
    
    React.useEffect(() => {
        if(process.env.API_KEY) {
            initializeAi();
        }
    }, [initializeAi]);

    // Sync comic panel prompts with the main panelPrompts state
    React.useEffect(() => {
        setComicPanels(prevPanels => 
            prevPanels.map((panel, index) => ({
                ...panel,
                prompt: panelPrompts[index],
            }))
        );
    }, [panelPrompts]);


    const handleCharacterGeneration = async () => {
        if (!ai) {
            setGlobalError("AI not initialized. Please provide an API key.");
            return;
        }
        setGlobalError(null);
        setIsGenerating(true);
        setCharacterImage(null);
        try {
            const result = await generateImageFromText(ai, `A full body reference portrait of ${characterDescription}, in a vibrant comic book style.`);
            if (result) {
                setCharacterImage(result);
            } else {
                throw new Error("Failed to generate character image.");
            }
        } catch (error) {
            console.error(error);
            setGlobalError("Character generation failed. Please try again.");
            setCharacterImage({ inlineData: { data: FALLBACK_IMAGE_URL, mimeType: 'image/png' }});
        } finally {
            setIsGenerating(false);
        }
    };

    const handleStorySuggestion = async () => {
        if (!ai) {
            setGlobalError("AI not initialized.");
            return;
        }
        if (!characterDescription) {
            setGlobalError("Please provide a character description first.");
            return;
        }
        setGlobalError(null);
        setIsSuggestingStory(true);
        try {
            const prompts = await generateStoryPrompts(ai, characterDescription);
            setPanelPrompts(prompts);
        } catch (error) {
            console.error("Failed to suggest story:", error);
            setGlobalError("Failed to suggest a story. Please try again.");
        } finally {
            setIsSuggestingStory(false);
        }
    };

    const handleComicGeneration = async () => {
        if (!ai) {
            setGlobalError("AI not initialized. Please provide an API key.");
            return;
        }
        if (!characterImage) {
            setGlobalError("Please generate a character first.");
            return;
        }
        setGlobalError(null);
        setIsGenerating(true);
        setFinalComicImage(null); // Reset final comic if generating new panels
        setComicPanels(prev => prev.map(p => ({ ...p, status: 'loading', imageUrl: null })));

        for (let i = 0; i < PANELS_COUNT; i++) {
            try {
                setComicPanels(prev => prev.map((p, index) => index === i ? { ...p, status: 'loading' } : p));
                
                let currentPanelImage = await generateConsistentPanel(ai, characterImage, panelPrompts[i]);

                if (productImage && i === productPanelIndex) { // Fuse product in selected panel
                    currentPanelImage = await fuseProduct(ai, currentPanelImage, productImage, "Integrate the product naturally into the scene.");
                }

                setComicPanels(prev => prev.map((p, index) => index === i ? { ...p, status: 'success', imageUrl: `data:${currentPanelImage.inlineData.mimeType};base64,${currentPanelImage.inlineData.data}` } : p));
            } catch (error) {
                console.error(`Failed to generate panel ${i + 1}:`, error);
                setComicPanels(prev => prev.map((p, index) => index === i ? { ...p, status: 'error', imageUrl: FALLBACK_IMAGE_URL } : p));
            }
        }
        setIsGenerating(false);
    };

    const handlePanelEdit = async (panelId: number, editPrompt: string) => {
        if (!ai) {
            setGlobalError("AI not initialized.");
            return;
        }
        const panel = comicPanels[panelId];
        if (!panel.imageUrl || !editPrompt) return;

        setComicPanels(prev => prev.map(p => p.id === panelId ? { ...p, status: 'loading' } : p));
        setFinalComicImage(null); // Reset final comic if a panel is edited
        
        try {
            const base64Data = panel.imageUrl.split(',')[1];
            const originalImage: ImagePart = { inlineData: { data: base64Data, mimeType: 'image/png' } };

            const editedImage = await editPanel(ai, originalImage, editPrompt);
            setComicPanels(prev => prev.map(p => p.id === panelId ? { ...p, status: 'success', imageUrl: `data:${editedImage.inlineData.mimeType};base64,${editedImage.inlineData.data}` } : p));
        } catch (error) {
            console.error(`Failed to edit panel ${panelId + 1}:`, error);
            setComicPanels(prev => prev.map(p => p.id === panelId ? { ...p, status: 'error' } : p));
        }
    };
    
    const handleEditPromptChange = (id: number, prompt: string) => {
        setComicPanels(panels => panels.map(p => p.id === id ? { ...p, editPrompt: prompt } : p));
    };

    const handleFinalComicGeneration = async () => {
        const successfulPanels = comicPanels.filter(p => p.status === 'success' && p.imageUrl);
        if (successfulPanels.length !== PANELS_COUNT) {
            setGlobalError(`You need all ${PANELS_COUNT} panels to be generated successfully first.`);
            return;
        }
        
        setGlobalError(null);
        setIsGeneratingFinalComic(true);
        setFinalComicImage(null);
    
        try {
            const panelImageUrls: string[] = successfulPanels.map(panel => panel.imageUrl!);
            const finalImage = await combineImagesIntoComic(panelImageUrls);
            setFinalComicImage(finalImage);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            console.error("Failed to generate final comic:", error);
            setGlobalError(`Failed to generate the final comic image. ${errorMessage}`);
        } finally {
            setIsGeneratingFinalComic(false);
        }
    };

    return (
        <div className="bg-gray-900 text-white min-h-screen font-sans">
            <Header />
            <main className="container mx-auto px-4 py-8">
                {globalError && <div className="bg-red-500/20 border border-red-500 text-red-300 p-4 rounded-lg mb-6 text-center">{globalError}</div>}
                
                {!process.env.API_KEY && !ai && (
                    <div className="bg-gray-800 p-6 rounded-lg mb-8 text-center">
                        <h2 className="text-2xl font-bold mb-3 text-indigo-400">Welcome to StoryWeaver</h2>
                        <p className="text-gray-400 mb-4">Please enter your Google Gemini API key to begin.</p>
                        <div className="flex justify-center items-center gap-2">
                           <input
                                type="password"
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                placeholder="Enter your API Key"
                                className="bg-gray-700 border border-gray-600 rounded-md p-2 w-full max-w-sm text-center"
                            />
                            <button onClick={initializeAi} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-md transition-colors">
                                Set Key
                            </button>
                        </div>
                    </div>
                )}


                {ai && (
                    <div className="space-y-12">
                        <CharacterCreator
                            description={characterDescription}
                            setDescription={setCharacterDescription}
                            onGenerate={handleCharacterGeneration}
                            onSuggestStory={handleStorySuggestion}
                            isGenerating={isGenerating}
                            isSuggesting={isSuggestingStory}
                            isBusy={isBusy}
                            characterImage={characterImage}
                        />

                        <StoryEditor
                            panelPrompts={panelPrompts}
                            setPanelPrompts={setPanelPrompts}
                            onProductImageChange={setProductImage}
                            productImage={productImage}
                            productPanelIndex={productPanelIndex}
                            onProductPanelIndexChange={setProductPanelIndex}
                        />

                        <div className="text-center">
                            <button
                                onClick={handleComicGeneration}
                                disabled={isBusy || !characterImage}
                                className="bg-green-600 hover:bg-green-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-bold py-4 px-8 rounded-lg text-xl shadow-lg transform hover:scale-105 transition-all"
                            >
                                {isGenerating ? 'Weaving Your Story...' : 'Generate Comic'}
                            </button>
                        </div>
                        
                        <ComicStrip
                            panels={comicPanels}
                            onEdit={handlePanelEdit}
                            onEditPromptChange={handleEditPromptChange}
                            isGenerating={isBusy}
                        />

                        <FinalComicDisplay
                            onGenerate={handleFinalComicGeneration}
                            isGenerating={isGeneratingFinalComic}
                            finalImage={finalComicImage}
                            isDisabled={isBusy || comicPanels.some(p => p.status !== 'success')}
                        />
                    </div>
                )}
            </main>
            <Footer />
        </div>
    );
};

export default App;

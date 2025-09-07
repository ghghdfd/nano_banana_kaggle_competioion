
import React from 'react';
import type { ImagePart } from '../types';
import { Loader } from './Loader';

interface CharacterCreatorProps {
    description: string;
    setDescription: (desc: string) => void;
    onGenerate: () => void;
    onSuggestStory: () => void;
    isGenerating: boolean;
    isSuggesting: boolean;
    isBusy: boolean;
    characterImage: ImagePart | null;
}

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
    description,
    setDescription,
    onGenerate,
    onSuggestStory,
    isGenerating,
    isSuggesting,
    isBusy,
    characterImage,
}) => {
    return (
        <section className="bg-gray-800 p-6 rounded-lg shadow-xl">
            <h2 className="text-2xl font-bold mb-4 text-indigo-400 border-b-2 border-indigo-500/30 pb-2">Step 1: Create Your Character</h2>
            <div className="grid md:grid-cols-2 gap-6 items-center">
                <div>
                    <label htmlFor="character-desc" className="block text-sm font-medium text-gray-300 mb-2">Character Description</label>
                    <textarea
                        id="character-desc"
                        rows={3}
                        className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="e.g., A cheerful robot with a sunflower growing from its head"
                    />
                    <div className="mt-4 space-y-2">
                         <button
                            onClick={onGenerate}
                            disabled={isBusy || !description}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition-colors"
                        >
                            {isGenerating ? 'Generating...' : 'Generate Character'}
                        </button>
                        <button
                            onClick={onSuggestStory}
                            disabled={isBusy || !description}
                            className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition-colors"
                        >
                            {isSuggesting ? 'Suggesting...' : 'Suggest Story From Description'}
                        </button>
                    </div>
                </div>
                <div className="flex justify-center items-center bg-gray-900/50 rounded-lg h-64 border-2 border-dashed border-gray-600">
                    {isGenerating && !characterImage && <Loader text="Creating Character..." />}
                    {characterImage && (
                        <img
                            src={`data:${characterImage.inlineData.mimeType};base64,${characterImage.inlineData.data}`}
                            alt="Generated Character"
                            className="object-contain h-full w-full rounded-lg p-2"
                        />
                    )}
                    {!isGenerating && !characterImage && <p className="text-gray-500">Your character appears here</p>}
                </div>
            </div>
        </section>
    );
};

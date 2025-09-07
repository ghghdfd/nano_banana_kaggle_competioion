
import React from 'react';
import type { ImagePart } from '../types';
import { Loader } from './Loader';

interface FinalComicDisplayProps {
    onGenerate: () => void;
    isGenerating: boolean;
    finalImage: ImagePart | null;
    isDisabled: boolean;
}

export const FinalComicDisplay: React.FC<FinalComicDisplayProps> = ({
    onGenerate,
    isGenerating,
    finalImage,
    isDisabled
}) => {
    return (
        <section className="mt-12 bg-gray-800 p-6 rounded-lg shadow-xl">
            <h2 className="text-2xl font-bold mb-4 text-indigo-400 border-b-2 border-indigo-500/30 pb-2">Step 4: Finalize Your Comic</h2>
            <div className="text-center mb-6">
                 <p className="text-gray-400 mb-4">Combine all four panels into a single comic strip image.</p>
                <button
                    onClick={onGenerate}
                    disabled={isDisabled || isGenerating}
                    className="bg-green-600 hover:bg-green-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-lg text-lg shadow-md transform hover:scale-105 transition-all"
                >
                    {isGenerating ? 'Assembling Comic...' : 'Generate Final Comic'}
                </button>
            </div>
            <div className="flex justify-center items-center bg-gray-900/50 rounded-lg min-h-[400px] border-2 border-dashed border-gray-600 p-4">
                {isGenerating && <Loader text="Building final image..." />}
                {finalImage && !isGenerating && (
                    <img
                        src={`data:${finalImage.inlineData.mimeType};base64,${finalImage.inlineData.data}`}
                        alt="Final Comic Strip"
                        className="object-contain max-h-[80vh] max-w-full rounded-lg"
                    />
                )}
                {!isGenerating && !finalImage && <p className="text-gray-500">Your final comic page will appear here</p>}
            </div>
        </section>
    );
};


import React, { useCallback } from 'react';
import type { ImagePart } from '../types';
import { PANELS_COUNT } from '../constants';

interface StoryEditorProps {
    panelPrompts: string[];
    setPanelPrompts: (prompts: string[]) => void;
    onProductImageChange: (file: ImagePart | null) => void;
    productImage: ImagePart | null;
    productPanelIndex: number;
    onProductPanelIndexChange: (index: number) => void;
}

export const StoryEditor: React.FC<StoryEditorProps> = ({ 
    panelPrompts, 
    setPanelPrompts, 
    onProductImageChange, 
    productImage,
    productPanelIndex,
    onProductPanelIndexChange
}) => {
    const handlePromptChange = (index: number, value: string) => {
        const newPrompts = [...panelPrompts];
        newPrompts[index] = value;
        setPanelPrompts(newPrompts);
    };

    const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = (reader.result as string).split(',')[1];
                onProductImageChange({ inlineData: { data: base64String, mimeType: file.type } });
            };
            reader.readAsDataURL(file);
        }
    }, [onProductImageChange]);

    return (
        <section className="bg-gray-800 p-6 rounded-lg shadow-xl">
            <h2 className="text-2xl font-bold mb-4 text-indigo-400 border-b-2 border-indigo-500/30 pb-2">Step 2: Craft Your Story</h2>
            <div className="grid lg:grid-cols-2 gap-8">
                <div>
                    <h3 className="text-lg font-semibold mb-3 text-gray-300">Panel Prompts</h3>
                    <div className="space-y-4">
                        {Array.from({ length: PANELS_COUNT }).map((_, index) => (
                            <div key={index}>
                                <label htmlFor={`panel-prompt-${index + 1}`} className="block text-sm font-medium text-gray-400 mb-1">Panel {index + 1}</label>
                                <input
                                    type="text"
                                    id={`panel-prompt-${index + 1}`}
                                    className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                                    value={panelPrompts[index]}
                                    onChange={(e) => handlePromptChange(index, e.target.value)}
                                />
                            </div>
                        ))}
                    </div>
                </div>
                <div>
                     <h3 className="text-lg font-semibold mb-3 text-gray-300">Product Placement (Optional)</h3>
                     <p className="text-sm text-gray-400 mb-3">Upload a product image to be featured in a chosen panel.</p>
                     <div className="space-y-4">
                        <div className="flex justify-center items-center bg-gray-900/50 rounded-lg h-48 border-2 border-dashed border-gray-600 p-4">
                            {!productImage ? (
                                <input
                                    type="file"
                                    accept="image/png, image/jpeg"
                                    onChange={handleFileChange}
                                    className="text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700"
                                />
                            ) : (
                                <div className="relative">
                                    <img
                                        src={`data:${productImage.inlineData.mimeType};base64,${productImage.inlineData.data}`}
                                        alt="Uploaded Product"
                                        className="object-contain h-40 w-auto rounded"
                                    />
                                    <button
                                        onClick={() => onProductImageChange(null)}
                                        className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full h-6 w-6 flex items-center justify-center text-xs font-bold"
                                    >
                                        X
                                    </button>
                                </div>
                            )}
                        </div>

                        {productImage && (
                             <div>
                                <label htmlFor="product-panel-select" className="block text-sm font-medium text-gray-400 mb-1">
                                    Feature product in:
                                </label>
                                <select
                                    id="product-panel-select"
                                    value={productPanelIndex}
                                    onChange={(e) => onProductPanelIndexChange(Number(e.target.value))}
                                    className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                                >
                                    {Array.from({ length: PANELS_COUNT }).map((_, index) => (
                                        <option key={index} value={index}>
                                            Panel {index + 1}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
};

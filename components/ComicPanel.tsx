
import React from 'react';
import type { Panel } from '../types';
import { Loader } from './Loader';

interface ComicPanelProps {
    panel: Panel;
    onEdit: (panelId: number, editPrompt: string) => void;
    onEditPromptChange: (panelId: number, prompt: string) => void;
    isGenerating: boolean;
}

const PanelOverlay: React.FC<{ status: Panel['status'] }> = ({ status }) => {
    if (status !== 'loading' && status !== 'error') return null;

    return (
        <div className="absolute inset-0 bg-black/70 flex justify-center items-center rounded-lg">
            {status === 'loading' && <Loader text="Generating..." />}
            {status === 'error' && (
                <div className="text-center text-red-400">
                    <p className="font-bold">Error</p>
                    <p className="text-sm">Could not generate panel.</p>
                </div>
            )}
        </div>
    );
};

export const ComicPanel: React.FC<ComicPanelProps> = ({ panel, onEdit, onEditPromptChange, isGenerating }) => {
    const handleEditClick = () => {
        if (panel.editPrompt) {
            onEdit(panel.id, panel.editPrompt);
        }
    };
    
    return (
        <div className="bg-gray-800 rounded-lg shadow-lg flex flex-col">
            <div className="aspect-square w-full bg-gray-700 rounded-t-lg relative overflow-hidden">
                <p className="absolute top-2 left-2 bg-black/50 text-white text-xs font-bold px-2 py-1 rounded">
                    Panel {panel.id + 1}
                </p>
                {panel.imageUrl ? (
                    <img src={panel.imageUrl} alt={`Comic panel ${panel.id + 1}`} className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <span className="text-gray-500">...</span>
                    </div>
                )}
                <PanelOverlay status={panel.status} />
            </div>
            <div className="p-3">
                <p className="text-xs text-gray-400 mb-2 truncate" title={panel.prompt}>{panel.prompt}</p>
                 <div className="flex gap-2">
                    <input
                        type="text"
                        placeholder="Edit panel (e.g., 'make it night')"
                        value={panel.editPrompt}
                        onChange={(e) => onEditPromptChange(panel.id, e.target.value)}
                        disabled={isGenerating || panel.status === 'loading' || !panel.imageUrl}
                        className="w-full text-xs bg-gray-700 border border-gray-600 rounded-md p-1.5 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition disabled:opacity-50"
                    />
                    <button
                        onClick={handleEditClick}
                        disabled={isGenerating || panel.status === 'loading' || !panel.editPrompt || !panel.imageUrl}
                        className="text-xs bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-500 text-white font-semibold py-1 px-3 rounded-md transition-colors"
                    >
                        Edit
                    </button>
                </div>
            </div>
        </div>
    );
};

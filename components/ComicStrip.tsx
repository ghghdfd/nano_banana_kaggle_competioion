
import React from 'react';
import type { Panel } from '../types';
import { ComicPanel } from './ComicPanel';
import { PANELS_COUNT } from '../constants';

interface ComicStripProps {
    panels: Panel[];
    onEdit: (panelId: number, editPrompt: string) => void;
    onEditPromptChange: (panelId: number, prompt: string) => void;
    isGenerating: boolean;
}

export const ComicStrip: React.FC<ComicStripProps> = ({ panels, onEdit, onEditPromptChange, isGenerating }) => {
    return (
        <section>
            <h2 className="text-2xl font-bold mb-6 text-center text-indigo-400">Step 3: Your Comic</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 bg-gray-900/50 p-4 rounded-lg border-2 border-gray-700">
                {panels.map((panel, index) => (
                    <ComicPanel
                        key={panel.id}
                        panel={panel}
                        onEdit={onEdit}
                        onEditPromptChange={onEditPromptChange}
                        isGenerating={isGenerating}
                    />
                ))}
            </div>
        </section>
    );
};


export type PanelStatus = 'idle' | 'loading' | 'success' | 'error';

export interface Panel {
  id: number;
  status: PanelStatus;
  imageUrl: string | null;
  prompt: string;
  editPrompt: string;
}

export interface ImagePart {
    inlineData: {
      data: string;
      mimeType: string;
    };
}

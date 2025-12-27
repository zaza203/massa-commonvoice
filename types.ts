
export interface Recording {
  id: string;
  itemId: number;
  itemText: string;
  audioUrl: string;
  sessionId: string;
  timestamp: number;
  type: 'word' | 'sentence';
}

export interface SessionRecording {
  itemId: number;
  recordings: {
    id: string;
    audioUrl: string;
    blob?: Blob;
    timestamp: number;
    uploaded: boolean;
  }[];
}

export type TabMode = 'words' | 'sentences';

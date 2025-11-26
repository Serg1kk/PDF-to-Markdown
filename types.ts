export enum AppStatus {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export interface ConversionResult {
  markdown: string;
  fileName: string;
}

export interface DragState {
  isDragging: boolean;
}
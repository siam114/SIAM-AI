export interface UploadedFileMeta {
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface DocumentExtractResult {
  file: UploadedFileMeta;
  extractedText: string;
  characterCount: number;
}

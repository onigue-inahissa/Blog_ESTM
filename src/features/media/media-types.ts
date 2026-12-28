export type MediaPolicyStatus = "not_implemented" | "implemented";

export interface MediaPolicy {
  status: MediaPolicyStatus;
  imageInputFormats: string[];
  imageOutputFormat: string;
  imageMaxBytes: number;
  imageMaxPixels: number;
  videoInputFormats: string[];
  videoOutputFormat: string;
  videoSourceMaxSeconds: number;
  videoFinalClipSeconds: number;
  videoMaxBytes: number;
  processingStates: string[];
  documentedErrors: number[];
}

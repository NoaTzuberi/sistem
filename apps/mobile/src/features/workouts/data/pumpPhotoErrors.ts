import axios from 'axios';
import { PhotoTooLargeError } from '../../privatePhotos/data/photoCompression';
import type { workoutCopy } from '../copy';

/** A failed Daily Pump pick / upload → her line (too large, offline, upload, unreadable). */
export function uploadErrorMessage(error: unknown, copy: (typeof workoutCopy)['he']): string {
  if (error instanceof PhotoTooLargeError) return copy.pumpPhoto.tooLarge;
  if (axios.isAxiosError(error)) {
    if (!error.response) return copy.pumpPhoto.offline;
    if (error.response.status === 413) return copy.pumpPhoto.tooLarge;
    return copy.pumpPhoto.uploadError;
  }
  return copy.pumpPhoto.readError;
}

import React from 'react';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

// Renders a ref'd view (e.g. ShareCard) to a PNG and pushes it through the
// native share sheet. This backs the "share as image" buttons on finished
// workouts/activities -- if it fails for some reason (permission quirk,
// low storage, whatever) we don't want that to blow up the screen the user
// was already on, so we just log and move on rather than throwing.
export async function shareViewAsImage(viewRef: React.RefObject<any>, dialogTitle = 'Share'): Promise<void> {
  try {
    const uri = await captureRef(viewRef, { format: 'png', quality: 0.9 });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle });
    }
  } catch (err) {
    console.warn('[shareImage] failed to capture/share view', err);
  }
}

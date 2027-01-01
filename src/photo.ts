// Photos are JPEG data URLs kept in local storage. The longest edge is capped at 1080 px and quality at 0.7 so one photo stays well below 1 MB. Progress shows the oldest photos and a delete button when the photo storage limit is reached.
const MAX_EDGE = 1080;
const QUALITY = 0.7;

export function photosSupported(): boolean {
  return true;
}

function isWeb(): boolean {
  return typeof document !== 'undefined';
}

/** Downscales an image element or data URL to a JPEG data URL for local storage. */
function shrink(source: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(null);
    img.onload = () => {
      const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', QUALITY));
    };
    img.src = source;
  });
}

/** Web fallback: opens the browser file picker and returns a downscaled JPEG data URL, or null when cancelled. */
function pickPhotoWeb(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const file = input.files && input.files[0];
      if (!file) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read failed'));
      reader.onload = () => {
        shrink(String(reader.result)).then(
          (dataUrl) => (dataUrl ? resolve(dataUrl) : reject(new Error('decode failed'))),
          () => reject(new Error('decode failed')),
        );
      };
      reader.readAsDataURL(file);
    };
    input.click();
  });
}

/** Opens the system photo library on the device and returns a JPEG data URL, or null when cancelled. */
async function pickPhotoNative(): Promise<string | null> {
  const ImagePicker = await import('expo-image-picker');
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error('permission denied');
  // expo-image-picker re-encodes at the given JPEG quality. It has no resize option without another package, so the edge cap applies to the web path.
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: QUALITY,
    base64: true,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (asset.base64) return `data:image/jpeg;base64,${asset.base64}`;
  if (asset.uri) return asset.uri;
  throw new Error('no image data');
}

export function pickPhoto(): Promise<string | null> {
  if (isWeb()) return pickPhotoWeb();
  return pickPhotoNative();
}

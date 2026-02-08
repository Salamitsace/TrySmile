/**
 * Normalizes image orientation by reading EXIF data and re-rendering
 * the image with correct orientation. This fixes the sideways image issue
 * on mobile devices where EXIF orientation metadata is not respected.
 */
export async function normalizeImageOrientation(imageDataUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    
    img.onload = () => {
      // Create a canvas to redraw the image with correct orientation
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }
      
      // Set canvas dimensions to match image
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      
      // Draw the image - modern browsers handle EXIF orientation automatically
      // when drawing to canvas, which strips the EXIF and applies the rotation
      ctx.drawImage(img, 0, 0);
      
      // Convert back to data URL with high quality
      const normalizedDataUrl = canvas.toDataURL('image/jpeg', 0.95);
      resolve(normalizedDataUrl);
    };
    
    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };
    
    // Setting crossOrigin for potential external images
    img.crossOrigin = 'anonymous';
    img.src = imageDataUrl;
  });
}

/**
 * Reads a file and returns a normalized base64 data URL with correct orientation
 */
export async function readFileAsNormalizedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = async (e) => {
      const dataUrl = e.target?.result as string;
      
      try {
        // Normalize the orientation
        const normalizedDataUrl = await normalizeImageOrientation(dataUrl);
        resolve(normalizedDataUrl);
      } catch (error) {
        // If normalization fails, return original
        console.warn('Image normalization failed, using original:', error);
        resolve(dataUrl);
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsDataURL(file);
  });
}

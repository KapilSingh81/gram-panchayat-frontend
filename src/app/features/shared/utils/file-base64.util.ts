/**
 * Converts a browser File into a Base64 data URI (`data:<mime>;base64,...`).
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Resolves a stored image/media value (`data:...`, raw Base64, full URL, or relative path)
 * into a browser-renderable `src` string.
 */
export function resolveMediaUrl(value?: string | null, backendOrigin = ''): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed) return '';

  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/9j/')) return `data:image/jpeg;base64,${trimmed}`;
  if (trimmed.startsWith('iVBORw0KGgo')) return `data:image/png;base64,${trimmed}`;
  if (trimmed.startsWith('UklGR')) return `data:image/webp;base64,${trimmed}`;

  return backendOrigin
    ? `${backendOrigin}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`
    : trimmed;
}

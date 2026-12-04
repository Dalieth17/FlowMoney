export const BACKGROUNDS = [
  { id: 'none', name: 'Sin imagen', description: 'Un espacio limpio para tus cifras.' },
  { id: 'forest', name: 'Bosque', description: 'Verde y luz natural.' },
  { id: 'mountains', name: 'Montañas', description: 'Horizontes tranquilos.' },
  { id: 'sea', name: 'Mar', description: 'Azules suaves y amplitud.' },
  { id: 'texture', name: 'Textura', description: 'Un detalle sutil y geométrico.' },
];
const KEY = 'flowmoney.background';
const customPattern = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
export function normalizeBackground(value = {}) {
  const custom =
    typeof value?.custom === 'string' && value.custom.length < 1600000 && customPattern.test(value.custom)
      ? value.custom
      : '';
  return {
    id: BACKGROUNDS.some((b) => b.id === value?.id) || (value?.id === 'custom' && custom) ? value.id : 'forest',
    intensity: Number.isFinite(value?.intensity) ? Math.min(15, Math.max(2, value.intensity)) : 4,
    custom,
  };
}
let current;
export function getBackground() {
  if (!current) {
    try {
      current = normalizeBackground(JSON.parse(localStorage.getItem(KEY)));
    } catch {
      current = normalizeBackground();
    }
  }
  return { ...current };
}
export function backgroundImage(value) {
  if (value.id === 'none') return 'none';
  if (value.id === 'texture') return 'repeating-linear-gradient(135deg, transparent 0 18px, var(--ink) 18px 19px)';
  if (value.id === 'custom') return `url("${value.custom}")`;
  return `url("/assets/images/${value.id}.webp")`;
}
export function applyBackground() {
  const value = getBackground();
  document.documentElement.style.setProperty('--app-background', backgroundImage(value));
  document.documentElement.style.setProperty('--background-image-opacity', value.intensity / 100);
}
export function setBackground(value) {
  const next = normalizeBackground(value);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    throw Error('No se pudo guardar el fondo. Libera espacio en el navegador o permite el almacenamiento.');
  }
  current = next;
  applyBackground();
}

export async function readBackgroundFile(file) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024)
    throw Error('Elige una imagen JPG, PNG o WebP de hasta 8 MB.');
  const source = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });
  const img = new Image();
  img.src = source;
  try {
    await img.decode();
  } catch {
    throw Error('La imagen no es válida. Prueba con otra.');
  }
  const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#191c1b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.7);
}

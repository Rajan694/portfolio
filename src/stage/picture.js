// Pictures for the graphics card, decoded off the main thread so scrolling never waits for one.
import { LinearFilter, LinearMipmapLinearFilter, NoColorSpace, Texture, TextureLoader } from 'three';

const decode = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} answered ${r.status}`);
  const image = await createImageBitmap(await r.blob(), {
    imageOrientation: 'flipY',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
  const t = new Texture(image);
  t.flipY = false; // the bitmap is turned already
  t.needsUpdate = true;
  return t;
};

export const picture = async (url, { anisotropy = 1, renderer, ...rest } = {}) => {
  const t = await decode(url).catch(() => new TextureLoader().loadAsync(url));
  t.colorSpace = NoColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = anisotropy;
  Object.assign(t, rest);
  // let go of the pixels in memory once the card has them
  t.onUpdate = () => {
    t.source.data?.close?.();
    t.onUpdate = null;
  };
  renderer?.initTexture(t);
  return t;
};

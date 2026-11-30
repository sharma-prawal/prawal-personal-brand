function cleanFilename(value) {
  return value
    .split("/")
    .at(-1)
    .replace(/\.(png|jpe?g|webp|svg|pdf)$/i, "")
    .replace(/\.(png|jpe?g)$/i, "")
    .replace(/[_-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function createImageMeta(src, options = {}) {
  const title = options.title || cleanFilename(src);
  const index = options.index ?? 0;

  return {
    src,
    title,
    date: options.date || "Date available in source proof",
    category: options.category || "Proof asset",
    alt: options.alt || title,
    caption: options.caption || title,
    featured: Boolean(options.featured),
    priority: Boolean(options.priority ?? options.featured)
  };
}

export function imageSrc(image) {
  return typeof image === "string" ? image : image.src;
}

export function imageAlt(image, fallback) {
  return typeof image === "string" ? fallback : image.alt || fallback;
}

export function imageCaption(image, fallback) {
  return typeof image === "string" ? fallback : image.caption || image.alt || fallback;
}

// Small WebP copy for images shown as thumbnails; built by
// scripts/thumbnails-plugin.mjs. Other files (SVG, PDF) are returned as-is.
export function thumbSrc(src) {
  return /^\/media\/.+\.(png|jpe?g|webp)$/i.test(src) ? `/thumbs${src}.webp` : src;
}

// 1200px WebP copy for photos shown large (homepage cards). Pair it with
// thumbSrc in a srcset so small screens still get the 480px file.
export function displaySrc(src) {
  return /^\/media\/.+\.(png|jpe?g|webp)$/i.test(src) ? `/thumbs${src}.1200.webp` : src;
}

const RESIZED = /^\/media\/.+\.(png|jpe?g|webp)$/i;

/** 240px WebP copy, for blurred backdrops and the smallest thumbnail frames. */
export function smallThumbSrc(src) {
  return RESIZED.test(src) ? `/thumbs${src}.240.webp` : src;
}

/** srcset with the 480px, 800px and 1200px WebP copies, or undefined. */
export function responsiveSrcSet(src) {
  if (!RESIZED.test(src)) return undefined;
  return `${encodeURI(thumbSrc(src))} 480w, ${encodeURI(`/thumbs${src}.800.webp`)} 800w, ${encodeURI(displaySrc(src))} 1200w`;
}

/** srcset for thumbnail frames: the 240px and 480px copies, or undefined. */
export function thumbSrcSet(src) {
  if (!RESIZED.test(src)) return undefined;
  return `${encodeURI(smallThumbSrc(src))} 240w, ${encodeURI(thumbSrc(src))} 480w`;
}

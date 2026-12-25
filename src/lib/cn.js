// joins class names and leaves out the empty ones
export const cn = (...names) => names.filter(Boolean).join(' ');

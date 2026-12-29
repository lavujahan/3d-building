// True on phones and tablets: they get lighter trees, smaller shadows and one steady drawing size. Decided once, when the page opens. (Also imported by the Node tools, which have no screen.)
export const phone = typeof matchMedia === 'function' && (matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) <= 500);

// Runs before the first paint: the moving layout is used only where it can work.
if ('WebGL2RenderingContext' in window && 'OffscreenCanvas' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('live');
document.documentElement.classList.add('js');

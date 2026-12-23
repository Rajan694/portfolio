// Small shader pieces shared by the painting, the rice and the air.
export const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p){ return vec2(hash(p), hash(p + 17.7)); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p){
  float a = .5, s = 0.;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 11.7; a *= .5; }
  return s;
}
`;

// A season does not fade in evenly. It sweeps across the field like weather, left to right.
// Returns how far the next season has arrived at a point of the screen.
export const TURN = /* glsl */ `
uniform float uMix; // 0..1 between two seasons
float turned(vec2 s){
  float n = clamp(s.x, 0., 1.) * .6 + vnoise(s * vec2(4., 3.) + 7.) * .4;
  return smoothstep(n - .16, n + .16, uMix * 1.32 - .16);
}
`;

// The wind crossing the field in long slow bands, in metres. Same function for blades, water and sheen.
export const GUST = /* glsl */ `
uniform float uTime;
uniform float uGust;
float gust(vec2 g){
  vec2 p = g * vec2(.22, .16) - vec2(uTime * .55, uTime * .12);
  float n = vnoise(p) * .65 + vnoise(p * 2.7 + 4.) * .35;
  return smoothstep(.28, .86, n) * (.55 + uGust);
}
`;

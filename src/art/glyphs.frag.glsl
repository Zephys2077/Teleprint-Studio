#version 300 es
precision highp float;

uniform sampler2D cells;
uniform sampler2D masks;
uniform sampler2D atmosphere;
uniform bool useAtmosphere;
uniform vec2 viewport;
uniform vec2 gridSize;
uniform vec3 paper;
uniform float underglow;
uniform float rimStrength;

out vec4 pixel;

vec3 illuminateRim(vec3 pigment, float strength) {
  float cool = max(0.0, pigment.b - pigment.r) * pigment.g;
  return mix(pigment, vec3(0.82, 1.0, 1.0), cool * strength);
}

void main() {
  vec2 position = vec2(gl_FragCoord.x, viewport.y - gl_FragCoord.y);
  vec2 gridPosition = position / viewport * gridSize;
  vec4 cell = texelFetch(cells, ivec2(floor(gridPosition)), 0);

  vec3 backdrop = paper;
  if (useAtmosphere) {
    backdrop = texture(atmosphere, gridPosition / gridSize).rgb;
  }

  int code = int(floor(cell.a * 255.0 + 0.5)) - 32;
  if (code < 1 || code > 94) {
    pixel = vec4(backdrop, 1.0);
    return;
  }

  ivec2 glyphSize = textureSize(masks, 0) / ivec2(16, 6);
  ivec2 origin = ivec2(code % 16, code / 16) * glyphSize;
  ivec2 offset = ivec2(floor(fract(gridPosition) * vec2(glyphSize)));
  float mask = texelFetch(masks, origin + offset, 0).r;
  float coverage = underglow + (1.0 - underglow) * mask;

  vec3 pigment = illuminateRim(cell.rgb, rimStrength);
  if (useAtmosphere) {
    pigment = max(pigment, backdrop);
  }
  pixel = vec4(mix(backdrop, pigment, coverage), 1.0);
}

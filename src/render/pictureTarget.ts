import {
  DepthTexture,
  LinearFilter,
  NearestFilter,
  SRGBColorSpace,
  UnsignedIntType,
  WebGLRenderTarget,
} from 'three';

/** Off-screen picture that looks exactly like the screen and can be copied to it. */
export function pictureTarget(samples: number): WebGLRenderTarget {
  const target = new WebGLRenderTarget(1, 1, {
    samples,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    // Colors are stored the way the screen wants them, so copying needs no conversion.
    colorSpace: SRGBColorSpace,
    internalFormat: 'RGBA8',
    depthTexture: new DepthTexture(1, 1, UnsignedIntType),
  });
  target.depthTexture!.minFilter = target.depthTexture!.magFilter = NearestFilter;
  // three.js writes screen colors only to the screen and to targets with this mark.
  Object.assign(target, { isXRRenderTarget: true });
  return target;
}

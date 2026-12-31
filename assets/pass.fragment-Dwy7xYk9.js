import{S as e}from"./babylonAdapter-DOtCi-I_.js";import"./index-mUGr4iFj.js";import"./assetPaths-DWUBicg_.js";import"./EngineLab-BLqCRb3T.js";import"./controls-PEpXaDW2.js";const r="passPixelShader",o=`varying vec2 vUV;uniform sampler2D textureSampler;
#define CUSTOM_FRAGMENT_DEFINITIONS
void main(void) 
{gl_FragColor=texture2D(textureSampler,vUV);}`;e.ShadersStore[r]||(e.ShadersStore[r]=o);const s={name:r,shader:o};export{s as passPixelShader};

import{S as e}from"./babylonAdapter-DkIkcRs4.js";import"./index-CGLv-TlK.js";import"./assetPaths-DWUBicg_.js";import"./EngineLab-CL5Bzfr8.js";import"./controls-Bk57AmWe.js";const r="passPixelShader",o=`varying vec2 vUV;uniform sampler2D textureSampler;
#define CUSTOM_FRAGMENT_DEFINITIONS
void main(void) 
{gl_FragColor=texture2D(textureSampler,vUV);}`;e.ShadersStore[r]||(e.ShadersStore[r]=o);const s={name:r,shader:o};export{s as passPixelShader};

import{S as e}from"./babylonAdapter-D91DZ0pW.js";import"./helperFunctions-ClwH5tRd.js";import"./index-CV_NjKBn.js";import"./assetPaths-DWUBicg_.js";import"./EngineLab-Ct_nfZia.js";import"./controls-C_0eyCB3.js";const r="rgbdEncodePixelShader",o=`varying vec2 vUV;uniform sampler2D textureSampler;
#include<helperFunctions>
#define CUSTOM_FRAGMENT_DEFINITIONS
void main(void) 
{gl_FragColor=toRGBD(texture2D(textureSampler,vUV).rgb);}`;e.ShadersStore[r]||(e.ShadersStore[r]=o);const S={name:r,shader:o};export{S as rgbdEncodePixelShader};

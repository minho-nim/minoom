import{S as e}from"./babylonAdapter-DOtCi-I_.js";import"./helperFunctions-JNQ_VHYp.js";import"./index-mUGr4iFj.js";import"./assetPaths-DWUBicg_.js";import"./EngineLab-BLqCRb3T.js";import"./controls-PEpXaDW2.js";const r="rgbdEncodePixelShader",o=`varying vec2 vUV;uniform sampler2D textureSampler;
#include<helperFunctions>
#define CUSTOM_FRAGMENT_DEFINITIONS
void main(void) 
{gl_FragColor=toRGBD(texture2D(textureSampler,vUV).rgb);}`;e.ShadersStore[r]||(e.ShadersStore[r]=o);const S={name:r,shader:o};export{S as rgbdEncodePixelShader};

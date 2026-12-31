import{S as r}from"./babylonAdapter-DOtCi-I_.js";import"./helperFunctions-DVEu7XbB.js";import"./index-mUGr4iFj.js";import"./assetPaths-DWUBicg_.js";import"./EngineLab-BLqCRb3T.js";import"./controls-PEpXaDW2.js";const e="rgbdEncodePixelShader",t=`varying vUV: vec2f;var textureSamplerSampler: sampler;var textureSampler: texture_2d<f32>;
#include<helperFunctions>
#define CUSTOM_FRAGMENT_DEFINITIONS
@fragment
fn main(input: FragmentInputs)->FragmentOutputs {fragmentOutputs.color=toRGBD(textureSample(textureSampler,textureSamplerSampler,input.vUV).rgb);}`;r.ShadersStoreWGSL[e]||(r.ShadersStoreWGSL[e]=t);const i={name:e,shader:t};export{i as rgbdEncodePixelShaderWGSL};

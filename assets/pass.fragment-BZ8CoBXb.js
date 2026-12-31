import{S as r}from"./babylonAdapter-DOtCi-I_.js";import"./index-mUGr4iFj.js";import"./assetPaths-DWUBicg_.js";import"./EngineLab-BLqCRb3T.js";import"./controls-PEpXaDW2.js";const e="passPixelShader",t=`varying vUV: vec2f;var textureSamplerSampler: sampler;var textureSampler: texture_2d<f32>;
#define CUSTOM_FRAGMENT_DEFINITIONS
@fragment
fn main(input: FragmentInputs)->FragmentOutputs {fragmentOutputs.color=textureSample(textureSampler,textureSamplerSampler,input.vUV);}`;r.ShadersStoreWGSL[e]||(r.ShadersStoreWGSL[e]=t);const o={name:e,shader:t};export{o as passPixelShaderWGSL};

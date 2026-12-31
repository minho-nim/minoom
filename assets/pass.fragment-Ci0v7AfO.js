import{S as r}from"./babylonAdapter-DkIkcRs4.js";import"./index-CGLv-TlK.js";import"./assetPaths-DWUBicg_.js";import"./EngineLab-CL5Bzfr8.js";import"./controls-Bk57AmWe.js";const e="passPixelShader",t=`varying vUV: vec2f;var textureSamplerSampler: sampler;var textureSampler: texture_2d<f32>;
#define CUSTOM_FRAGMENT_DEFINITIONS
@fragment
fn main(input: FragmentInputs)->FragmentOutputs {fragmentOutputs.color=textureSample(textureSampler,textureSamplerSampler,input.vUV);}`;r.ShadersStoreWGSL[e]||(r.ShadersStoreWGSL[e]=t);const o={name:e,shader:t};export{o as passPixelShaderWGSL};

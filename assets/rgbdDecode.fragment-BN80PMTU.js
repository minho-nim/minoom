import{S as r}from"./babylonAdapter-DkIkcRs4.js";import"./helperFunctions-c1yx0Q8Z.js";import"./index-CGLv-TlK.js";import"./assetPaths-DWUBicg_.js";import"./EngineLab-CL5Bzfr8.js";import"./controls-Bk57AmWe.js";const e="rgbdDecodePixelShader",t=`varying vUV: vec2f;var textureSamplerSampler: sampler;var textureSampler: texture_2d<f32>;
#include<helperFunctions>
#define CUSTOM_FRAGMENT_DEFINITIONS
@fragment
fn main(input: FragmentInputs)->FragmentOutputs {fragmentOutputs.color=vec4f(fromRGBD(textureSample(textureSampler,textureSamplerSampler,input.vUV)),1.0);}`;r.ShadersStoreWGSL[e]||(r.ShadersStoreWGSL[e]=t);const i={name:e,shader:t};export{i as rgbdDecodePixelShaderWGSL};

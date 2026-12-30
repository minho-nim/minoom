import{S as e}from"./babylonAdapter-D91DZ0pW.js";import"./kernelBlurVaryingDeclaration-Zf8gcY8E.js";import"./index-CV_NjKBn.js";import"./assetPaths-DWUBicg_.js";import"./EngineLab-Ct_nfZia.js";import"./controls-C_0eyCB3.js";const t="kernelBlurVertex",o="sampleCoord{X}=sampleCenter+delta*KERNEL_OFFSET{X};";e.IncludesShadersStore[t]||(e.IncludesShadersStore[t]=o);const r="kernelBlurVertexShader",n=`attribute vec2 position;uniform vec2 delta;varying vec2 sampleCenter;
#include<kernelBlurVaryingDeclaration>[0..varyingCount]
const vec2 madd=vec2(0.5,0.5);
#define CUSTOM_VERTEX_DEFINITIONS
void main(void) {
#define CUSTOM_VERTEX_MAIN_BEGIN
sampleCenter=(position*madd+madd);
#include<kernelBlurVertex>[0..varyingCount]
gl_Position=vec4(position,0.0,1.0);
#define CUSTOM_VERTEX_MAIN_END
}`;e.ShadersStore[r]||(e.ShadersStore[r]=n);const S={name:r,shader:n};export{S as kernelBlurVertexShader};

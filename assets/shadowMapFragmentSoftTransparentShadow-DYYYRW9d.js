import{S as a}from"./babylonAdapter-D91DZ0pW.js";import"./index-CV_NjKBn.js";import"./assetPaths-DWUBicg_.js";import"./EngineLab-Ct_nfZia.js";import"./controls-C_0eyCB3.js";const r="shadowMapFragmentSoftTransparentShadow",o=`#if SM_SOFTTRANSPARENTSHADOW==1
if ((bayerDither8(floor(((fragmentInputs.position.xy)%(8.0)))))/64.0>=uniforms.softTransparentShadowSM.x*alpha) {discard;}
#endif
`;a.IncludesShadersStoreWGSL[r]||(a.IncludesShadersStoreWGSL[r]=o);const d={name:r,shader:o};export{d as shadowMapFragmentSoftTransparentShadowWGSL};

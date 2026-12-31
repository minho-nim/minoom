import{S as a}from"./babylonAdapter-DkIkcRs4.js";import"./index-CGLv-TlK.js";import"./assetPaths-DWUBicg_.js";import"./EngineLab-CL5Bzfr8.js";import"./controls-Bk57AmWe.js";const r="shadowMapFragmentSoftTransparentShadow",o=`#if SM_SOFTTRANSPARENTSHADOW==1
if ((bayerDither8(floor(((fragmentInputs.position.xy)%(8.0)))))/64.0>=uniforms.softTransparentShadowSM.x*alpha) {discard;}
#endif
`;a.IncludesShadersStoreWGSL[r]||(a.IncludesShadersStoreWGSL[r]=o);const d={name:r,shader:o};export{d as shadowMapFragmentSoftTransparentShadowWGSL};

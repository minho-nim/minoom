import{S as a}from"./babylonAdapter-D91DZ0pW.js";import"./index-CV_NjKBn.js";import"./assetPaths-DWUBicg_.js";import"./EngineLab-Ct_nfZia.js";import"./controls-C_0eyCB3.js";const r="shadowMapFragmentSoftTransparentShadow",o=`#if SM_SOFTTRANSPARENTSHADOW==1
if ((bayerDither8(floor(mod(gl_FragCoord.xy,8.0))))/64.0>=softTransparentShadowSM.x*alpha) discard;
#endif
`;a.IncludesShadersStore[r]||(a.IncludesShadersStore[r]=o);const n={name:r,shader:o};export{n as shadowMapFragmentSoftTransparentShadow};

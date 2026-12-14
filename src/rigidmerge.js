// Draw-call saver for animated characters: meshes that sit under the same parent node, share a material and are never
// touched individually by the model's update code move rigidly together, so they can be merged into one mesh per
// (parent, material). The skeleton of Groups stays intact, so all animation still works.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
function refs(o){ const s=new Set(); const seen=new Set(); const walk=(v,d)=>{ if(!v||typeof v!=='object'||seen.has(v)||d>3) return; seen.add(v);
  if(v.isObject3D){ s.add(v); return; } if(v.isMaterial||v.isBufferGeometry||v.isTexture) return;
  if(Array.isArray(v)) { for(const x of v) walk(x,d+1); return; } for(const k in v){ if(k==='group') continue; walk(v[k],d+1); } };
  walk(o,0); return s; }
const sig=g=>Object.keys(g.attributes).sort().join(',')+(g.index?'|i':'');
export function rigidMerge(root,o){ const keep=refs(o); let saved=0; const nodes=[]; root.traverse(n=>nodes.push(n));
  for(const p of nodes){ const groups=new Map();
    for(const c of p.children){ if(!c.isMesh||c.isSkinnedMesh||c.isInstancedMesh||c.children.length||keep.has(c)||Array.isArray(c.material)||!c.visible||c.userData.noMerge||(c.geometry.morphAttributes&&Object.keys(c.geometry.morphAttributes).length)) continue;
      const k=c.material.uuid+'|'+sig(c.geometry)+'|'+c.castShadow+'|'+c.renderOrder+'|'+(c.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender); let l=groups.get(k); if(!l) groups.set(k,l=[]); l.push(c); }
    for(const l of groups.values()){ if(l.length<2) continue; const geos=[];
      for(const c of l){ c.updateMatrix(); let g=c.geometry.index?c.geometry.toNonIndexed():c.geometry.clone(); g.applyMatrix4(c.matrix); geos.push(g); }
      let mg=null; try{ mg=mergeGeometries(geos,false); }catch(e){ mg=null; } if(!mg) continue;
      const m=new THREE.Mesh(mg,l[0].material); m.castShadow=l[0].castShadow; m.receiveShadow=l[0].receiveShadow; m.renderOrder=l[0].renderOrder; m.userData={...l[0].userData,merged:l.length};
      for(const c of l) p.remove(c); p.add(m); saved+=l.length-1; } }
  return saved; }
// Phone: lift meshes out of static sub-groups into their nearest animated ancestor, so rigidMerge can fuse them.
// A node counts as animated if update(t) changes its transform/visibility at sample times, or the model object references it.
export function flattenStatic(root,o,update){ const nodes=[]; root.traverse(n=>nodes.push(n)); const keep=refs(o);
  const snap=()=>nodes.map(n=>{ n.updateMatrix(); return n.matrix.elements.map(v=>v.toFixed(5)).join(',')+n.visible; });
  const a=snap(); update(0.37); const b=snap(); update(1.91); const c=snap(); update(3.3); const d=snap(); update(0);
  const anim=new Set(); nodes.forEach((n,i)=>{ if(a[i]!==b[i]||b[i]!==c[i]||c[i]!==d[i]||keep.has(n)) anim.add(n); });
  let moved=0;
  for(let i=nodes.length-1;i>=0;i--){ const n=nodes[i]; if(n===root||n.isMesh||anim.has(n)||!n.parent||!n.visible) continue;
    const sc=n.scale; if(Math.abs(sc.x-sc.y)>1e-6||Math.abs(sc.y-sc.z)>1e-6) continue;
    for(const ch of [...n.children]){ if(!ch.isMesh||ch.children.length||anim.has(ch)) continue; ch.updateMatrix(); ch.matrix.premultiply(n.matrix); ch.matrix.decompose(ch.position,ch.quaternion,ch.scale); n.remove(ch); n.parent.add(ch); moved++; } }
  return moved; }
// Phone LOD for crowds: hide the tiniest detail meshes (spines, claws, rivets) that are a few pixels on a phone but cost a draw call each.
const _s=new THREE.Vector3();
export function phoneLOD(root,minR){ let hid=0; root.updateMatrixWorld(true); root.traverse(c=>{ if(!c.isMesh||!c.visible||c.userData.keepLOD) return; const g=c.geometry; if(!g.boundingSphere) g.computeBoundingSphere(); c.getWorldScale(_s); const r=g.boundingSphere.radius*Math.max(_s.x,_s.y,_s.z); if(r<minR){ c.visible=false; hid++; } }); return hid; }
// Phone LOD for floor decor: same idea, but never touches traps (their telegraph strips, rings, jets and beams stay visible),
// labels or anything listed in skip. Runs once per floor build.
export function phoneLODScene(scene,W,minR){ const skip=new Set(); const add=v=>{ if(v&&v.isObject3D) v.traverse(c=>skip.add(c)); };
  for(const t of W.traps||[]) for(const k in t){ const v=t[k]; if(v&&v.isObject3D) add(v); else if(Array.isArray(v)) v.forEach(add); }
  for(const l of W.labels||[]) for(const k in l) add(l[k]); for(const t of W.torches||[]) for(const k in t) add(t[k]); for(const c of W.crates||[]) for(const k in c) add(c[k]);
  let hid=0; scene.updateMatrixWorld(true); scene.traverse(c=>{ if(!c.isMesh||!c.visible||skip.has(c)||c.isInstancedMesh||c.userData.keepLOD||c.userData.merged) return; const g=c.geometry; if(!g.boundingSphere) g.computeBoundingSphere(); c.getWorldScale(_s); const r=g.boundingSphere.radius*Math.max(_s.x,_s.y,_s.z); if(r<minR){ c.visible=false; hid++; } }); return hid; }
// Phone: bake a whole model into one mesh per material (gives up limb animation). Used for the Vanity's glass Reflections,
// which spawn in packs mid-fight; a translucent ghost reads the same without arm swings.
export function bakeAll(root){ root.updateMatrixWorld(true); const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(); const groups=new Map(); const all=[];
  root.traverse(c=>{ if(!c.isMesh||c.isSkinnedMesh||c.isInstancedMesh||Array.isArray(c.material)) return; let v=true,p=c; while(p&&p!==root){ if(!p.visible){ v=false; break; } p=p.parent; } if(!v) return; const k=c.material.uuid+'|'+c.renderOrder+'|'+(c.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender); let l=groups.get(k); if(!l) groups.set(k,l=[]); l.push(c); });
  let saved=0; for(const l of groups.values()){ if(l.length<2) continue; const geos=[]; let ok=true;
    for(const c of l){ let g=c.geometry.index?c.geometry.toNonIndexed():c.geometry.clone(); for(const a of Object.keys(g.attributes)) if(!['position','normal','uv'].includes(a)) g.deleteAttribute(a); if(!g.attributes.uv) g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2)); if(!g.attributes.normal) g.computeVertexNormals(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,c.matrixWorld)); geos.push(g); }
    let mg=null; try{ mg=mergeGeometries(geos,false); }catch(e){ mg=null; } if(!mg) continue;
    const m=new THREE.Mesh(mg,l[0].material); m.castShadow=l[0].castShadow; m.renderOrder=l[0].renderOrder; m.onBeforeRender=l[0].onBeforeRender; m.userData={merged:l.length};
    for(const c of l) c.visible=false; root.add(m); saved+=l.length-1; }
  return saved; }

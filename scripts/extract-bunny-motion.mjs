import fs from 'node:fs';
import { AnimationClip, Quaternion, QuaternionKeyframeTrack, VectorKeyframeTrack } from 'three';
const name=process.argv[2];
const b=fs.readFileSync(`art/meshy/bunny-${name}.glb`);
const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
const bin=b.subarray(28+b.readUInt32LE(12));
function floats(index) {
 const a=doc.accessors[index], view=doc.bufferViews[a.bufferView];
 const n={SCALAR:1,VEC3:3,VEC4:4}[a.type];
 const out=new Float32Array(a.count*n);
 for(let i=0;i<a.count;i++)for(let k=0;k<n;k++)out[i*n+k]=bin.readFloatLE((view.byteOffset||0)+(a.byteOffset||0)+i*(view.byteStride||n*4)+k*4);
 return out;
}
const animation=doc.animations[0];
const rigFile=fs.readFileSync('art/meshy/bunny-rig.glb');
const rig=JSON.parse(rigFile.subarray(20,20+rigFile.readUInt32LE(12)));
const tracks=animation.channels.map(channel=>{
 const sampler=animation.samplers[channel.sampler],path=channel.target.path;
 const Class=path==='rotation'?QuaternionKeyframeTrack:VectorKeyframeTrack;
 const property={rotation:'quaternion',translation:'position',scale:'scale'}[path];
 const bone=doc.nodes[channel.target.node].name;
 const values=floats(sampler.output);
 // Human motion over-rotates the bunny's oversized head and hides its face behind the parcel.
 // Preserve the generated gesture while directing the head/chest for this character's proportions.
 const strength=bone==='Head'?.38:bone==='neck'?.55:bone.startsWith('Spine')?.7:1;
 if(path==='rotation' && strength<1){
   const neutral=new Quaternion().fromArray(rig.nodes.find(n=>n.name===bone).rotation||[0,0,0,1]);
   const q=new Quaternion();
   for(let i=0;i<values.length;i+=4){q.fromArray(values,i);q.copy(neutral.clone().slerp(q,strength)).toArray(values,i);}
 }
 return new Class(`${bone}.${property}`,floats(sampler.input),values);
});
const clip=new AnimationClip(name,-1,tracks).optimize();
fs.writeFileSync(`public/models/bunny-${name}.json`,JSON.stringify(AnimationClip.toJSON(clip)));
console.log(`${name}: ${clip.duration.toFixed(2)}s, ${tracks.length} bone tracks`);

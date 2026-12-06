import fs from 'node:fs';
import sharp from 'sharp';
const b = fs.readFileSync('art/meshy/bunny-rig.glb');
const j = JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
const bin = b.subarray(28+b.readUInt32LE(12));
const read = index => {
 const a=j.accessors[index],v=j.bufferViews[a.bufferView],off=(v.byteOffset||0)+(a.byteOffset||0);
 const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
 return Array.from({length:a.count},(_,i)=>Array.from({length:n},(_,k)=>bin.readFloatLE(off+i*(v.byteStride||n*4)+k*4)));
};
const p=read(0),uv=read(2),v=j.bufferViews[8];
const {data,info}=await sharp(bin.subarray(v.byteOffset,v.byteOffset+v.byteLength)).raw().toBuffer({resolveWithObject:true});
const dark=[];
for(let i=0;i<p.length;i++){
 const [x,y,z]=p[i];
 const px=Math.round(uv[i][0]*(info.width-1)),py=Math.round(uv[i][1]*(info.height-1));
 const o=(py*info.width+px)*info.channels;
 if(y>.55 && y<.8 && z>.08 && data[o]<110 && data[o+1]<80 && data[o+2]<65)dark.push(p[i]);
}
console.log('bounds',j.accessors[0].min,j.accessors[0].max);
for(const side of [-1,1]){const s=dark.filter(p=>p[0]*side>.02);console.log('dark eye',side,s.length,s.reduce((a,p)=>a.map((x,i)=>x+p[i]/s.length),[0,0,0]));}
fs.writeFileSync('art/meshy/geometry.json',JSON.stringify({bounds:[j.accessors[0].min,j.accessors[0].max],dark}));

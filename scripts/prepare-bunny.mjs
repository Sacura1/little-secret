import fs from 'node:fs/promises';
import sharp from 'sharp';

// Keep Meshy's geometry/skin intact; repack only embedded texture images for the web.
const source = process.argv[2] || 'art/meshy/bunny-rig.glb';
const destination = process.argv[3] || 'public/models/bunny.glb';
const input = await fs.readFile(source);
const jsonLength = input.readUInt32LE(12);
const doc = JSON.parse(input.subarray(20, 20 + jsonLength));
const binary = input.subarray(28 + jsonLength);
const chunks = [];
let length = 0;
for (let i = 0; i < doc.bufferViews.length; i++) {
  const view = doc.bufferViews[i];
  let data = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
  const image = doc.images?.find(image => image.bufferView === i);
  if (image) {
    data = await sharp(data).resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toBuffer();
    image.mimeType = 'image/jpeg';
  }
  view.byteOffset = length;
  view.byteLength = data.length;
  chunks.push(data);
  length += data.length;
  const padding = (4 - length % 4) % 4;
  chunks.push(Buffer.alloc(padding)); length += padding;
}
doc.buffers[0].byteLength = length;
const json = Buffer.from(JSON.stringify(doc));
const jsonPad = Buffer.alloc((4 - json.length % 4) % 4, 32);
const header = Buffer.alloc(20);
header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4);
header.writeUInt32LE(28 + json.length + jsonPad.length + length, 8);
header.writeUInt32LE(json.length + jsonPad.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
const binHeader = Buffer.alloc(8); binHeader.writeUInt32LE(length, 0); binHeader.writeUInt32LE(0x004e4942, 4);
await fs.writeFile(destination, Buffer.concat([header, json, jsonPad, binHeader, ...chunks]));
console.log(`${destination}: ${(input.length / 1e6).toFixed(1)} MB → ${((28 + json.length + jsonPad.length + length) / 1e6).toFixed(1)} MB`);

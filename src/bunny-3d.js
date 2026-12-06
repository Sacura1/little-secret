import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export async function createBunny(host, { reduced = false, onFailure = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .92;
  renderer.domElement.className = 'bunny-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, .01, 20);
  camera.position.set(.035, .72, 2.05);
  camera.lookAt(0, .61, 0);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, .04);
  scene.environment = environment.texture;
  scene.environmentIntensity = .65;
  room.dispose(); pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xfff3df, 0x80644c, 1.2));
  const key = new THREE.DirectionalLight(0xffe8d1, 2.5); key.position.set(-2, 3, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffcb83, 2.5); rim.position.set(2, 2, -1); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xc3d7ee, .8); fill.position.set(2, 1, 3); scene.add(fill);
  const loader = new GLTFLoader();
  let gltf;
  try { gltf = await loader.loadAsync('/models/bunny.glb'); }
  catch (error) { renderer.dispose(); environment.dispose(); renderer.domElement.remove(); throw error; }
  const character = gltf.scene;
  const pivot = new THREE.Group(); pivot.add(character); scene.add(pivot);
  character.updateMatrixWorld(true);
  let skin;
  character.traverse(object => {
    if (object.isSkinnedMesh) skin = object;
    if (object.isMesh) {
      object.frustumCulled = false;
      object.material.metalness = 0;
      object.material.roughness = .85;
      object.material.normalScale?.set(.55, .55);
    }
  });
  const head = character.getObjectByName('Head');
  const headRest = head.quaternion.clone();
  const animatedHead = headRest.clone();
  const hips = character.getObjectByName('Hips');
  const hipRest = hips.position.clone();
  const mixer = new THREE.AnimationMixer(character);
  const actions = {};
  let activeAction, currentMood = 'curious', currentStage = 'home', moodTime = 0, time = 0;
  let enabled = true, disposed = false, previous = performance.now(), frame;
  const look = new THREE.Vector2(), targetLook = new THREE.Vector2();
  const facial = addExpressions(skin);
  const tears = createTears(head, skin);

  // Clips share Meshy's exact rig; load only animation tracks, not three copies of its textures.
  async function loadAction(name) {
    try {
      const response = await fetch(`/models/bunny-${name}.json`);
      if (!response.ok) throw new Error(`Animation ${name}: ${response.status}`);
      const clip = THREE.AnimationClip.parse(await response.json());
      actions[name] = mixer.clipAction(clip);
      actions[name].setLoop(name === 'idle' ? THREE.LoopRepeat : THREE.LoopOnce, name === 'idle' ? Infinity : 1);
      actions[name].clampWhenFinished = true;
      if (!disposed) playForMood();
    } catch (error) { console.warn('Bunny motion unavailable; using the local character rig.', name, error); }
  }
  function play(name, restart = false) {
    const next = actions[name];
    if (!next || (activeAction === next && !restart)) return;
    if (activeAction === next) { next.reset().play(); return; }
    next.reset().setEffectiveTimeScale(.86).setEffectiveWeight(1).play();
    if (activeAction) next.crossFadeFrom(activeAction, .55, false);
    else next.fadeIn(.4);
    activeAction = next;
  }
  function playForMood() { play(currentMood === 'sad' ? 'sad' : currentMood === 'joy' ? 'joy' : 'idle'); }
  for (const name of ['idle', 'sad', 'joy']) loadAction(name);
  function setMood(value, stage = currentStage) {
    const repeatReaction = currentMood === value && (value === 'sad' || value === 'joy');
    moodTime = time; currentMood = value; currentStage = stage;
    if (repeatReaction) play(value === 'sad' ? 'sad' : 'joy', true);
    else playForMood();
  }
  const observer = new ResizeObserver(() => {
    const { width, height } = host.getBoundingClientRect();
    if (width && height) { renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); }
  });
  observer.observe(host);
  const pointer = event => { targetLook.set((event.clientX / innerWidth - .5) * .18, (event.clientY / innerHeight - .5) * .1); };
  window.addEventListener('pointermove', pointer, { passive: true });
  const lost = event => { event.preventDefault(); enabled = false; host.classList.remove('has-3d'); onFailure(); };
  renderer.domElement.addEventListener('webglcontextlost', lost);
  function render(now) {
    if (disposed) return;
    frame = requestAnimationFrame(render);
    const dt = Math.min((now - previous) / 1000, .05); previous = now;
    if (!enabled || document.hidden) return;
    time += dt;
    const elapsed = time - moodTime;
    // Restore the unmodified animation pose before applying our additive gaze.
    // A clamped one-shot action no longer writes its bones each frame.
    head.quaternion.copy(animatedHead);
    if (!reduced) mixer.update(dt);
    else if (activeAction) { activeAction.time = Math.min(.5, activeAction.getClip().duration); mixer.update(0); }
    animatedHead.copy(head.quaternion);
    // Meshy can add locomotion to a stationary prompt. Anchor the feet in our small stage.
    hips.position.x = hipRest.x; hips.position.z = hipRest.z;
    look.lerp(targetLook, 1 - Math.exp(-dt * 4));
    if (!activeAction) {
      head.quaternion.copy(headRest);
      head.rotateZ(reduced ? 0 : Math.sin(time * .75) * .025);
    }
    if (!reduced) {
      head.rotateY(look.x);
      head.rotateX(look.y + (currentMood === 'sad' ? .04 : 0));
      pivot.rotation.y = Math.sin(time * .45) * .025;
      pivot.scale.y = 1 + Math.sin(time * 1.7) * .002;
      if (currentMood === 'no') head.rotateZ(Math.sin(elapsed * 2.5) * .065);
    }
    const sad = currentMood === 'sad';
    const happy = currentMood === 'joy' || currentMood === 'no';
    // Eyelids and muzzle deform independently of the imported body animation.
    const blinkPhase = time % 4.7;
    const blink = reduced ? 0 : blinkPhase < .19 ? Math.sin(blinkPhase / .19 * Math.PI) : 0;
    const smileBlink = happy ? .35 + .25 * Math.sin(time * 1.3) : 0;
    facial('blink', Math.max(blink, smileBlink, sad ? .15 : 0), dt);
    facial('sad', sad ? 1 : 0, dt);
    facial('smile', happy ? 1 : 0, dt);
    facial('ear', reduced ? 0 : .45 + .4 * Math.sin(time * 1.7 + .4), dt);
    tears.forEach((tear, i) => {
      const phase = ((elapsed + i * .7) % 2.5) / 2.5;
      tear.visible = sad && elapsed > .4;
      tear.position.copy(tear.userData.start).addScaledVector(tear.userData.down, reduced ? .3 : phase);
      tear.scale.setScalar(reduced ? 1 : Math.min(1, phase * 7) * (1 - Math.max(0, phase - .75) * 4));
    });
    if (activeAction !== actions.idle && activeAction?.paused && !sad) play('idle');
    renderer.render(scene, camera);
  }
  frame = requestAnimationFrame(render);
  return {
    setMood,
    setEnabled(value) { enabled = value; host.classList.toggle('has-3d', value); },
    dispose() {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener('pointermove', pointer);
      mixer.stopAllAction(); renderer.domElement.removeEventListener('webglcontextlost', lost);
      scene.traverse(object => { object.geometry?.dispose(); if (object.material) { for (const value of Object.values(object.material)) if (value?.isTexture) value.dispose(); object.material.dispose(); } });
      environment.dispose(); renderer.dispose(); renderer.domElement.remove();
    }
  };
}

function addExpressions(mesh) {
  const geometry = mesh.geometry;
  const base = geometry.attributes.position;
  const names = ['blink', 'sad', 'smile', 'ear'];
  const shapes = names.map(() => new Float32Array(base.count * 3));
  const smooth = (a,b,x) => THREE.MathUtils.smoothstep(x,a,b);
  for (let i=0; i<base.count; i++) {
    const x=base.getX(i), y=base.getY(i), z=base.getZ(i), side=x<0?-1:1;
    const eyeX=side<0?-.0772:.0816, eyeY=.606;
    const front=smooth(.065,.12,z);
    const eye=Math.exp(-(((x-eyeX)/.041)**4)-(((y-eyeY)/.047)**4))*front;
    shapes[0][i*3+1]=(eyeY-y)*.93*eye;
    const brow=Math.exp(-(((x-eyeX)/.06)**2)-(((y-.66)/.03)**2))*front;
    shapes[1][i*3+1]=brow*(.009-(Math.abs(x)-.04)*.25);
    const mouth=Math.exp(-((x/.055)**4)-(((y-.55)/.024)**2))*front;
    shapes[1][i*3+1]=mouth*(.004-Math.abs(x)*.55);
    shapes[2][i*3+1]=mouth*(Math.abs(x)*.24-.002);
    // Soft follow-through in the tall ear, with the base held in place.
    const ear=smooth(.79,.98,y)*(1-smooth(-.015,.035,x));
    shapes[3][i*3]=-.018*ear; shapes[3][i*3+2]=-.025*ear;
  }
  geometry.morphTargetsRelative=true;
  geometry.morphAttributes.position=shapes.map((data,i)=>{const attr=new THREE.Float32BufferAttribute(data,3);attr.name=names[i];return attr;});
  mesh.updateMorphTargets();
  return (name,value,dt) => { const i=mesh.morphTargetDictionary[name]; mesh.morphTargetInfluences[i]=THREE.MathUtils.lerp(mesh.morphTargetInfluences[i],value,1-Math.exp(-dt*(name==='blink'?35:7))); };
}

function createTears(head, skin) {
  // Attach to the real head bone so the tears follow a head shake and an eye wipe.
  head.updateWorldMatrix(true,false); skin.updateWorldMatrix(true,false);
  const material = new THREE.MeshPhysicalMaterial({ color:0x69b8e5, roughness:.09, metalness:0, clearcoat:1, transparent:true, opacity:.92 });
  const geometry = new THREE.SphereGeometry(1,16,16);
  return [-1,1].map(side=>{
    const tear = new THREE.Mesh(geometry,material);
    // Rig coordinates are centimetres; world coordinates are metres.
    const start=head.worldToLocal(new THREE.Vector3(side<0?-.087:.092,.583,.211));
    const end=head.worldToLocal(new THREE.Vector3(side<0?-.095:.100,.535,.218));
    tear.geometry=geometry.clone(); tear.geometry.scale(.8,1.25,.4);
    tear.userData.start=start; tear.userData.down=end.sub(start);
    tear.position.copy(start); tear.visible=false; head.add(tear); return tear;
  });
}

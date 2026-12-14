// 尺寸采用相同的场景单位。枝梢、灯带和球饰共用一条树冠轮廓。
function buildChristmasTree(scene, renderer) {
  const tree = new THREE.Group();
  tree.scale.y = .956;
  tree.position.y = .53;
  scene.add(tree);
  const tau = Math.PI * 2;
  let seed = 241224;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const range = (min, max) => min + (max - min) * random();
  const choose = values => values[Math.floor(random() * values.length)];
  const polar = (angle, radius, y) => new THREE.Vector3(radius * Math.sin(angle), y, radius * Math.cos(angle));
  const top = 11.6;
  const base = 1.32;
  const radius = y => 4.18 * Math.pow(Math.max(0, (top - y) / (top - base)), .92) + .08;
  const clock = { value: 0 };
  const viewport = { value: 1 };
  const warm = ['#ffb24e', '#ffe19d', '#ffce77', '#ff934b', '#fff3c8'];
  const sparks = [];

  function sparkle(point, size, color, strength = 1, rays = 0) {
    sparks.push({point, size, color, strength, rays});
  }

  // 每一盏灯都有自己的亮芯、雾光和相位。只在发光处叠色，保留树影。
  function buildSparkles() {
    const geometry = new THREE.BufferGeometry().setFromPoints(sparks.map(light => light.point));
    const colors = [];
    const params = [];
    for (const light of sparks) {
      const tint = new THREE.Color(light.color).convertLinearToSRGB();
      colors.push(tint.r, tint.g, tint.b);
      params.push(light.size, range(0, tau), light.strength, light.rays);
    }
    geometry.setAttribute('tint', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('lamp', new THREE.Float32BufferAttribute(params, 4));
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: {time: clock, pixels: viewport},
      vertexShader: `
        attribute vec3 tint;
        attribute vec4 lamp;
        uniform float time, pixels;
        varying vec3 lightColor;
        varying float brightness, flare;
        void main() {
          vec4 eye = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * eye;
          float wave = sin(time * (1.6 + lamp.y * .25) + lamp.y * 15.);
          float pulse = pow(.5 + .5 * wave, 5.);
          brightness = lamp.z * (.68 + .29 * wave + pulse * .48);
          flare = lamp.w * (.25 + pulse);
          lightColor = pow(tint,vec3(1.55));
          gl_PointSize = max(5., lamp.x * pixels * projectionMatrix[1][1] / (-2. * eye.z));
        }`,
      fragmentShader: `
        varying vec3 lightColor;
        varying float brightness, flare;
        void main() {
          vec2 p = abs(gl_PointCoord * 2. - 1.);
          float d = length(p);
          if (d > 1.) discard;
          float star = pow(max(0.,1. - d), 3.) * exp(-min(p.x,p.y)*80.) * flare;
          float halo = .33 * exp(-d*4.8) + .28 * exp(-d*12.);
          float core = 1. - smoothstep(.045,.145,d);
          vec3 light = lightColor * (halo + star + core) + vec3(1.,.8,.59)*core*.64;
          gl_FragColor = vec4(light * brightness, 1.);
        }`
    });
    const points = new THREE.Points(geometry, material);
    points.renderOrder = 5;
    tree.add(points);
  }

  // 分层生长的冷杉。每个枝簇先长出侧梢，再绕梢生成深浅不同的针叶。
  function foliage() {
    const vertices = [];
    const colors = [];
    function needle(origin, direction, width, tip) {
      const across = new THREE.Vector3(direction.z, direction.y * .22, -direction.x).normalize().multiplyScalar(width);
      const end = origin.clone().add(direction);
      vertices.push(...origin.clone().sub(across).toArray(), ...origin.clone().add(across).toArray(), ...end.toArray());
      colors.push(.005,.019,.022, .01,.047,.041, tip.r,tip.g,tip.b);
    }
    const tips = ['#356c64','#709589','#3c8474','#548477','#aac5b8','#edc591','#ffd9a2'].map(hex => new THREE.Color(hex));
    for (let branch = -5; branch <= 5; branch++) {
      const start = branch === 0 ? 0 : .12 + .14 * (Math.abs(branch)-1);
      const length = branch === 0 ? 1 : .46 - start * .27;
      const side = Math.sign(branch);
      for (let j = 0; j < 45; j++) {
        const fraction = j / 45;
        const distance = fraction * length;
        const z = start + distance * (side ? .72 : 1);
        const origin = new THREE.Vector3(side * distance * .78, .33 * z * z + distance * .1, z);
        const angle = j * 2.4;
        const direction = new THREE.Vector3(Math.cos(angle) + side * .43, Math.sin(angle)*.8 + .52, .8 + Math.sin(angle)*.28);
        direction.multiplyScalar(range(.065,.145) * (1 - .36 * fraction));
        needle(origin, direction, range(.009,.025), choose(random() < .12 ? tips.slice(5) : tips.slice(0,5)));
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
    const material = new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.DoubleSide});
    const instances = new THREE.InstancedMesh(geometry, material, 1800);
    const twig = new THREE.Object3D();
    const tint = new THREE.Color();
    let count = 0;
    for (let tier = 0; tier < 24; tier++) {
      const level = base + tier * .424;
      const ring = radius(level);
      const number = Math.round(11 + ring * 9);
      for (let k = 0; k < number; k++) {
        const angle = (k + range(-.32,.32)) * tau / number + tier * 2.4;
        const y = level + range(-.21,.21);
        const reach = radius(y) * range(.90,1.048);
        for (let row = 0; row < 2; row++) {
          const length = Math.min(reach * .96, range(1.03,1.57));
          const inset = row ? length * .51 : 0;
          const pitch = range(.03,.56) - tier * .019;
          const offset = Math.max(0,reach - length - inset);
          twig.position.copy(polar(angle,offset,y + (row ? .34 : .04) + length * (pitch - .31)));
          twig.rotation.set(pitch,angle + range(-.16,.16),range(-.5,.5),'YXZ');
          twig.scale.set(length * 1.12,length,length);
          twig.updateMatrix();
          instances.setMatrixAt(count,twig.matrix);
          const sun = (row ? .33 : 1) * range(.56,1.55);
          const gold = random() < .33;
          tint.setRGB(sun * (gold ? 3.2 : 1.08),sun * (gold ? 1.22 : 1),sun * (gold ? .6 : .94));
          instances.setColorAt(count++,tint);
        }
        if (random() < .72) sparkle(polar(angle,reach + .08,y+.12),range(.18,.56),choose(warm),range(.8,1.9),1);
      }
    }
    instances.count = count;
    tree.add(instances);
    const core = new THREE.Mesh(new THREE.ConeGeometry(3.27,10.2,36),new THREE.MeshBasicMaterial({color:0x082823}));
    core.position.y = 6.29;
    tree.add(core);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.23,.34,2.7),new THREE.MeshBasicMaterial({color:0x472428}));
    trunk.position.y = .8;
    tree.add(trunk);
  }

  function garlands() {
    const strands = [[],[],[]];
    let lastBulb = null;
    for (let i = 0; i <= 1700; i++) {
      const progress = i / 1700;
      const angle = progress * tau * 5.15 - .92;
      const y = 1.76 + 9.43 * progress - (.46 - .28 * progress) * Math.cos(angle - .55);
      const r = radius(y) + .19;
      const center = polar(angle,r,y);
      strands[0].push(center);
      strands[1].push(polar(angle,r+.03,y + .09 * Math.cos(4*angle)));
      strands[2].push(polar(angle,r+.025,y - .17 * Math.sin(3*angle+.3)));
      if (!lastBulb || center.distanceTo(lastBulb) > .235) {
        sparkle(center,range(.65,.95),choose(warm),1.28,2.25);
        lastBulb = center;
      }
      if (random() < .67) {
        const dust = polar(angle, r + range(-.05,.12),y + range(-.12,.12));
        sparkle(dust,range(.10,.31),choose(warm),1.1);
      }
    }
    for (const [index, path] of strands.entries()) {
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(path),
        new THREE.LineBasicMaterial({color:0xffcf73, transparent:true, opacity:index ? .53 : .96}));
      tree.add(line);
    }
    const lights = [...warm, '#ff597d','#ff8baa','#ffc5dc','#ffefdb'];
    for (let i = 0; i < 3500; i++) {
      const y = base + (top-base)*(1-Math.sqrt(random()));
      const r = radius(y) * range(.88,1.09) + .05;
      const p = polar(range(0,tau),r,y);
      const big = random() < .15;
      sparkle(p, big ? range(.54,1.04) : range(.09,.39),choose(lights),range(.74,1.8),big ? 2.2 : 0);
    }
    for (let i=0; i<550; i++) {
      const y = range(.6,12);
      const r = radius(y) + .15 + random() ** 3 * 1.75;
      sparkle(polar(random()*tau,r,y),range(.09,.38),choose(warm), range(.5,1.6),1);
    }
  }

  function ornaments() {
    const palette = [0xc70a32,0xffc360,0xe13053,0xffdfa1,0xdd2950,0xff9d99,0xffce70];
    const count = 136;
    const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1,24,16),
      new THREE.MeshStandardMaterial({metalness:.68,roughness:.19,envMapIntensity:1.55}), count);
    const caps = new THREE.InstancedMesh(new THREE.CylinderGeometry(.25,.27,.32,12),
      new THREE.MeshStandardMaterial({color:0xffcd78,metalness:.65,roughness:.3}),count);
    const placed = [];
    const ball = new THREE.Object3D();
    for (let tries=0; placed.length<count && tries<3500; tries++) {
      const y = 1.52 + 9.15*(1 - Math.sqrt(random()));
      const angle = random()*tau;
      const size = range(.125,.252) * (1 - .037 * y);
      const p = polar(angle,radius(y)+size*.65,y);
      if (placed.some(item => p.distanceTo(item) < .64)) continue;
      const index = placed.length;
      placed.push(p);
      ball.position.copy(p);
      ball.scale.setScalar(size);
      ball.updateMatrix();
      balls.setMatrixAt(index,ball.matrix);
      balls.setColorAt(index,new THREE.Color(palette[index%palette.length]));
      ball.position.y += size*1.04;
      ball.updateMatrix();
      caps.setMatrixAt(index,ball.matrix);
      sparkle(p.clone().add(new THREE.Vector3(-size*.37,size*.51,size*.8)),.29,'#fff5db',.96,2.4);
    }
    balls.count = caps.count = placed.length;
    tree.add(balls,caps);
  }

  function crown() {
    const star = new THREE.Group();
    const faces = [];
    const colors = [];
    const vertices = Array.from({length:10},(_,i)=>{
      const a = i * Math.PI/5;
      const r = i%2 ? .335 : .77;
      return [Math.sin(a)*r, Math.cos(a)*r, 0];
    });
    for (let i=0;i<10;i++) {
      faces.push(0,0,.29,...vertices[i],...vertices[(i+1)%10]);
      colors.push(1,.94,.52, ...(i%2 ? [1,.44,.06, .74,.23,.023] : [1,.97,.65, 1,.64,.16]));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(faces,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    star.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
    star.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(vertices.map(v=>new THREE.Vector3(...v))),
      new THREE.LineBasicMaterial({color:0xfff8d8})));
    star.position.y = 12.02;
    scene.add(star);
    const glow = document.createElement('canvas');
    glow.width = glow.height = 256;
    const context = glow.getContext('2d');
    const gradient = context.createRadialGradient(128,128,0,128,128,128);
    gradient.addColorStop(0,'#fffad2');
    gradient.addColorStop(.14,'#ffe683c7');
    gradient.addColorStop(.34,'#ffab494a');
    gradient.addColorStop(.69,'#ff953014');
    gradient.addColorStop(1,'#ff811100');
    context.fillStyle = gradient;
    context.fillRect(0,0,256,256);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map:new THREE.CanvasTexture(glow), depthWrite:false, transparent:true
    }));
    halo.position.z = -.15;
    halo.scale.set(4.5,4.5,1);
    star.add(halo);
    sparkle(new THREE.Vector3(0,12.02,0),5.3,'#ffaf43',1.75,1.2);
    for (let i=0;i<145;i++) {
      const a = random()*tau;
      const distance = .37 + random()**2 * .97;
      sparkle(new THREE.Vector3(Math.sin(a)*distance,12.02+Math.cos(a)*distance,range(-.22,.22)),range(.08,.31),choose(warm),1.4);
    }
    return star;
  }

  function snowGlints() {
    for (let i=0; i<840; i++) {
      const a = random() * tau;
      const distance = range(3.5,8.2);
      const point = polar(a,distance,-.52);
      if (point.z > 5.15) continue;
      sparkle(point,range(.07,.26), choose(warm),range(.21,.99),random() < .08 ? 2 : 0);
    }
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new THREE.RoomEnvironment();
  scene.environment = pmrem.fromScene(room,.04).texture;
  room.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xffe6d4,0x9ba9ef,.72));
  const key = new THREE.DirectionalLight(0xffe3ad,1.34);
  key.position.set(-5,10,4);
  scene.add(key);
  for (const side of [-1,1]) {
    const light = new THREE.PointLight(side > 0 ? 0xffbe76 : 0xff9071,26,13);
    light.position.set(3.1*side,3.6,5);
    scene.add(light);
  }
  foliage();
  garlands();
  ornaments();
  const star = crown();
  snowGlints();
  const gift = createPresents(scene);
  buildSparkles();
  function update(time,rotation) {
    tree.rotation.y = rotation;
    star.rotation.y = .15 * Math.sin(time*.74);
    viewport.value = renderer.domElement.height;
    clock.value = time;
  }
  return {update, gift, star};
}


// 开场与主画面共用相机和 WebGL 上下文，光迹和飞星走同一条三维曲线。
function createOpening(renderer, scene, camera, christmas) {
  const launch = 2.12;
  const arrival = 6.78;
  const ignite = 7.12;
  const duration = 8.68;
  const tau = Math.PI * 2;
  const smooth = (a,b,t) => {
    const u = Math.max(0,Math.min(1,(t-a)/(b-a)));
    return u*u*(3-2*u);
  };
  const polar = (a,r,y) => new THREE.Vector3(r*Math.sin(a),y,r*Math.cos(a));
  let seed = 9125;
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  }

  const magic = new THREE.Scene();
  magic.environment = scene.environment;
  magic.add(new THREE.HemisphereLight(0xffeced,0xc1a1df,1.46));
  const lantern = new THREE.PointLight(0xffbe91,10,8);
  lantern.position.set(-1.1,3.1,2.1);
  magic.add(lantern);
  const {box,lid} = christmas.gift;
  const star = christmas.star.clone();
  magic.add(box,star);
  const gleam = new THREE.Mesh(new THREE.PlaneGeometry(4.7,4.7),
    new THREE.MeshBasicMaterial({
      map:star.children.find(part=>part.isSprite).material.map,
      transparent:true, depthWrite:false, color:0xff99a8
    }));
  gleam.rotation.x = -Math.PI/2;
  gleam.position.y = -.018;
  magic.add(gleam);

  function orbit(u) {
    // 起飞时绕行较慢，向上收窄时加速，最后停在原场景树顶星的位置。
    const theta = tau*5.4*u*(.7+.3*u) - Math.PI/2;
    const width = 4.67*Math.pow(1-u,.92);
    const y = 1.51 + 10.51*u - .24*(1-u)*Math.cos(theta);
    return polar(theta,width,y);
  }
  function flight(t) {
    if (t >= launch) return orbit(Math.min(1,(t-launch)/(arrival-launch)));
    const start = new THREE.Vector3(0,1.1,0);
    const lifted = new THREE.Vector3(0,2.54,.36);
    if (t < 1.35) return start.lerp(lifted,smooth(.64,1.35,t));
    const u = smooth(1.35,launch,t);
    return lifted.lerp(orbit(0),u).add(new THREE.Vector3(0,.62,1.8).multiplyScalar(Math.sin(u*Math.PI)));
  }

  const uniforms = {
    seconds:{value:0}, pixels:{value:0}, heat:{value:0}, sweep:{value:0}
  };
  const positions = [];
  const motion = [];
  const style = [];
  function dust(point,birth,kind,diameter,energy,hue=random()) {
    positions.push(point.x,point.y,point.z);
    motion.push(birth,kind,random()*tau,random());
    style.push(diameter,energy,hue);
  }

  // 0 地面涟漪。1 光丝。2 尾焰。3 松枝星尘。4 盒中飞溅的星火。
  for (let ring=0;ring<4;ring++) {
    for (let i=0;i<2200;i++) {
      const radius = (ring ? 3.9+ring*1.55 : 1.19) + (random()-.5)**3*.85;
      const position = polar(tau*random(),radius,.027+random()**3*.12);
      dust(position,ring ? 1.02+ring*.3 : -.7,0,.018+random()**4*.082,.14+random()*.56);
    }
  }
  for (let i=0;i<8200;i++) {
    const time = .72 + (arrival-.72)*i/8200;
    const point = flight(time);
    const density = Math.max(.14, Math.min(1,(arrival-time)*.58));
    const energy = time < launch ? .31 : density;
    dust(point,time,1,.068,.56*energy,.48);
    if (i%3 === 0) dust(point,time,1,.32,.038*energy,.13);
    if (i%2 === 0) {
      const wave = Math.sin(time*11)*.092;
      const offset = polar(time*23,wave,wave);
      dust(point.clone().add(offset),time,1,.042,.37*energy,.84);
    }
    const spray = polar(random()*tau,random()**2*.36,random()**2*.5-.17);
    dust(point.add(spray),time,2,.025+random()**4*.16,(.29+random()*.73)*Math.sqrt(energy));
  }
  // 每一层都有内凹的根部和上翘的枝梢，粒子随飞星经过从外侧卷入。
  const count = innerWidth < 700 ? 25500 : 44000;
  for (let i=0;i<count;i++) {
    const level = 1-Math.sqrt(random());
    const theta = random()*tau;
    const tuft = (level*12+.09*Math.sin(theta*5+level*18))%1;
    const spread = (1-level)**.91;
    const edge = Math.pow(random(),.19);
    const radius = (.13 + 4.32*spread) * (1.04-.32*tuft) * edge;
    const height = 1.53 + level*10.1 + .16*Math.cos(theta*8+level*8)*spread
      + (random()-.5)*.26 + .67*spread*(1-edge);
    const point = polar(theta,radius,height);
    const birth = launch + level*(arrival-launch) + random()*.43;
    const size = .017 + random()**5*.069;
    dust(point,birth,3,size,.28+random()*.78);
    if (i%67 === 0) {
      dust(point,birth,3,.15+random()*.21,.14+random()*.36,.95);
    }
  }
  for (let i=0;i<2400;i++) {
    const angle = random()*tau;
    const speed = .5 + random()*4;
    dust(polar(angle,speed,random()*4.5),.61+random()*.36,4,.03+random()**3*.085,.63+random());
  }
  // 星芒和镜头光晕也在三维空间里跟随星星。
  for (const [diameter,energy] of [[4.8,.36],[1.73,.51],[.62,.67]]) {
    dust(new THREE.Vector3(),0,5,diameter,energy,.88);
  }
  uniforms.beacon = {value:new THREE.Vector3()};
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('motion',new THREE.Float32BufferAttribute(motion,4));
  geometry.setAttribute('style',new THREE.Float32BufferAttribute(style,3));
  const material = new THREE.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, depthTest:true,
    blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor,
    blendSrcAlpha:THREE.ZeroFactor, blendDstAlpha:THREE.OneFactor,
    vertexShader:`
      uniform float seconds, pixels, heat, sweep;
      uniform vec3 beacon;
      attribute vec4 motion;
      attribute vec3 style;
      varying vec3 tint;
      varying float kind;
      void main() {
        float age = seconds-motion.x;
        kind = motion.y;
        if (age < 0.) {
          gl_Position = vec4(2.,2.,2.,1.);
          gl_PointSize = 1.;
          return;
        }
        float seed = motion.z;
        float noise = motion.w;
        vec3 p = position;
        float twinkle = .5+.5*sin(seed*23.+seconds*(2.+noise*4.));
        float strength = style.y;
        float size = style.x;
        if (kind == 0.) {
          p.xz *= smoothstep(0.,1.5,age);
          strength *= (.23+twinkle)*smoothstep(.1,.8,age);
          if(motion.x<0.) strength *= 1.-smoothstep(1.3,2.5,seconds);
        } else if (kind == 1.) {
          strength *= .89+1.14*exp(-age*3.);
          if (motion.x < 2.12) strength *= 1.-smoothstep(.18,1.12,age);
          else strength *= clamp(1.+p.z*.13,.44,1.6);
        } else if (kind == 2.) {
          p.y -= .74*age*age;
          p.xz += vec2(sin(seed),cos(seed))*age*.54;
          strength *= (.35+twinkle)*(1.-smoothstep(.08,.6+noise,age));
        } else if (kind == 3.) {
          float loose = 1.-smoothstep(0.,.82,age);
          float angle = loose*1.4+seconds*.12;
          p.xz = mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xz;
          p.xz *= 1.+loose*noise*.52;
          p.y += .047*sin(seed+seconds*2.)-loose*noise*1.65;
          strength *= (.24+twinkle*twinkle)*smoothstep(0.,.42,age);
          size *= 1.+.45*twinkle;
        } else if (kind == 4.) {
          p.xz *= 1.-exp(-age*1.65);
          p.y = 1.03 + age*position.y - 2.6*age*age;
          strength *= (1.-smoothstep(.18,1.6,age))*smoothstep(0.,.38,p.y);
        } else {
          p = beacon;
          strength *= smoothstep(.49,.82,seconds)*(1.+.9*heat);
          size *= .94+.08*sin(seconds*6.)+heat*.63;
        }
        vec4 eye = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*eye;
        float screenY = .5-.5*gl_Position.y/gl_Position.w;
        float wave = sweep-screenY;
        float light = exp(-abs(wave)*23.)*smoothstep(0.,.8,seconds);
        strength *= 1.-smoothstep(.01,.19,wave);
        vec3 ice = mix(vec3(.43,.69,1.),vec3(.98,.83,1.),style.z);
        vec3 rose = mix(vec3(1.,.33,.44),vec3(1.,.83,.57),style.z);
        vec3 palette = mix(rose,ice,smoothstep(1.1,2.8,seconds));
        if (kind==3. && noise>.83) palette = mix(ice,rose,.72);
        if (kind == 1.) palette = mix(palette,vec3(1.,.91,.73),.38);
        palette = mix(palette,rose,smoothstep(-.31,.02,wave));
        float diameter = size * pixels * projectionMatrix[1][1]/(-2.*eye.z);
        gl_PointSize = max(1.6,diameter);
        strength *= min(1.,diameter/1.6);
        tint = palette * strength * (1.+light*2.7);
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying float kind;
      void main() {
        vec2 p = abs(gl_PointCoord*2.-1.);
        float d = length(p);
        if(d>1.) discard;
        float glow = exp(-4.8*d*d);
        if (kind == 5.) {
          float rays = exp(-min(p.x,p.y)*95.)*pow(1.-d,2.);
          float diagonal = exp(-abs(p.x-p.y)*85.)*pow(1.-d,4.);
          glow = exp(-5.5*d)+rays+diagonal*.44;
        }
        gl_FragColor = vec4(tint*glow,1.);
      }`
  });
  const cloud = new THREE.Points(geometry,material);
  cloud.frustumCulled = false;
  cloud.renderOrder = 8;
  magic.add(cloud);

  // 在原树之上逐行消去尚未点亮的部分，星尘在扫光的边缘化成松枝。
  const veil = new THREE.Scene();
  const curtain = new THREE.ShaderMaterial({
    uniforms, transparent:true, depthTest:false, depthWrite:false,
    blending:THREE.CustomBlending, blendSrc:THREE.ZeroFactor, blendDst:THREE.OneMinusSrcAlphaFactor,
    vertexShader:`
      varying vec2 point;
      void main() {
        point = uv;
        gl_Position = vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      uniform float sweep;
      varying vec2 point;
      void main() {
        float edge = 1.-point.y + .038*sin(point.x*19.) + .035*abs(point.x-.5);
        float covered = smoothstep(-.12,.09,edge-sweep);
        gl_FragColor = vec4(0.,0.,0.,covered);
      }`
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2,2),curtain);
  screen.frustumCulled = false;
  veil.add(screen);

  function draw(t) {
    const lift = smooth(.48,1.17,t);
    const pullBack = smooth(.76,2.74,t);
    const flash = Math.exp(-((t-6.99)**2)/.048);
    const sweep = -.22+1.52*smooth(ignite-.25,duration,t);
    const point = flight(t);
    uniforms.seconds.value = t;
    uniforms.pixels.value = renderer.domElement.height;
    uniforms.beacon.value.copy(point);
    uniforms.heat.value = flash;
    uniforms.sweep.value = sweep;

    gleam.material.opacity = .68*(1-smooth(.92,2.25,t));
    box.visible = t<1.99;
    box.scale.setScalar(1.06*(1-smooth(1.17,1.99,t)));
    box.rotation.y = -.48+.28*t;
    box.rotation.z = .029*Math.sin(31*t)*(1-lift);
    lid.position.set(-.65*lift,.87*lift,.1*lift);
    lid.rotation.z = .37*lift;
    lid.scale.setScalar(1-smooth(.94,1.32,t));
    lantern.intensity = 11 + 34*Math.exp(-((t-.77)**2)/.042);
    star.position.copy(point);
    star.visible = t>.68 && sweep < .14;
    star.scale.setScalar(smooth(.68,1.23,t)*(.62+.38*smooth(6.44,arrival,t)));
    star.rotation.z = (t-arrival)*2.65*(1-smooth(6.36,arrival,t));
    star.rotation.y = .26*Math.sin(4*t);
    world.style.setProperty('--valley',.16+.19*pullBack+.65*smooth(6.8,8.59,t));
    world.style.setProperty('--light',flash*.35);
    world.style.setProperty('--mist',smooth(6.95,8.43,t));

    if (sweep > -.16) {
      christmas.update(t,0);
      renderer.render(scene,camera);
      renderer.autoClear = false;
      renderer.render(veil,camera);
      renderer.clearDepth();
      renderer.render(magic,camera);
      renderer.autoClear = true;
    } else {
      renderer.render(magic,camera);
    }
  }
  return {draw,duration};
}

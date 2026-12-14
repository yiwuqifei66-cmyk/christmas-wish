function createPresents(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'white');
  gradient.addColorStop(.48,'#ffffffa8');
  gradient.addColorStop(1,'#ffffff00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,128,128);
  const mask = new THREE.CanvasTexture(canvas);
  function pool(x,z,width,depth,color,opacity,y=0) {
    const mat = new THREE.MeshBasicMaterial({map:mask, color, transparent:true, opacity, depthWrite:false});
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width,depth),mat);
    plane.position.set(x,y,z);
    plane.rotation.x = -Math.PI/2;
    plane.renderOrder = y < 0 ? -3 : -2;
    scene.add(plane);
  }
  pool(0,0,16,14,0xffbc79,.72,-.04);
  pool(0,0,10,8,0x34142a,.94);
  const gold = 0xe7ac5d;
  const ruby = 0x990e29;
  const blush = 0xec8492;
  const ivory = 0xffdfad;
  const boxes = [
    [-3.92,1.53,.91,.78,ivory,ruby,.35],
    [-2.86,2.40,1.28,1.22,ruby,gold,-.22],
    [-1.91,3.37,.92,.72,blush,ivory,.28],
    [-.89,3.20,1.02,1.03,gold,ruby,-.18],
    [.29,3.61,1.16,.67,ivory,gold,.23],
    [1.60,2.85,1.39,1.21,ruby,gold,-.31],
    [2.85,3.17,.90,.69,gold,ruby,.21],
    [3.65,1.79,1.00,.92,blush,ivory,-.45]
  ];
  let openingGift;
  for (const [x,z,width,height,paper,ribbon,angle] of boxes) {
    const group = new THREE.Group();
    const wrapping = new THREE.MeshStandardMaterial({color:paper,roughness:.42,metalness:.18});
    const silk = new THREE.MeshStandardMaterial({color:ribbon,roughness:.25,metalness:.58,side:THREE.DoubleSide});
    function parcel(w,h,d,y,material) {
      const mesh = new THREE.Mesh(new THREE.RoundedBoxGeometry(w,h,d,2,.018),material);
      const positions = mesh.geometry.attributes.position;
      const shades = [];
      for (let i=0; i<positions.count; i++) {
        const level = positions.getY(i)/h+.5;
        const rim = Math.abs(positions.getX(i)/w)*2;
        const light = .43 + .46*level + .13*rim - .30*Math.pow(level,14);
        shades.push(light,light,light);
      }
      mesh.geometry.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
      material.vertexColors = true;
      mesh.position.y = y;
      group.add(mesh);
    }
    parcel(width,height*.82,width,height*.41,wrapping);
    parcel(width*1.05,height*.19,width*1.05,height*.911,wrapping);
    parcel(width*.16,height+.02,width*1.064,height*.5,silk);
    parcel(width*1.064,height+.02,width*.16,height*.5,silk);
    for (const side of [-1,1]) {
      // 两片弯起的缎带，中央稍微收窄。
      const surface = new THREE.PlaneGeometry(1,1,28,1);
      const points = surface.attributes.position;
      for (let i=0;i<points.count;i++) {
        const t = (points.getX(i)+.5)*Math.PI*2;
        const out = .5-.5*Math.cos(t);
        points.setXYZ(i,side*width*.345*out,height+width*(.065+.132*out+.091*Math.sin(t)),
          points.getY(i)*width*(.07+.12*out)+side*.065*width*out);
      }
      surface.computeVertexNormals();
      const satin = silk.clone();
      satin.vertexColors = false;
      group.add(new THREE.Mesh(surface,satin));
    }
    parcel(width*.14,width*.12,width*.13,height+.06*width,silk);
    group.position.set(x,0,z);
    group.rotation.y = angle;
    scene.add(group);
    if (!openingGift && paper === ruby) {
      // 开场沿用树下第一只红盒，把盖子、蝴蝶结和盒身分开控制。
      const box = new THREE.Group();
      const lid = new THREE.Group();
      group.children.forEach((part,index)=>{
        const copy = part.clone();
        if (index === 2 || index === 3) {
          copy.scale.y = .82;
          copy.position.y *= .82;
          const band = part.clone();
          band.scale.y = .195;
          band.position.y *= 1.83;
          lid.add(band);
        }
        if (index === 0 || index === 2 || index === 3) box.add(copy);
        else lid.add(copy);
      });
      box.add(lid);
      openingGift = {box,lid};
    }
    pool(x,z,2.48*width,2.38*width,0x191a30,.83,.01);
  }
  return openingGift;
}

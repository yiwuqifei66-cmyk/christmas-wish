// 近处的雪更大、更虚，远处的雪更慢。礼物打开时在同一画布上绘制烟花。
function winterSky(canvas, reduced) {
  const ctx = canvas.getContext('2d');
  const flakes = [];
  const fireworks = [];
  let width, height, last = 0;
  function texture(color, blur) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const brush = sprite.getContext('2d');
    const gradient = brush.createRadialGradient(32,32,0,32,32,32);
    gradient.addColorStop(0,color);
    gradient.addColorStop(blur ? .15 : .45, color + (blur ? 'c0' : 'ee'));
    gradient.addColorStop(1,color+'00');
    brush.fillStyle = gradient;
    brush.fillRect(0,0,64,64);
    return sprite;
  }
  const snow = texture('#f5f9ff',false);
  const soft = texture('#e3edff',true);
  const gold = texture('#ffd997',true);
  const rose = texture('#ff9d9c',true);
  function fit() {
    const density = Math.min(devicePixelRatio,1.5);
    width = innerWidth;
    height = innerHeight;
    canvas.style.width = width+'px';
    canvas.style.height = height+'px';
    canvas.width = width*density;
    canvas.height = height*density;
    ctx.setTransform(density,0,0,density,0,0);
    flakes.length = 0;
    const count = Math.min(1100,Math.max(210,width*height/1650));
    for (let i=0;i<count;i++) {
      const depth = Math.random() ** 3;
      const near = depth > .82;
      flakes.push({
        x:Math.random()*width, y:Math.random()*height, depth,
        size: (near ? 9 + Math.random()*13 : 1.35 + depth*5) * Math.min(1.32,height/785),
        opacity:near ? .12+Math.random()*.24 : .35+Math.random()*.56,
        phase:Math.random()*6.28, sprite:near ? soft : snow
      });
    }
    if (reduced) draw(0);
  }
  function draw(now) {
    if (!reduced) requestAnimationFrame(draw);
    if (now && now-last < 30) return;
    const dt = Math.min(.08,(now-last)*.001);
    last = now;
    ctx.clearRect(0,0,width,height);
    for (const flake of flakes) {
      const sway = Math.sin(flake.phase+now*.00072);
      flake.y = (flake.y+dt*(14+flake.depth*63))%(height+24);
      flake.x = (flake.x+width+24+dt*(6+sway*(10+flake.depth*22)))%(width+24);
      ctx.globalAlpha = flake.opacity*(.8+.2*sway);
      ctx.drawImage(flake.sprite,flake.x-12,flake.y-12,flake.size,flake.size);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i=fireworks.length-1;i>=0;i--) {
      const spark = fireworks[i];
      const age = (now-spark.start)/1000;
      if (age < 0) continue;
      if (age > 1.6) {
        fireworks.splice(i,1);
        continue;
      }
      for (let j=0;j<6;j++) {
        const t = Math.max(0,age-j*.015);
        const distance = (1 - Math.exp(-2.9*t))*spark.radius;
        const x = spark.x + distance*Math.cos(spark.angle);
        const y = spark.y + distance*Math.sin(spark.angle) + t*t*69;
        ctx.globalAlpha = (1-age/1.6)*(1-j/6);
        ctx.drawImage(spark.sprite,x-4,y-4,8,8);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
  fit();
  window.addEventListener('resize',fit);
  if (!reduced) requestAnimationFrame(draw);
  return function celebrate() {
    if (reduced) return;
    for (const [x,y,delay] of [[.33,.43,0],[.69,.31,120],[.48,.24,210]]) {
      for (let i=0;i<110;i++) {
        fireworks.push({x:x*width,y:y*height,start:performance.now()+delay,
          angle:i*2.4,radius:(.09+Math.random()*.2)*Math.min(width,height),
          sprite:Math.random()>.28 ? gold : rose});
      }
    }
  };
}

// 离线音乐盒。仅在点击后创建音频设备，关闭时释放所有已排程的声音。
function setupMusic(button) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) {
    button.hidden = true;
    return;
  }
  let audio;
  let timer;
  let step = 0;
  const tune = [
    [62,69,78],81,85,88,86,81,78,76,
    [59,66,74],78,81,85,83,78,74,null,
    [55,62,71],74,78,81,83,81,78,74,
    [57,64,73],76,81,83,85,null,81,76,
    [62,69,78],81,86,90,88,85,81,78,
    [59,66,76],78,81,83,86,85,81,null,
    [55,62,74],78,81,83, [57,64,76],81,78,76,
    [50,57,74],69,74,78,81,null,86,null
  ];
  function note(midi,start,volume) {
    for (const partial of [1,2,3.01]) {
      const voice = audio.createOscillator();
      const gain = audio.createGain();
      voice.frequency.value = 440*2**((midi-69)/12)*partial;
      gain.gain.setValueAtTime(.0001,start);
      gain.gain.exponentialRampToValueAtTime(volume/(partial*partial),start+.018);
      gain.gain.exponentialRampToValueAtTime(.0001,start+2.8/partial);
      voice.connect(gain).connect(audio.destination);
      voice.start(start);
      voice.stop(start+3);
    }
  }
  function playBar() {
    const start = audio.currentTime+.045;
    const beat = .365;
    for (let i=0;i<8;i++) {
      const chord = tune[step++ % tune.length];
      if (chord === null) continue;
      [chord].flat().forEach((pitch,index)=>note(pitch,start+i*beat+.036*index,pitch<70 ? .035 : .055));
    }
  }
  button.onclick = () => {
    if (audio) {
      clearInterval(timer);
      audio.close();
      audio = null;
    } else {
      audio = new Audio();
      audio.resume();
      step = 0;
      playBar();
      timer = setInterval(playBar,2920);
    }
    button.setAttribute('aria-pressed',String(Boolean(audio)));
    button.title = audio ? '关闭音乐' : '播放音乐';
    button.setAttribute('aria-label',button.title);
  };
}

import {stats} from './economy.js';

const clamp = (n,lo,hi) => Math.max(lo,Math.min(n,hi));
const damp = (a,b,rate,dt) => b+(a-b)*Math.exp(-rate*dt);
const lane = 5.1;

// Corners are handled by the road coordinate frame. Each coin run marks an open
// passage. Moving traffic stays outside the three racing lines, even at rest.
const paths = [
  [0,-1,-1,1,0,1,-1,1],
  [0,1,-1,0,-1,1,1,-1,0,1,-1],
  [0,-1,1,0,1,-1,1,-1,0,-1,1,0,1,-1,1],
  [0,1,-1,1,0,-1,1,-1,0,1,-1,1,-1,0,1,-1,1,-1,0,1,-1]
];
function course(stage) {
  const {id,length}=stage, items=[];
  function add(kind,s,u,variant=0,speed=0) {
    items.push({kind,s,u,speed,variant,active:true});
  }
  const count=Math.max(3, Math.round(length/[132,122,115,105][id]));
  const stride=(length-108)/(count-1);
  const path=paths[id];
  for(let i=0;i<count;i++) {
    const line=path[i%path.length], s=54+i*stride;
    for(let j=0;j<4;j++) add('coin',s+(j-1.5)*Math.min(16,stride*.14),line*lane,j);
    if(!i) continue;
    // Single barriers leave two options. Later stages have paired barriers.
    const other=line ? [0,-line] : [path[(i-1)%path.length] || 1, -(path[(i-1)%path.length] || 1)];
    const paired= i % [5,3,2,1][id]===0;
    add('barrier',s,other[0]*lane,i%4);
    if(paired) add('barrier',s,other[1]*lane,(i+1)%4);
  }
  for(let i=0,s=78;s<length-55;s+=[161,147,133,114][id],i++)
    add('traffic',s,(i%2===0?-1:1)*8.25,(i+id)%4,10+(i*5+id)%9);
  for(let i=1;i<=4;i++) add('gate',i*length/4,0,i-1);
  return items.sort((a,b)=>a.s-b.s);
}

export function createDrive() {
  const state={}, audio=engineSound();
  let stage,model,grip,maxSpeed,power,hand,pedal,collisionDelay,shiftDelay,driftHold;
  function road() {
    const s=state.s, x=stage.center(s);
    const lo=Math.max(0,s-1), hi=Math.min(stage.length,s+1);
    const before=stage.center(lo),after=stage.center(hi);
    state.x=x+state.u;
    state.z=-s;
    state.slope=(after-before)/(hi-lo);
    state.curve=lo===s||hi===s ? 0 :
      clamp(2*((after-x)/(hi-s)-(x-before)/(s-lo))/(hi-lo),-.034,.034);
    state.yaw=-Math.atan(state.slope+state.lateral/Math.max(15,state.speed))+state.slip;
  }

  function reset(config,level) {
    stage=level;
    model=config.model;
    const spec=stats(config);
    grip=spec.grip/84;
    maxSpeed=spec.top/3.6;
    // Integrate dv/dt = power*(1-(v/vmax)^2) to match the displayed 0–100 time.
    power=maxSpeed*Math.atanh(100/spec.top)/spec.accel;
    hand=pedal=collisionDelay=shiftDelay=driftHold=0;
    const items=course(stage);
    Object.assign(state,{
      s:0,u:0,lateral:0,speed:0,steer:0,gear:1,rpm:.12,slip:0,drift:0,score:0,
      braking:false,hit:0,hits:0,lastHit:null,coins:0,coinFlash:0,checkFlash:0,
      totalCoins:items.filter(it=>it.kind==='coin').length,checkpoints:0,totalCheckpoints:4,
      started:false,elapsed:0,result:null,items
    });
    road();
  }

  function impact(kind,factor) {
    if (collisionDelay>0) return;
    collisionDelay=.48;
    state.hit=clamp(.2+state.speed/68,.25,1);
    state.lastHit=kind;
    state.hits++;
    state.speed*=factor;
    audio.hit(state.hit);
  }

  function objects(dt) {
    const s=state;
    for (const item of s.items) {
      if (!item.active) continue;
      item.s+=dt*item.speed;
      const gap=item.s-s.s, side=item.u-s.u;
      if (gap < -20 || item.s>stage.length) {item.active=false;continue;}
      if (gap>5) continue;
      if (item.kind==='gate') {
        if (!item.passed && gap<=0) {
          item.passed=true;
          s.checkpoints++;
          s.checkFlash=1;
          if (item.variant!==3) audio.chime(false);
        }
      } else if (item.kind==='coin') {
        if (Math.abs(gap)<2.35 && Math.abs(side)<2.08) {
          item.active=false;
          s.coins++;
          s.coinFlash=1;
          audio.chime(false,true);
        }
      } else {
        const car=item.kind==='traffic';
        if (Math.abs(gap)<(car?4.36:2.78) && Math.abs(side)<(car?1.95:2.65)) {
          item.active=false;
          impact(item.kind,car ? .53 : .61);
          s.lateral-=Math.sign(side)*2.8;
        }
      }
    }
  }

  function step(dt,input) {
    const s=state, speed=s.speed;
    const gas=clamp(+input.gas||0,0,1), brake=clamp(+input.brake||0,0,1);
    if(!s.started && !gas) return;
    s.started=true;
    s.elapsed=Math.min(stage.limit,s.elapsed+dt);
    s.hit*=Math.exp(-6*dt);
    s.coinFlash=Math.max(0,s.coinFlash-3.7*dt);
    s.checkFlash=Math.max(0,s.checkFlash-1.38*dt);
    collisionDelay-=dt;
    shiftDelay-=dt;
    const axis=clamp((+input.right||0)-(+input.left||0),-1,1);
    s.steer=damp(s.steer,axis,axis?10:16,dt);
    const handbrake=clamp(+input.drift||0,0,1);
    const slipRequest=Math.max(handbrake,brake*.76*Math.abs(axis));
    hand=damp(hand,speed>11?slipRequest:0,10,dt);
    s.braking=!!(brake||handbrake);
    pedal=damp(pedal,gas*(1-brake),10,dt);
    const thrust=power*(1-(speed/maxSpeed)**2)*gas*(1-brake);
    const coast=(1-gas)*(1.24+.045*speed);
    const drag=brake*(12*grip+.12*speed)+handbrake*(1.5+.075*speed);
    const corner=Math.min(1.35,Math.abs(s.curve)*speed*speed*.032)/grip;
    s.speed=clamp(speed+dt*(thrust-coast-drag-corner*(1-.57*hand)),0,maxSpeed);

    // Steering chooses lateral velocity. A light return spring helps the driver
    // settle onto a lane after a tap, but doesn't force the car back to centre.
    const lateralSpeed=Math.min(speed*.68,6.5+speed*.16,17.8)*Math.sqrt(grip);
    const outward=-clamp(s.curve*speed*speed*.063/grip,-3.1,3.1);
    const error=clamp(Math.round(s.u/lane),-1,1)*lane-s.u;
    const settle=Math.abs(s.steer)<.1 && Math.abs(error)<1.75 ? error*1.72:0;
    const target=lateralSpeed*s.steer*(1+.21*hand)+outward*(1-.75*hand)+settle;
    s.lateral=damp(s.lateral,speed>0?target:0,(axis?11:14)-hand*5,dt);
    s.u+=s.lateral*dt;
    if (Math.abs(s.u)>9.88) {
      impact('wall',.67);
      s.u=Math.sign(s.u)*9.82;
      s.lateral=-Math.sign(s.u)*2.6;
    }
    s.slip=damp(s.slip,-s.steer*hand*.37,9,dt);
    if (speed>10 && Math.abs(s.slip)>.084) {
      s.drift+=dt*13*speed*Math.abs(s.slip);
      driftHold=.56;
    } else if (s.drift && (driftHold-=dt)<=0) {
      s.score+=Math.round(s.drift);s.drift=0;
    }
    s.s=Math.min(stage.length,s.s+dt*s.speed/Math.hypot(1,s.slope));
    objects(dt);
    road();
    const shift=[0,.21,.36,.51,.67,.84,1.04], ratio=s.speed/maxSpeed;
    if (model!==6) {
      if (ratio>shift[s.gear] && s.gear<6) {s.gear++;shiftDelay=.09;}
      if (ratio<shift[s.gear-1]-.025 && s.gear>1) s.gear--;
    }
    const revs = model===6 ? .08+.9*ratio : .12+.81*ratio/shift[s.gear]+hand*.12+pedal*.07;
    s.rpm=damp(s.rpm,clamp(revs,.08,1),17,dt);

    if (s.s>=stage.length || s.elapsed>=stage.limit) {
      s.score+=Math.round(s.drift);s.drift=0;
      s.result=s.s<stage.length ? 'timeout' : s.coins<stage.goal ? 'short':'win';
      if (s.result==='win') audio.chime(true);
    }
  }
  function update(dt,input={}) {
    if (!stage || state.result) return;
    dt=clamp(dt,0,.15);
    const n=Math.ceil(dt*100);
    for (let i=0;i<n && !state.result;i++) step(dt/n,input);
    audio.update(state,model,shiftDelay>0?0:pedal,hand);
  }
  return {state,reset,update,pause:audio.pause,setAudio:audio.enable};
}

function engineSound() {
  let ctx, output, intake, block, tone, turbo, electric, tire, road, skid, thump, enabled = false;
  function connect(src, dst, gain) {
    const volume = ctx.createGain();
    volume.gain.value = gain;
    src.connect(volume).connect(dst);
    return volume;
  }
  function filter(type, freq, q = .7) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }
  function oscillator(type, levels) {
    const node = ctx.createOscillator();
    if (levels) {
      node.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(levels.length), new Float32Array(levels)));
    } else node.type = type;
    node.start();
    return node;
  }
  function setup() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    output = ctx.createGain();
    output.gain.value = 0;
    output.connect(ctx.destination);
    intake = filter('lowpass',400,1.8);
    block = oscillator(null,[0,.27,.76,.14,.34,.23,.05,.09,.17,.05,.03,.022,.046]);
    tone = oscillator(null,[0,.55,.22,.043,.086,.14,.08,.072,.014,.051]);
    turbo = oscillator('sine');
    block.connect(intake);
    connect(tone,intake,.49);
    connect(turbo,intake,.06);
    intake.level = connect(intake,output,.13);
    electric = oscillator(null,[0,.96,.29,.11,0,.04]);
    electric.level = connect(electric,output,0);
    const noise = ctx.createBuffer(1,Math.floor(ctx.sampleRate*2.07),ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i] = Math.random()*2-1;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    source.start();
    const roadNoise = filter('bandpass',560,.69);
    const tireNoise = filter('bandpass',2650,1.5);
    skid = filter('bandpass',970,16);
    source.connect(roadNoise); source.connect(tireNoise); source.connect(skid);
    thump = filter('lowpass',320,1.9);
    source.connect(thump);
    thump.level = connect(thump,output,0);
    road = connect(roadNoise,output,0);
    tire = connect(tireNoise,output,0);
    skid.level = connect(skid,output,0);
  }
  function aim(param, val, rate=.042) {
    param.setTargetAtTime(val,ctx.currentTime,rate);
  }
  const pause = () => { if (ctx) aim(output.gain,0,.023); };
  return {
    enable(on) {
      enabled = !!on;
      if (!enabled) return pause();
      if (!ctx) setup();
      if (ctx && ctx.state !== 'running') ctx.resume().catch(()=>{});
    },
    pause,
    update(state,model,pedal,slide) {
      if (!ctx || !enabled) return;
      const speed = Math.min(1,Math.abs(state.speed)/60);
      const vibration = Math.sin(ctx.currentTime * 31) * 1.05 + Math.sin(ctx.currentTime*44)*.62;
      const pitch = 13 + state.rpm * [222,187,151,172,208,240,272][model] + vibration;
      aim(output.gain,.49);
      aim(block.frequency,pitch);
      aim(tone.frequency,pitch * [1.504,1.246,1.013,1.334,1.667,1.982,2.507][model]);
      aim(turbo.frequency,pitch * 4.06);
      aim(intake.frequency,210 + 2490*state.rpm + 580*pedal);
      aim(intake.level.gain,model===6 ? 0 : .081 + pedal*.086 + state.rpm*.046);
      aim(electric.frequency,97+state.speed*6.45+pedal*39);
      aim(electric.level.gain,model===6 ? .011+pedal*.063+speed*.035 : 0);
      aim(road.gain,.018 + .23 * speed);
      aim(tire.gain,.009 + .065*speed + slide*.102);
      aim(skid.frequency,840 + Math.abs(state.slip)*410 + vibration*46);
      aim(skid.level.gain,Math.min(.46,2.2*speed*slide));
    },
    hit(intensity) {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime, level = thump.level.gain;
      level.cancelScheduledValues(t);
      level.setValueAtTime(.4 + 1.7 * intensity, t);
      level.exponentialRampToValueAtTime(.0001,t+.39);
    },
    chime(finish,coin=false) {
      if (!ctx || !enabled) return;
      for (const [i,f] of (coin ? [1319,1976] : finish ? [554,659,831,1109] : [740,988]).entries()) {
        const t = ctx.currentTime + (coin ? .032 : .071)*i;
        const note = ctx.createOscillator();
        note.frequency.value = f;
        const v = connect(note,output,0);
        v.gain.setValueAtTime(0,t);
        v.gain.linearRampToValueAtTime(coin ? .074 : .143,t+.009);
        v.gain.exponentialRampToValueAtTime(.0001,t+(coin ? .19 : .39));
        note.start(t); note.stop(t+.41);
      }
    }
  };
}

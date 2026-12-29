/* Studio Go: locally hosted mesh, original geometry, material and studio-lighting reconstruction. */
(() => {
  'use strict';
  const host=document.querySelector('[data-studio-viewer]');
  if(!host)return;
  const canvas=host.querySelector('canvas'), status=host.querySelector('[data-model-status]'), poster=host.querySelector('.studio-model-poster');
  const controls=host.querySelector('.studio-model-controls'), toggle=host.querySelector('[data-model-auto]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false, ready=false, started=false, auto=!reduced.matches, raf=0, dirty=true, last=0, lastInput=0;
  const pointers=new Map();
  let azimuth=-.36,elevation=.20,zoom=1, lastPinch=0;
  const target=[-.044,.105,-.015], clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  let gl, render;
  const initial=()=>{azimuth=-.36;elevation=.20;zoom=1;dirty=true;lastInput=performance.now();wake()};
  function activity(){lastInput=performance.now();dirty=true;wake()}
  function updateAuto(){toggle.setAttribute('aria-pressed',String(auto));toggle.textContent=auto?'Pause rotation':'Resume rotation';wake()}
  function wake(){if(ready&&visible&&!document.hidden&&!raf)raf=requestAnimationFrame(frame)}
  function frame(now){raf=0;if(!ready||!visible||document.hidden){last=0;return}
    const dt=Math.min(.05,(now-(last||now))/1000);last=now;
    if(auto&&!pointers.size&&now-lastInput>3000){azimuth+=dt*.105;dirty=true}
    if(dirty){render();dirty=false}
    if(auto||pointers.size)wake();
  }
  function fail(error){console.warn('Studio Go viewer',error);status.textContent='3D view unavailable on this device. The product rendering is shown instead.';host.classList.remove('model-ready');controls.hidden=true;ready=false}
  function pinch(){const a=[...pointers.values()];return a.length===2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0}
  canvas.addEventListener('pointerdown',e=>{if(!ready)return;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});lastPinch=pinch();activity()});
  canvas.addEventListener('pointermove',e=>{const p=pointers.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const dist=pinch();if(lastPinch>0)zoom=clamp(zoom*lastPinch/dist,.48,2.0);lastPinch=dist}else{azimuth-=dx*.009;elevation=clamp(elevation+dy*.007,-.11,1.18)}activity()});
  function end(e){pointers.delete(e.pointerId);lastPinch=pinch();activity()}
  canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
  canvas.addEventListener('wheel',e=>{if(!ready)return;e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.0015),.48,2);activity()},{passive:false});
  canvas.addEventListener('keydown',e=>{let handled=true;switch(e.key){case 'ArrowLeft':azimuth-=.15;break;case 'ArrowRight':azimuth+=.15;break;case 'ArrowUp':elevation=clamp(elevation+.1,-.11,1.18);break;case 'ArrowDown':elevation=clamp(elevation-.1,-.11,1.18);break;case '+':case '=':zoom=clamp(zoom*.86,.48,2);break;case '-':zoom=clamp(zoom*1.16,.48,2);break;case 'Home':initial();break;default:handled=false}if(handled){e.preventDefault();activity()}});
  host.querySelector('[data-model-in]').addEventListener('click',()=>{zoom=clamp(zoom*.85,.48,2);activity()});
  host.querySelector('[data-model-out]').addEventListener('click',()=>{zoom=clamp(zoom*1.18,.48,2);activity()});
  host.querySelector('[data-model-reset]').addEventListener('click',initial);
  toggle.addEventListener('click',()=>{auto=!auto;activity();updateAuto()});
  reduced.addEventListener('change',()=>{auto=!reduced.matches;updateAuto()});
  document.addEventListener('visibilitychange',()=>{last=0;wake()});
  new ResizeObserver(()=>{dirty=true;wake()}).observe(canvas);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible&&!started){started=true;init().catch(fail)}if(visible){last=0;dirty=true;wake()}},{rootMargin:'100px'}).observe(host);
  const sub=(a,b)=>a.map((x,i)=>x-b[i]), norm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)}, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  function look(eye,at){const z=norm(sub(eye,at)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
  function mul(a,b){const r=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)r[j*4+i]=a[i]*b[j*4]+a[i+4]*b[j*4+1]+a[i+8]*b[j*4+2]+a[i+12]*b[j*4+3];return r}
  function perspective(f,aspect,n,f2){const a=1/Math.tan(f/2);return new Float32Array([a/aspect,0,0,0,0,a,0,0,0,0,(f2+n)/(n-f2),-1,0,0,2*f2*n/(n-f2),0])}
  function ortho(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1])}
  const vertex=`#version 300 es
    precision highp float;
    precision highp int;
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec2 aNorm;
    uniform vec3 uMin,uExtent;
    uniform mat4 uVP,uLight;
    uniform int uFloor;
    out vec3 vWorld,vN;
    out vec4 vShadow;
    void main(){
      vWorld=uFloor==1?aPos:uMin+aPos*uExtent;
      vec3 n=vec3(aNorm,1.0-abs(aNorm.x)-abs(aNorm.y));
      if(n.z<0.) n.xy=(1.-abs(n.yx))*sign(n.xy+vec2(.0000001));
      vN=uFloor==1?vec3(0.,1.,0.):normalize(n);
      vShadow=uLight*vec4(vWorld,1.);gl_Position=uVP*vec4(vWorld,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    precision highp int;
    in vec3 vWorld,vN; in vec4 vShadow;
    out vec4 frag;
    uniform vec3 uColor,uEye,uLightDir;
    uniform sampler2D uShadow;
    uniform float uRough,uMetal;
    uniform int uMat,uFloor;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
    float shadows(vec3 n){
      vec3 p=vShadow.xyz/vShadow.w*.5+.5;
      if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;
      float bias=max(.00065,.002*(1.-dot(n,uLightDir)));float s=0.;
      vec2 px=1./vec2(textureSize(uShadow,0));
      for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
        float dep=texture(uShadow,p.xy+vec2(float(i),float(j))*px*1.6).r;
        s+=step(p.z-bias,dep);
      }return s/25.;
    }
    void main(){
      vec3 n=normalize(vN);if(!gl_FrontFacing&&uFloor==0)n=-n;
      float vis=shadows(n);
      if(uFloor==1){
        // A soft contact layer plus directional cast shadow, fading to the page background.
        float contact=exp(-pow(abs((vWorld.x+.045)/.39),4.)-pow(abs((vWorld.z+.139)/.09),2.))*.15;
        float fall=1.-smoothstep(.48,.98,length(vec2(vWorld.x+.04,vWorld.z+.04)));
        float alpha=clamp(((1.-vis)*.34+contact)*fall,0.,.54);
        frag=vec4(vec3(.17,.18,.19)*alpha,alpha);return;
      }
      vec3 base=uColor;
      if(uMat==13){float stripe=smoothstep(.007,.0075,vWorld.x)*(1.-smoothstep(.016,.0165,vWorld.x));base=mix(base,vec3(.51,.177,.025),stripe);}
      if(uMat==4){float f=hash(floor(vWorld.xy*3200.));base*=.82+.33*f;}
      if(uMat==5){vec2 p=vWorld.xy*350.;float pattern=smoothstep(.12,.33,abs(fract(p.x+p.y)-.5))*smoothstep(.12,.33,abs(fract(p.x-p.y)-.5));base*=.55+pattern*.70;}
      vec3 view=normalize(uEye-vWorld);
      if(uMat==9){float r=pow(1.-abs(dot(n,view)),3.);float spec=pow(max(dot(n,normalize(uLightDir+view)),0.),100.);float a=.13+.34*r+.35*spec;frag=vec4(vec3(.78,.86,.88)*a,a);return;}
      vec3 fill=normalize(vec3(.8,.45,1.)),rim=normalize(vec3(.5,.9,-1.));
      float key=max(dot(n,uLightDir),0.),f=max(dot(n,fill),0.),back=max(dot(n,rim),0.);
      float hemi=.39+.12*n.y;vec3 light=vec3(hemi)+vec3(1.,.96,.90)*key*.87*(.30+.70*vis)+vec3(.91,.95,1.)*f*.34+vec3(1.)*back*.21;
      float gloss=mix(8.,110.,pow(1.-uRough,2.));
      float sp=pow(max(dot(n,normalize(uLightDir+view)),0.),gloss);
      float sp2=pow(max(dot(n,normalize(fill+view)),0.),gloss*.55);
      vec3 spec=mix(vec3(.045),base,uMetal)*(sp*.85*vis+sp2*.32);
      vec3 col=base*light*(1.-uMetal*.38)+spec+base*uMetal*.15;
      if(uMat==8)col=mix(col,vec3(1.,.96,.87),.68);
      col=pow(clamp(col,0.,1.),vec3(1./2.2));
      frag=vec4(col,1.);
    }`;
  const depthVertex=`#version 300 es
    layout(location=0) in vec3 aPos;uniform vec3 uMin,uExtent;uniform mat4 uLight;
    void main(){gl_Position=uLight*vec4(uMin+aPos*uExtent,1.);}`;
  const depthFrag=`#version 300 es
    precision mediump float;void main(){}`;
  function program(v,f){function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
    const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
  function uniforms(p,names){return Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(p,n)]))}
  function buf(target,arr){const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,arr,gl.STATIC_DRAW);return b}
  const linear=h=>[1,3,5].map(i=>{const x=parseInt(h.slice(i,i+2),16)/255;return x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4)});
  async function init(){
    gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});
    if(!gl)throw Error('WebGL 2 is unavailable');
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('Graphics context lost')});
    const response=await fetch(canvas.dataset.src);
    if(!response.ok)throw Error('Model could not be downloaded');
    if(typeof DecompressionStream!=='function')throw Error('Browser does not support model decompression');
    let payload=await response.arrayBuffer();
    const signature=new Uint8Array(payload,0,2);
    if(signature[0]===31&&signature[1]===139)payload=await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const view=new DataView(payload),len=view.getUint32(0,true);let off=4+len;
    const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(payload,4,len)));
    function take(T,count){const bytes=count*T.BYTES_PER_ELEMENT;const a=new T(payload.slice(off,off+bytes));off+=bytes;return a}
    const positions=take(Uint16Array,meta.vertices*3),normals=take(Int16Array,meta.vertices*2);
    off+=meta.vertices;const indices=take(Uint32Array,meta.indices);
    if(off!==payload.byteLength) throw Error('Invalid geometry data');
    const extent=meta.max.map((x,i)=>x-meta.min[i]);const mats=meta.materials.map(m=>({rgb:linear(m[1]),rough:m[2],metal:m[3]}));
    const main=program(vertex,fragment),depth=program(depthVertex,depthFrag);
    const u=uniforms(main,['uMin','uExtent','uVP','uLight','uFloor','uColor','uEye','uLightDir','uShadow','uRough','uMetal','uMat']);
    const du=uniforms(depth,['uMin','uExtent','uLight']);
    const mesh=gl.createVertexArray();gl.bindVertexArray(mesh);
    buf(gl.ARRAY_BUFFER,positions);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.UNSIGNED_SHORT,true,0,0);
    buf(gl.ARRAY_BUFFER,normals);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.SHORT,true,0,0);buf(gl.ELEMENT_ARRAY_BUFFER,indices);
    const floor=gl.createVertexArray();gl.bindVertexArray(floor);
    const fy=meta.min[1]-.0004;
    buf(gl.ARRAY_BUFFER,new Float32Array([-2,fy,-2,2,fy,-2,2,fy,2,-2,fy,2]));
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
    buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,2,1,0,3,2]));
    // One fixed softbox-style key shadow map. It is reused throughout camera orbit.
    const shadowSize=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,shadowSize,shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow framebuffer unavailable');
    const lightDir=norm([-.65,1.25,.8]), lightPos=target.map((v,i)=>v+lightDir[i]*2);
    const light=mul(ortho(-.8,.8,-.8,.8,.1,4),look(lightPos,target));
    gl.viewport(0,0,shadowSize,shadowSize);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(depth);gl.bindVertexArray(mesh);
    gl.uniform3fv(du.uMin,meta.min);gl.uniform3fv(du.uExtent,extent);gl.uniformMatrix4fv(du.uLight,false,light);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,2);
    for(const group of meta.groups)if(group.material!==9)gl.drawElements(gl.TRIANGLES,group.count,gl.UNSIGNED_INT,group.offset*4);
    gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.useProgram(main);gl.uniform3fv(u.uMin,meta.min);gl.uniform3fv(u.uExtent,extent);gl.uniform3fv(u.uLightDir,lightDir);gl.uniformMatrix4fv(u.uLight,false,light);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(u.uShadow,0);
    gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    render=()=>{
      const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      const aspect=w/h;const radius=1.22*zoom*Math.max(1,1.22/aspect);
      const eye=[target[0]+Math.sin(azimuth)*Math.cos(elevation)*radius,target[1]+Math.sin(elevation)*radius,target[2]+Math.cos(azimuth)*Math.cos(elevation)*radius];
      const vp=mul(perspective(.66,aspect,.025,12),look(eye,target));
      gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(main);gl.uniformMatrix4fv(u.uVP,false,vp);gl.uniform3fv(u.uEye,eye);
      gl.enable(gl.BLEND);gl.depthMask(false);gl.uniform1i(u.uFloor,1);gl.bindVertexArray(floor);gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0);gl.depthMask(true);gl.disable(gl.BLEND);
      gl.uniform1i(u.uFloor,0);gl.bindVertexArray(mesh);
      function draw(g){const m=mats[g.material];gl.uniform1i(u.uMat,g.material);gl.uniform3fv(u.uColor,m.rgb);gl.uniform1f(u.uRough,m.rough);gl.uniform1f(u.uMetal,m.metal);gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_INT,g.offset*4)}
      for(const g of meta.groups)if(g.material!==9)draw(g);
      gl.enable(gl.BLEND);gl.depthMask(false);for(const g of meta.groups)if(g.material===9)draw(g);gl.depthMask(true);gl.disable(gl.BLEND);
    };
    render();ready=true;host.classList.add('model-ready');poster.setAttribute('aria-hidden','true');controls.hidden=false;status.textContent='';status.hidden=true;canvas.removeAttribute('aria-hidden');canvas.tabIndex=0;updateAuto();lastInput=performance.now()-3000;wake();
  }
})();

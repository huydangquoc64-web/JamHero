(function(J,T){
'use strict';
const pi=Math.PI, sin=Math.sin, cos=Math.cos;
const groups=['Dáng','Da','Mắt','Tóc','Áo','Quần váy','Giày','Phụ kiện'];
const options=[
 ['Nữ','Nam'],['Đào','Mật ong','Ca cao'],['Biển','Hổ phách','Thạch anh'],
 ['Đêm tím','Hồng đào','Bạc hà','Bạch kim'],['Sóng điện','Cherry','Ánh sao','Cực quang'],
 ['Cargo','Chân váy','Jogger'],['Cloud','Kẹo dâu','Laser'],['Tai nghe','Không','Kính râm','Tai mèo']
];
const colors=[
 ['#f078a6','#618bec'],['#ffc7a8','#d48c64','#995d48'],['#2a9fd2','#ae6128','#9358dd'],
 ['#38305d','#ff688e','#36c6bf','#dedaff'],['#16d6eb','#ff3868','#ffc442','#9363ff'],
 ['#252842','#49476e','#ededff'],['#e5efff','#fe749c','#88ff8e'],['#44faff','#31374e','#171933','#ee65da']
];
const clean=v=>groups.map((_,k)=>Number.isInteger(v?.[k])&&options[k][v[k]]?v[k]:0);
let key=null,bag;
function init(id){
 const k='jamhero_dance_v1_'+id;
 if(key===k)return;
 key=k;let a;
 try{a=JSON.parse(localStorage.getItem(key))}catch{}
 bag={look:clean(a?.look),coins:a?.coins??400,owned:a?.owned||[],sets:a?.sets||[],off:!!a?.off};
}
function save(){try{localStorage.setItem(key,JSON.stringify(bag));return true}catch{return false}}
function reward(stats){
 const cash=Math.min(150,Math.floor(stats.counts.slice(0,4).reduce((a,b)=>a+b,0)/3)*5);
 bag.coins+=cash;save();return cash;
}
let renderer;
const geometries={},materials=new Map();
function group(p,x=0,y=0,z=0){
 const a=new T.Group();p.add(a);a.position.set(x,y,z);return a;
}
function mesh(p,g,c,x,y,z,w,h,d,lit=true){
 const key=c+':'+lit;
 if(!materials.has(key))materials.set(key,lit?new T.MeshLambertMaterial({color:c}):new T.MeshBasicMaterial({color:c}));
 const a=new T.Mesh(g,materials.get(key));a.position.set(x,y,z);a.scale.set(w,h,d);p.add(a);return a;
}
function oval(p,c,...v){return mesh(p,geometries.ball??=new T.SphereGeometry(1,16,12),c,...v)}
function box(p,c,...v){return mesh(p,geometries.box??=new T.BoxGeometry(),c,...v)}
function tube(p,c,x,y,z,r,h,d=r,ratio=1){
 return mesh(p,geometries['tube'+ratio]??=new T.CylinderGeometry(ratio,1,1,16),c,x,y,z,r,h,d)
}
function ring(p,c,r,y,width=.013){
 const a=mesh(p,geometries['ring'+width]??=new T.TorusGeometry(1,width,6,64),c,0,y,0,r,r,r,false);
 a.rotation.x=pi/2;return a;
}
// Elliptical cross sections run from bottom to top. The face UVs are centered on +Z.
function shape(parent,col,rows,segments=18,pleats=0){
 const key=JSON.stringify([rows,segments,pleats]);
 if(!geometries[key]){
  const g=new T.BufferGeometry(),pos=[],uv=[],indices=[];
  rows.forEach(([y,w,d,x=0,z=0],i)=>{
   for(let j=0;j<=segments;j++){
    const u=j/segments,t=(u-.5)*2*pi,k=1+pleats*Math.cos(16*t);
    pos.push(x+sin(t)*w*k,y,z+cos(t)*d*k);
    uv.push(u,(y-rows[0][0])/(rows.at(-1)[0]-rows[0][0]));
    if(i&&j){
     const b=i*(segments+1)+j,a=b-segments-1;
     indices.push(a-1,a,b,b,b-1,a-1)
    }
   }
  });
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();geometries[key]=g;
 }
 return mesh(parent,geometries[key],col,0,0,0,1,1,1)
}
function piping(p,c,points,r=.006){
 const key='trim'+r+JSON.stringify(points);
 const line=geometries[key]??=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),16,r,6);
 return mesh(p,line,c,0,0,0,1,1,1)
}
function makeup(skin,iris,male){
 const key='face'+skin+iris+male;
 if(materials.has(key))return materials.get(key);
 const cv=document.createElement('canvas');cv.width=1024;cv.height=512;
 const c=cv.getContext('2d');c.fillStyle=skin;c.fillRect(0,0,1024,512);
 c.translate(512,0);
 function path(d,col){c.fillStyle=col;c.fill(new Path2D(d))}
 function ellipse(x,y,w,h,fill){
  c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,0,0,pi*2);c.fill()
 }
 function haze(x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');ellipse(x,y,r,r,g)
 }
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  haze(105,339,62,male?'#da66542e':'#ff526468');
  haze(82,254,64,'#a542474a');
  path('M28 238 Q76 199 129 222 Q88 213 33 248Z','#493148');
  if(male){path('M28 234 Q74 206 129 222 Q88 215 32 244Z','#382941');c.translate(0,52);c.scale(1,.815)}
  path('M26 303 Q56 248 117 273 Q101 339 26 303','#fffafb');
  c.save();c.clip(new Path2D('M26 303 Q56 248 117 273 Q101 339 26 303'));
  const gradient=c.createLinearGradient(0,256,0,322);
  gradient.addColorStop(0,'#0e1231');gradient.addColorStop(.48,iris);gradient.addColorStop(1,'#acf4ff');
  ellipse(69,289,29,34,'#221732');ellipse(69,290,25,30,gradient);
  ellipse(69,281,14,22,'#18152d');ellipse(59,277,8,10,'white');ellipse(79,304,4,4,'white');
  c.restore();
  path('M23 303 Q51 252 109 262 L133 249 L119 270 L134 265 L110 282 Q66 257 23 303','#271528');
  path('M61 317 Q98 319 112 292 Q103 321 61 317','#60344a');
  if(!male)path('M103 265 L119 243 L112 273 M92 261 L101 246 L100 267','#32182a');
  c.restore()
 }
 haze(0,359,20,'#ca574363');ellipse(0,353,4,5,'#fff5dee0');
 path('M-12 364 Q-3 372 10 364 Q0 367 -12 364','#b55c52');
 if(!male){haze(0,408,28,'#f4406a55');path('M-33 399 Q-7 395 0 400 Q12 396 32 396 Q0 428 -33 399','#d96070')}
 path('M-34 398 Q0 407 35 394 Q0 413 -34 398','#732d41');
 ellipse(-3,410,9,1.7,'#ffdbcb');
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshLambertMaterial({map});materials.set(key,mat);return mat
}
// Bake only rigid parts of one joint together, leaving animated pivots independent.
function batchJoints(root){
 const groups=[];
 root.traverse(node=>{if(node.isGroup)groups.push(node)});
 if(!materials.has('cloth'))materials.set('cloth',new T.MeshLambertMaterial({vertexColors:true}));
 for(const joint of groups){
  const parts=joint.children.filter(o=>o.isMesh&&o.material.isMeshLambertMaterial&&!o.material.map);
  if(parts.length<2)continue;
  const count=parts.reduce((n,o)=>n+o.geometry.attributes.position.count,0);
  const xyz=new Float32Array(count*3),normal=new Float32Array(count*3),rgb=new Float32Array(count*3),indices=[];
  const v=new T.Vector3(),mat=new T.Matrix3();
  let offset=0;
  for(const part of parts){
   part.updateMatrix();mat.getNormalMatrix(part.matrix);
   const {attributes,index}=part.geometry;
   for(let i=0;i<attributes.position.count;i++){
    const k=(i+offset)*3;
    v.fromBufferAttribute(attributes.position,i).applyMatrix4(part.matrix).toArray(xyz,k);
    v.fromBufferAttribute(attributes.normal,i).applyNormalMatrix(mat).toArray(normal,k);
    part.material.color.toArray(rgb,k)
   }
   for(let i=0;i<index.count;i++)indices.push(index.getX(i)+offset);
   offset+=attributes.position.count;
   joint.remove(part)
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('normal',new T.BufferAttribute(normal,3));
  g.setAttribute('color',new T.BufferAttribute(rgb,3));
  g.setIndex(indices);g.userData.batch=true;joint.add(new T.Mesh(g,materials.get('cloth')))
 }
}
function release(root){root.traverse(n=>{if(n.geometry?.userData.batch)n.geometry.dispose()})}


function model(scene,input){
 const v=clean(input),[male,,,style,,pants,,extra]=v;
 const [,skin,iris,hair,top,bottom,shoe,access]=v.map((n,k)=>colors[k][n]);
 const ink='#18192c',white='#fffaff',silver='#c6d1eb',dark='#302943';
 const root=group(scene),hip=group(root,0,1.34),chest=group(hip),head=group(chest,0,.96,.008);
 const limbs=[],tails=[],skirt=group(hip);
 const worn=group(chest);worn.scale.x=male?1.16:1;
 oval(root,'#100d27',0,.006,0,.46,.009,.21,false);
 // Tailored base, open racing jacket, ribbed collar and zip pulls.
 shape(hip,ink,[[-.132,.13,.084],[-.07,.205,.135],[.05,.193,.127],[.146,.154,.102]]);
 shape(worn,ink,[[.014,.198,.133],[.178,.149,.107],[.299,.142,.103],[.426,.177,.119],[.488,.202,.143,0,.011],[.552,.221,.128],[.62,.186,.084],[.682,.065,.06]]);
 shape(worn,skin,[[.616,.086,.078],[.726,.056,.059],[.851,.077,.073]]);
 tube(worn,ink,0,.714,0,.064,.03);
 const hem=male?.12:.304;
 shape(worn,top,[[hem,.186,.14],[hem+.042,.202,.147],[.464,.224,.166,0,.007],[.557,.24,.151],[.619,.25,.132],[.652,.147,.106],[.664,.082,.073]]);
 shape(worn,ink,[[hem-.015,.18,.138],[hem+.017,.2,.15],[hem+.029,.2,.15]]);
 shape(worn,white,[[hem+.044,.201,.151],[hem+.06,.208,.154]]);
 shape(worn,ink,[[.34,.05,.012,0,.159],[.48,.076,.021,0,.164],[.566,.085,.022,0,.135],[.661,.073,.018,0,.075]]);
 tube(worn,ink,0,.65,0,.126,.076,.12,1.05);
 ring(worn,silver,.127,.688,.036);
 box(worn,silver,0,.448,.188,.034,.034,.01).rotation.z=.785;
 for(let i=0;i<3;i++)box(worn,white,.119+.022*i,.527,.146-.019*i,.012,.052,.01,false).rotation.z=-.4;
 // The equalizer crest follows the jacket on turns.
 for(let j=-2;j<=2;j++){
  const x=j*.039;
  box(worn,j%2?white:ink,x,.495,-.163+x*x*1.55,.024,.158-.045*Math.abs(j),.011).rotation.z=-.16
 }
 // Curved waist belt with buckle and a hip chain.
 shape(hip,bottom,[[-.09,.225,.15],[.016,.22,.151],[.107,.199,.137],[.14,.182,.13]]);
 tube(hip,ink,0,.112,0,.22,.064,.166,.93);
 box(hip,silver,0,.112,.17,.085,.055,.012);box(hip,ink,0,.112,.179,.049,.031,.009);
 if(pants===1){
  shape(skirt,bottom,[[-.304,.356,.30],[-.152,.309,.248],[.031,.243,.182],[.085,.217,.153]],64,.046);
  shape(skirt,top,[[-.299,.361,.306],[-.29,.358,.304]],64,.046);
  shape(skirt,white,[[-.28,.358,.299],[-.267,.353,.295]],64,.046)
 }
 piping(hip,silver,[[.034,.112,.18],[.13,-.018,.205],[.199,-.034,.169],[.235,.075,.02]],.005);
 // Head and painted face.
 const face=shape(head,skin,[[-.201,.008,.015,0,.093],[-.185,.056,.073,0,.074],[-.14,.112,.118,0,.042],[-.087,.154,.154,0,.013],[-.025,.17,.168],[.054,.177,.174],[.116,.165,.165],[.17,.111,.115],[.199,.01,.011]],48);
 face.material=makeup(skin,iris,male);
 const streak=['#67619e','#ffc0d3','#85f7ea','#fff9fd'][style];
 const shade=['#272043','#952e60','#167075','#9994b6'][style];
 oval(head,shade,0,.04,-.061,.207,.222,.181);
 oval(head,hair,0,.145,-.022,.207,.147,.209);
 const long=!male&&style!==2;
 for(const s of [-1,1]){
  if(long){
   const tail=group(head,s*(style===1?.147:.091),.17,-.13);tails.push(tail);
   const len=style===1?.65:.89;
   shape(tail,hair,[[-len,.002,.002,.09*s,-.13],[-len*.84,.072,.05,.15*s,-.146],[-len*.56,.111,.082,.112*s,-.152],[-len*.27,.105,.08,.072*s,-.1],[0,.084,.089],[.06,.05,.033],[.09,.001,.001]]);
   piping(tail,streak,[[.06*s,.03,-.012],[.147*s,-.24,-.074],[.18*s,-.47,-.077],[.149*s,-len*.86,-.101]],.005);
   if(style===1)oval(tail,top,0,.026,0,.1,.044,.091)
  }
  const end=male?-.074:style===2?-.198:-.30;
  shape(head,hair,[[end,.003,.003,.173*s,.113],[end*.65,.021,.024,.158*s,.092],[-.01,.035,.05,.157*s,.089],[.12,.048,.078,.15*s,.075],[.212,.065,.066,.101*s,.07],[.258,.04,.04,.042*s,.029]]);
  if(style===2&&!male)oval(head,hair,s*.145,-.013,-.083,.079,.212,.132);
  if(!male&&s===1){
   for(let i=0;i<2;i++)box(head,i?top:white,.155,.079+i*.031,.168,.069,.011,.008,false).rotation.set(0,.58,-.32)
  }
  oval(head,skin,s*.174,-.063,0,.029,.049,.034);
  const l=male?.02:.061;
  piping(head,silver,[[s*.179,-.091,.03],[s*.184,-.106-l,.034]],.005);
  box(head,white,s*.184,-.11-l,.034,.024,.024,.009,false).rotation.z=.785;
  if(extra===0){
   oval(head,ink,s*.202,-.012,-.003,.049,.078,.077);
   oval(head,silver,s*.234,-.012,-.003,.028,.062,.062);
   oval(head,top,s*.249,-.012,-.003,.023,.048,.049,false);
   oval(head,ink,s*.263,-.012,-.003,.013,.035,.036)
  }
  if(extra===2){oval(head,ink,s*.076,-.025,.158,.083,.059,.032);box(head,ink,0,-.014,.188,.05,.014,.013)}
  if(extra===3){const ear=tube(head,access,s*.137,.236,0,.088,.168,.063,.035);ear.rotation.z=-s*.4}
  for(let j=0;j<3;j++){
   const u=j/3,dx=s*(.019+.054*j)+(s===1?.009:-.013),y=(male?.017:.03)+.022*sin(j*2+s*1.5);
   const sweep=male?.05:-.024;
   shape(head,hair,[[y,.001,.001,dx,.18-u*.048],[y+.048,.034,.017,dx-.022*s+sweep*.44,.187-u*.043],[.153,.058,.034,dx-.035*s+sweep,.163-u*.027],[.22,.067,.052,dx-.047*s+sweep,.119-u*.024],[.27,.047,.037,dx*.42+sweep*.68,.048],[.283,.012,.01,0,.012]]);
  }
  piping(head,streak,[[s*.029,.27,.068],[s*.092,.214,.153],[s*.146,.147,.174],[s*.164,.055,.135]],.004);
  // Sleeve and articulated hand.
  piping(worn,white,[[s*.069,.663,.104],[s*.103,.563,.143],[s*.082,.48,.173],[s*.05,hem+.04,.147]]);
  const arm=group(chest,s*(male?.266:.222),.581),elbow=group(arm,0,-.353),leg=group(hip,s*.103),knee=group(leg,0,-.634),foot=group(knee,0,-.634);
  shape(arm,top,[[-.38,.079,.08],[-.318,.094,.1],[-.131,.091,.094],[-.033,.104,.097],[.04,.081,.078],[.065,.032,.03],[.069,0,0]]);
  tube(arm,white,0,-.141,0,.098,.04);tube(arm,ink,0,-.183,0,.096,.023);
  piping(arm,white,[[s*.025,.064,0],[s*.108,0,0],[s*.096,-.19,0],[s*.096,-.31,0]]);
  oval(elbow,top,0,0,0,.095,.099,.096);
  shape(elbow,top,[[-.296,.056,.064],[-.241,.082,.084],[-.143,.097,.101],[-.081,.091,.094],[.012,.094,.09],[.057,.04,.047]]);
  tube(elbow,ink,0,-.287,0,.064,.074,.069);
  tube(elbow,silver,0,-.321,0,.059,.018,.064);
  oval(elbow,skin,0,-.37,0,.036,.075,.052);
  oval(elbow,skin,-s*.028,-.381,.041,.019,.048,.018).rotation.x=-.32;
  for(let j=0;j<4;j++)oval(elbow,skin,-s*.008,-.432+.005*Math.abs(j-1),.03-j*.021,.014,.041,.012).rotation.z=-s*.16;
  // Cargo pants, tapered joggers or over-knee socks.
  const fabric=pants===1?skin:bottom;
  shape(leg,fabric,pants===1?[[-.694,.058,.069],[-.607,.078,.082],[-.39,.091,.096],[-.21,.095,.105]]:[[-.694,.058,.069],[-.607,.084,.092],[-.464,pants===1?.087:.109,.099],[-.252,.111,.128],[-.129,.119,.134],[-.033,.112,.129],[.047,.089,.095]]);
  if(pants===1){
   shape(leg,ink,[[-.688,.081,.084],[-.575,.088,.096],[-.396,.103,.11]]);
   tube(leg,top,0,-.425,0,.105,.019,.116);
  }else{
   const pocket=box(leg,bottom,s*.093,-.286,.047,.073,.211,.144);
   pocket.rotation.z=-s*.073;
   box(leg,ink,s*.103,-.206,.051,.069,.041,.152);
   box(leg,top,s*.111,-.233,.134,.044,.014,.01);
   tube(leg,ink,0,-.45,0,.116,.039,.11)
  }
  shape(knee,pants===1?ink:bottom,[[-.616,.065,.072],[-.54,.075,.08],[-.446,pants===0?.134:.073,.092],[-.304,pants===0?.121:.085,.103,0,-.016],[-.157,.097,.105,0,-.016],[.018,.084,.095],[.064,.068,.077],[.086,.001,.001]]);
  if(pants!==1)piping(knee,top,[[s*.087,.009,0],[s*.101,-.168,-.013],[s*(pants===0?.136:.079),-.442,0],[s*.072,-.531,0]],.007);
  shape(foot,shoe,[[-.073,.092,.162,0,.045],[-.043,.096,.17,0,.04],[.008,.088,.147,0,.023],[.061,.087,.098,0,-.005],[.126,.086,.097,0,-.005]]);
  tube(foot,ink,0,.112,-.005,.091,.033,.106);
  tube(foot,top,0,.083,-.005,.09,.022,.103);
  shape(foot,white,[[-.113,.093,.167,0,.048],[-.071,.101,.174,0,.048],[-.051,.096,.172,0,.046]]);
  tube(foot,ink,0,-.115,.048,.094,.023,.168);
  for(let i=0;i<3;i++)box(foot,ink,0,.044-i*.022,.104+.023*i,.102,.009,.015);
  limbs.push({s,arm,elbow,leg,knee,foot})
 }
 if(extra===0)piping(head,ink,[[-.216,.012,-.036],[-.193,.17,-.017],[0,.287,-.018],[.193,.17,-.017],[.216,.012,-.036]],.014);

 function move(b,level,fx,pose){
  const phase=b*pi,beat=sin(phase),advanced=level>=6;
  const hit=fx?.kind,miss=hit==='M',power=hit==='P',spin=hit==='F';
  const step=pose?0:miss?.17:hit?1:.26;
  // Switch between side steps, a forward kick and a cross-body groove.
  const phrase=Math.floor(b/4)%3;
  const kick=advanced&&phrase===1&&step===1&&!spin;
  const cross=phrase===2&&step===1&&!spin;
  const lift=hit?step*(pants===1?(kick?.18:.125):kick?.30:advanced?.21:.125):0;
  const wave=sin(phase*.5),pop=(1-cos(phase*2))*.5;
  tails.forEach((tail,i)=>tail.rotation.set(.055+.052*wave,0,(i?1:-1)*.07+.08*beat));
  hip.position.set((hit?0:.038)+.085*beat*step,pose?1.383:1.383-(hit?.069:.012)*pop-(miss?.1:0),0);
  hip.rotation.y=spin?2*pi*fx.t:step*(cross?.58:.29)*wave;
  chest.rotation.set(miss?.55:.07+.045*pop,step*.23*beat,pose?.1:-.15*beat*step);
  head.rotation.set(-.05,(hit?.20:.085)*wave,-chest.rotation.z*.58);
  skirt.rotation.x=-.113-.20*Math.abs(beat)*step-.10*pop-(miss?.09:0);
  skirt.rotation.z=.048*beat*step;
  for(const {s,arm,elbow,leg,knee,foot} of limbs){
   const swing=s*beat,up=Math.max(0,swing)*lift;
   const dx=s*(.092+up*.43)-hip.position.x,dz=.05+up*(pants===1?.67:kick?1.92:.84),dy=hip.position.y-.127-up;
   const bend=2*Math.acos(Math.min(1,Math.hypot(dx,dy,dz)/1.268));
   leg.rotation.order='ZXY';leg.rotation.z=Math.atan2(dx,dy);
   leg.rotation.x=-Math.atan2(dz,Math.hypot(dy,dx))-bend/2;
   knee.rotation.x=bend;foot.rotation.order='XZY';foot.rotation.x=-leg.rotation.x-bend;
   foot.rotation.z=-leg.rotation.z;foot.rotation.y=s*.15;
   const high=spin||pose===1||power&&(s===1||fx.chain>=3&&wave>0);
   arm.rotation.z=s*(high?2.35+.27*beat:pose?.45:miss?.22:.29+step*(.55+.48*swing+(advanced?.56:0)));
   arm.rotation.x=pose?0:step*(s*wave*.73-.32);
   if(cross&&!high){arm.rotation.x=-1.28;arm.rotation.z=-s*.52+.29*beat}
   if(kick&&!high)arm.rotation.z=s*1.48;
   elbow.rotation.x=miss?-.12:pose?-.64:-.5-step*(.81+.55*cos(phase*s+.8));
   elbow.rotation.z=-s*(pose?.97:.28+.4*step*wave);
   if(!hit&&!pose){
    arm.rotation.z=s*(s===1?.78:.206+.044*wave);
    arm.rotation.x=s===1?.22:.16;
    elbow.rotation.x=s===1?-.71:-.25;
    elbow.rotation.z=s===1?-1.53:.09;
   }
  }
 }
 batchJoints(root);
 return {root,move};
}

let active=null;
function stop(){active?.();active=null}
function show(host,{players,session,name,shop=false,result=false}){
 stop();
 if(!host||(!shop&&bag.off))return;
 try{
  if(!renderer)renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 }catch{if(shop)host.textContent='Cần bật WebGL để xem nhân vật';return}
 const canvas=renderer.domElement;
 host.append(canvas);host.classList.add('show3d');
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,40);
 scene.add(new T.HemisphereLight(0xfff7fc,0xc0adf9,1.87));
 const keyLight=new T.DirectionalLight(0xfff4ed,2.04);keyLight.position.set(3,5,5);scene.add(keyLight);
 const rim=new T.DirectionalLight(0x49eaff,2.7);rim.position.set(-2,3,-4);scene.add(rim);
 const lights=[];
 // A textured back wall sits behind the performers and the moving beams.
 if(!materials.has('wall')){
  const panel=document.createElement('canvas');panel.width=1536;panel.height=512;
  const c=panel.getContext('2d'),g=c.createLinearGradient(0,0,1536,0);
  g.addColorStop(0,'#071834');g.addColorStop(.34,'#123869');g.addColorStop(.52,'#332460');g.addColorStop(.7,'#491749');g.addColorStop(1,'#120f2b');
  c.fillStyle=g;c.fillRect(0,0,1536,512);
  for(let i=0;i<440;i++){
   c.fillStyle='rgba(255,255,255,'+(.1+.42*(i%4)/4)+')';
   c.fillRect((i*41.72)%1536,(i*i*3.65)%512,1+i%3,1+i%3)
  }
  for(let i=0;i<5;i++){
   c.lineWidth=i===0?4:1;c.strokeStyle=i===0?'#d2ddff99':'#b799ff44';
   c.shadowBlur=16;c.shadowColor='#ae72ff';c.beginPath();c.arc(768,254,151+i*9,0,pi*2);c.stroke()
  }
  const map=new T.CanvasTexture(panel);map.colorSpace=T.SRGBColorSpace;
  materials.set('wall',new T.MeshBasicMaterial({map}));
 }
 const wall=new T.Mesh(geometries.wall??=new T.PlaneGeometry(11.4,3.8),materials.get('wall'));
 wall.position.set(0,1.17,-3.3);scene.add(wall);
 for(const s of [-1,1]){
  const c=s===1?'#ec62ce':'#46f7ff';
  for(let i=0;i<5;i++){
   const x=s*(1.8+i*1.07);
   const a=box(scene,c,x,.8,-3,.025,6,.015,false);lights.push({a,s,i});
   for(let j=0;j<4;j++)box(scene,c,x,.25+j*.19,-2,.62,.039,.08,false)
  }
 }
 for(let i=-14;i<=14;i++)box(scene,'#46438b',i*.62,-.044,0,.014,.015,10,false);
 for(let i=-5;i<=5;i++)box(scene,'#47498c',0,-.044,i*.55,18,.015,.014,false);
 const cast=[],effects=new Map();
 let angle=-.15,drag=false,startX=0,prev=0,raf,last='',layout='';
 canvas.onpointerdown=shop?e=>{canvas.setPointerCapture(e.pointerId);drag=true;startX=e.clientX}:null;
 canvas.onpointermove=shop?e=>{if(drag){angle+=(e.clientX-startX)*.019;startX=e.clientX}}:null;
 canvas.onlostpointercapture=()=>drag=false;
 function rebuild(list,w,h){
  for(const d of cast){scene.remove(d.root);release(d.root);d.tag?.remove()}
  cast.length=0;
  const height=Math.max(shop?2.99:3.55,(list.length*1.56+.14)*h/w);
  camera.top=height/2;camera.bottom=-height/2;camera.right=height*w/h/2;camera.left=-camera.right;camera.updateProjectionMatrix();
  list.forEach(({id,look},i)=>{
   const d=model(scene,look);d.id=id;
   const n=list.length;
   d.root.position.x=(i-(n-1)/2)*Math.min(2.04,(camera.right*2-.2)/n);
   ring(d.root,i===Math.floor(n/2)?'#49faff':'#ff70e2',.72,.017,.025);
   ring(d.root,'#7672ed',.81,.016);
   if(name){
    d.tag=document.createElement('span');d.tag.className='dancerTag';d.tag.dataset.id=id;d.tag.dataset.look=clean(look).join('');
    d.tag.append(name(id));host.append(d.tag);
    d.tag.style.left=(50+50*d.root.position.x/camera.right)+'%';
   }
   cast.push(d);
  })
 }
 function frame(now){
  if(!host.isConnected){stop();return}
  raf=requestAnimationFrame(frame);
  if(now-prev<32||document.hidden)return;
  prev=now;
  const w=host.clientWidth,h=host.clientHeight;
  if(!w||!h)return;
  const state=session?.(),b=state?.beat??now/550;
  const all=players(),cap=Math.max(1,Math.min(5,Math.floor(w/101))),n=Math.min(cap,all.length);
  const list=all.slice(1,n);
  if(n>1&&all.length>n){
   const p=Math.floor(Math.max(0,b)/16)*(n-1);
   for(let i=0;i<n-1;i++)list[i]=all[1+(i+p)%(all.length-1)]
  }
  if(all.length)list.splice(Math.floor(n/2),0,all[0]);
  const signature=JSON.stringify(list);
  if(layout!==w+'x'+h||last!==signature){
   layout=w+'x'+h;last=signature;
   renderer.setPixelRatio(shop?Math.max(1.5,Math.min(devicePixelRatio,2)):Math.min(devicePixelRatio,1.5));renderer.setSize(w,h,false);
   rebuild(list,w,h);
  }
  const steady=shop||result||matchMedia('(prefers-reduced-motion:reduce)').matches;
  const pitch=steady?.048:.078+.038*sin(b*pi/8);
  const focus=state?.focus||0;
  const aim=shop?[1.315,2.28,1.94][focus]:1.47;
  const zoom=shop?[1,3.6,1.92][focus]:1;
  if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
  camera.position.set(0,aim+10*sin(pitch),10*cos(pitch));camera.lookAt(0,aim,0);
  for(const {a,s,i} of lights)a.rotation.z=s*(.39+.16*sin(.66*b+i*.7));
  for(const d of cast){
   const fx=effects.get(d.id);
   if(fx){fx.t=Math.min(1,Math.max(0,(b-fx.b)/fx.length));if(fx.t>=1)effects.delete(d.id)}
   d.root.rotation.y=shop?angle:0;
   d.move(b,state?.level||1,state?.demo?{kind:'P',chain:3}:effects.get(d.id),result?(players()[0].winner?1:2):0);
  }
  renderer.render(scene,camera)
 }
 active=()=>{cancelAnimationFrame(raf);release(scene);host.classList.remove('show3d');host.replaceChildren();canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=null};
 raf=requestAnimationFrame(frame);
 return (id,msg)=>{
  if(msg.t==='A')return;
  const s=session?.();if(!s)return;
  const grade=String(msg.j||'')[0];
  const kind=msg.t==='M'||grade==='M'?'M':s.finish?'F':grade;
  effects.set(id,{kind,chain:msg.p,b:s.beat,length:kind==='M'?1:kind==='F'?2:4,t:0})
 }
}
function shop(onChange){
 if(document.querySelector('dialog[open]'))return;
 const dialog=document.createElement('dialog');dialog.className='fashion';
 dialog.innerHTML='<div class="fashionTitle"><b>Phòng thử đồ</b><strong></strong><button aria-label="Đóng">✕</button></div><div class="fashionBody"><div class="mirror"><div class="runway"></div><small>↔ Kéo để xoay 360°</small><button class="tryDance">▷ Thử nhảy</button><button class="zoomDance">Cận mặt</button></div><section><nav></nav><div class="pieces"></div><div class="looks"></div><div class="buy"><button>Hoàn tác</button><button class="primary"></button></div><small role="status"></small></section></div>';
 document.body.append(dialog);dialog.showModal();
 const q=s=>dialog.querySelector(s);
 let look=bag.look.slice(),tab=4,ownedOnly=false,demo=false,focus=0;
 q('.zoomDance').onclick=()=>{focus=(focus+1)%3;q('.zoomDance').textContent=['Cận mặt','Nửa người','Toàn thân'][focus]};
 q('.tryDance').onclick=()=>{demo=!demo;q('.tryDance').textContent=demo?'Ⅱ Đứng lại':'▷ Thử nhảy'};
 const cost=(k,n)=>k<3||!n||(k===7&&n===1)||bag.owned.includes(k+'-'+n)?0:[0,0,0,100,150,100,80,120][k];
 function button(parent,label,fn,on){
  const btn=document.createElement('button');btn.textContent=label;btn.onclick=fn;btn.classList.toggle('picked',!!on);q(parent).append(btn);return btn
 }
 function paint(note=''){
  q('strong').textContent='◆ '+bag.coins+' xu';
  q('[role=status]').textContent=note||'Nhận 5 xu sau mỗi 3 lượt từ Bad trở lên, tối đa 150 xu/trận.';
  for(const s of ['nav','.pieces','.looks'])q(s).replaceChildren();
  groups.forEach((g,k)=>button('nav',g,()=>{tab=k;paint()},tab===k));
  button('.looks',ownedOnly?'Xem shop':'Tủ đồ',()=>{ownedOnly=!ownedOnly;paint()},ownedOnly);
  for(let i=0;i<3;i++)button('.looks',bag.sets[i]?'Bộ '+(i+1):'+ Bộ '+(i+1),()=>{
   if(bag.sets[i]){look=clean(bag.sets[i]);paint()}
   else if(total)paint('Hãy mua các món đang thử trước khi lưu.');
   else{bag.sets[i]=look.slice();save();paint('Đã lưu bộ '+(i+1))}
  });
  const saved=bag.sets.findIndex(x=>x&&String(x)===String(look));
  if(saved>=0)button('.looks','Xóa bộ',()=>{bag.sets[saved]=null;save();paint()});
  options[tab].forEach((title,n)=>{
   const price=cost(tab,n);if(ownedOnly&&price)return;
   const btn=button('.pieces',title,()=>{look[tab]=n;paint()},look[tab]===n);
   btn.style.setProperty('--swatch',colors[tab][n]);
   const label=document.createElement('small');label.textContent=price?price+' xu':bag.look[tab]===n?'Đang mặc':'Đã có';btn.append(label)
  });
  const total=look.reduce((sum,n,k)=>sum+cost(k,n),0);
  const buy=q('.buy .primary');buy.disabled=total>bag.coins;
  if(buy.disabled)q('[role=status]').textContent='Còn thiếu '+(total-bag.coins)+' xu. Chơi thêm hoặc chọn món khác.';
  buy.textContent=total?'Mua & mặc · '+total+' xu':'Mặc bộ này';
  buy.onclick=()=>{
   if(total>bag.coins)return;
   look.forEach((n,k)=>{if(cost(k,n))bag.owned.push(k+'-'+n)});
   bag.coins-=total;bag.look=look.slice();onChange();
   paint(save()?'Đã mặc và lưu trang phục.':'Chưa thể lưu trên thiết bị này.')
  }
 }
 q('.buy button').onclick=()=>{look=bag.look.slice();paint()};
 q('.fashionTitle button').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{if(q('canvas'))stop();dialog.remove()});
 paint();show(q('.runway'),{shop:true,session:()=>({demo,level:7,focus}),players:()=>[{id:'me',look}]})
}
J.Dance={init,show,stop,shop,reward,clean,look:()=>bag.look,enabled:()=>!bag.off,toggle(){bag.off=!bag.off;save()}};
})(window.JamHero,window.THREE);

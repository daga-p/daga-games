// Pink Express simulation and renderer, carried over from the original single-file game.
// Everything the game is lives here unchanged: the eight track networks, the path graph, the
// train and switch controllers, scoring, the difficulty controller and the full diorama renderer.
// What changed is only how it reaches the outside world: the page elements, sounds, storage and
// screen furniture (score, banners, results) are handed in by index.js instead of being globals.

/**
 * @param dom      the stage pieces by name: stage, measure, clipRect, worldLayer, trackLayer, switchLayer,
 *                 stationLayer, trainLayer, fxLayer, hitLayer, haltsList (optional)
 * @param UI       syncHud, tick, streak, banner, milestone, coach, skip, readyGo, showPause, hideOverlay, showResults
 * @param Sfx      pop, click, locked, chime, rich, oops
 * @param Store    get, save
 * @param reduced  () => true when motion should be kept to a minimum
 */
export function createPinkExpress({ dom, UI, Sfx, Store, reduced }) {
const $ = (id) => dom[id];

const NS = 'http://www.w3.org/2000/svg';
const clamp = (v,a,b) => v<a?a:v>b?b:v;
const f2 = (n) => (Math.round(n*100)/100);
const lerp = (a,b,t)=>a+(b-a)*t;

/* ---------- seeded RNG (mulberry32) : reproducible sessions ---------- */
function makeRng(seed){
  let s = seed >>> 0;
  const r = () => { s = (s + 0x6D2B79F5) >>> 0;
    let t = s; t = Math.imul(t ^ (t>>>15), t | 1); t ^= t + Math.imul(t ^ (t>>>7), t | 61);
    return ((t ^ (t>>>14)) >>> 0) / 4294967296; };
  r.int  = (n)=>Math.floor(r()*n);
  r.range= (a,b)=>a+r()*(b-a);
  r.pick = (arr)=>arr[Math.floor(r()*arr.length)];
  r.seed = seed;
  return r;
}

/* ============================== SYMBOLS ==============================
   Original vector emblems, authored in a -10..10 box. No third-party art. */
function polyPts(n, R, r, rot){
  let out=[];
  for(let i=0;i<n*2;i++){
    const rad = (i%2===0)?R:r;
    const a = rot + i*Math.PI/n;
    out.push(f2(Math.cos(a)*rad)+','+f2(Math.sin(a)*rad));
  }
  return out.join(' ');
}
const SYMBOLS = {
  heart:(c,a)=>`<path d="M0 7.6C-3.1 5-8.8 .6-8.8-4.1A4.7 4.7 0 0 1 0-5.9A4.7 4.7 0 0 1 8.8-4.1C8.8 .6 3.1 5 0 7.6Z" fill="${c}"/>
    <path d="M-5.2-3.4a2.6 2.6 0 0 1 2.5-1.9" stroke="${a}" stroke-width="1.5" stroke-linecap="round" fill="none"/>`,
  star:(c,a)=>`<polygon points="${polyPts(5,9.4,4.0,-Math.PI/2)}" fill="${c}"/>
    <circle cx="-1.4" cy="-2.2" r="1.5" fill="${a}"/>`,
  bow:(c,a)=>`<path d="M-1.3 0-8.6-5.4c-1.3-1-2.8 .3-2.2 1.8L-9 0l-1.8 3.6c-.6 1.5 .9 2.8 2.2 1.8L-1.3 0Z" fill="${c}"/>
    <path d="M1.3 0 8.6-5.4c1.3-1 2.8 .3 2.2 1.8L9 0l1.8 3.6c.6 1.5-.9 2.8-2.2 1.8L1.3 0Z" fill="${c}"/>
    <ellipse cx="0" cy="0" rx="2.3" ry="2.9" fill="${a}" stroke="${c}" stroke-width="1.1"/>`,
  cherry:(c,a)=>`<path d="M0-8.4C2.6-6 5.4-4.2 7.4-1.6M0-8.4C-2.4-6-4.8-3.8-6.2-1" stroke="${a}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <circle cx="-5.4" cy="3.4" r="4.4" fill="${c}"/><circle cx="5.4" cy="2.2" r="4.4" fill="${c}"/>
    <circle cx="-6.6" cy="2" r="1.1" fill="#fff" opacity=".65"/>`,
  diamond:(c,a)=>`<path d="M-6.8-5.6H6.8L9.6-1.6 0 8.6-9.6-1.6Z" fill="${c}"/>
    <path d="M-6.8-5.6 -3.2-1.6H3.2L6.8-5.6M-9.6-1.6H9.6M-3.2-1.6 0 8.6 3.2-1.6" stroke="${a}" stroke-width="1" fill="none" opacity=".9"/>`,
  flower:(c,a)=>{let p='';for(let i=0;i<5;i++){p+=`<ellipse cx="0" cy="-5.4" rx="3.1" ry="4.4" fill="${c}" transform="rotate(${i*72})"/>`;}
    return p+`<circle cx="0" cy="0" r="3" fill="${a}"/>`},
  butterfly:(c,a)=>`<path d="M-.9-.6C-3-6.2-6.6-8.6-9-7.6c-2.4 1-2.3 5 .3 7.6-2.4 1.4-2.6 4.6-.6 5.8 2.2 1.3 6-.9 8.4-4.6Z" fill="${c}"/>
    <path d="M.9-.6C3-6.2 6.6-8.6 9-7.6c2.4 1 2.3 5-.3 7.6 2.4 1.4 2.6 4.6 .6 5.8-2.2 1.3-6-.9-8.4-4.6Z" fill="${c}"/>
    <ellipse cx="0" cy="0" rx="1.1" ry="5" fill="${a}"/>
    <path d="M-.4-4.6-2.6-8.4M.4-4.6 2.6-8.4" stroke="${a}" stroke-width="1.1" stroke-linecap="round"/>`,
  pearl:(c,a)=>`<circle cx="0" cy="0" r="8.2" fill="${a}" stroke="${c}" stroke-width="2.4"/>
    <circle cx="0" cy="0" r="5.2" fill="none" stroke="${c}" stroke-width=".9" opacity=".55"/>
    <circle cx="-2.6" cy="-2.8" r="2.4" fill="#fff"/>
    <circle cx="2.9" cy="3.1" r="1.2" fill="${c}" opacity=".45"/>`,
  crown:(c,a)=>`<path d="M-9 4.6 -7.6-6.4 -3.8-1.6 0-7.4 3.8-1.6 7.6-6.4 9 4.6Z" fill="${c}"/>
    <rect x="-9" y="4.6" width="18" height="3" rx="1.4" fill="${c}"/>
    <circle cx="-7.6" cy="-6.4" r="1.5" fill="${a}"/><circle cx="0" cy="-7.4" r="1.7" fill="${a}"/><circle cx="7.6" cy="-6.4" r="1.5" fill="${a}"/>`,
  cupcake:(c,a)=>`<path d="M-6.6 .4h13.2L5.2 8.4a1.6 1.6 0 0 1-1.5 1.1H-3.7A1.6 1.6 0 0 1-5.2 8.4Z" fill="${a}"/>
    <path d="M-4.4 .4V9M0 .4V9.5M4.4 .4V9" stroke="${c}" stroke-width="1" opacity=".55"/>
    <path d="M-7.4 .4C-7.4-4-4.2-7-.2-7 4-7 7.4-4.2 7.4 .4Z" fill="${c}"/>
    <circle cx="0" cy="-8.4" r="2.1" fill="${a}"/>`
};
function symbolSVG(sym, c, a, scale, x, y, extra){
  return `<g transform="translate(${f2(x)} ${f2(y)}) scale(${f2(scale)})" ${extra||''}>${SYMBOLS[sym](c,a)}</g>`;
}

/* ============================== IDENTITIES ==============================
   Every identity carries colour + unique emblem + unique detailing, so no
   destination ever depends on colour alone. */
const IDENTITIES = [
  {id:'heart',    name:'HEART',    sym:'heart',    body:'#FF3D80', roof:'#D4165A', trim:'#FFD9E6', s1:'#E8115E', s2:'#FFC2D6', detail:'hearts'},
  {id:'bow',      name:'BOW',      sym:'bow',      body:'#F9B8CE', roof:'#DD7BA1', trim:'#FFF4F8', s1:'#D14E87', s2:'#FFF0F5', detail:'ribbon'},
  {id:'star',     name:'STAR',     sym:'star',     body:'#FFD24A', roof:'#E0A215', trim:'#FFF7DC', s1:'#CE8A00', s2:'#FFEDB0', detail:'stars'},
  {id:'cherry',   name:'CHERRY',   sym:'cherry',   body:'#E0233F', roof:'#A81127', trim:'#FFDCE0', s1:'#BE1530', s2:'#3F9E52', detail:'dots'},
  {id:'diamond',  name:'DIAMOND',  sym:'diamond',  body:'#A87BF0', roof:'#6E3FC8', trim:'#EFE4FF', s1:'#6B36C4', s2:'#E7D8FF', detail:'crystal'},
  {id:'flower',   name:'FLOWER',   sym:'flower',   body:'#FF9052', roof:'#DF6320', trim:'#FFE8D8', s1:'#D65B14', s2:'#FFD34A', detail:'garden'},
  {id:'butterfly',name:'BUTTERFLY',sym:'butterfly',body:'#7FB0F2', roof:'#3F76C9', trim:'#E6F0FF', s1:'#2F68C2', s2:'#DCEBFF', detail:'wings'},
  {id:'pearl',    name:'PEARL',    sym:'pearl',    body:'#FFE9DC', roof:'#B07F92', trim:'#FFFFFF', s1:'#7E566A', s2:'#EFD7E2', detail:'pearls'},
  {id:'crown',    name:'CROWN',    sym:'crown',    body:'#C79246', roof:'#7E5210', trim:'#FFF1D6', s1:'#7A4A08', s2:'#FFF0C9', detail:'gold'},
  {id:'cupcake',  name:'CUPCAKE',  sym:'cupcake',  body:'#4FD1B0', roof:'#159480', trim:'#E2FFF7', s1:'#0D8570', s2:'#FF6FA5', detail:'sprinkles'}
];
const IDBY = {}; IDENTITIES.forEach(i=>IDBY[i.id]=i);

/* an "identity token" = base emblem plus an optional second emblem (advanced) */
function tokenKey(t){ return t.sub ? t.base+'+'+t.sub : t.base }
function tokenSame(a,b){ return a.base===b.base && (a.sub||null)===(b.sub||null) }
function tokenName(t){ return t.sub ? IDBY[t.base].name+' '+IDBY[t.sub].name : IDBY[t.base].name }

/* ============================== THEME MANAGER ============================== */
const ThemeManager = {
  current:'pinkDreamland',
  themes:{
    pinkDreamland:{
      name:'Pink Dreamland',
      decor:['flowerPatch','heartBush','tree','cottage','lamp','pebbles'],
      water:true, clouds:true, density:1
    }
  },
  get(){ return this.themes[this.current] }
};

/* ============================== GEOMETRY ============================== */
function roundedPath(pts, r){
  if(pts.length<2) return '';
  let d = `M${f2(pts[0][0])} ${f2(pts[0][1])}`;
  for(let i=1;i<pts.length-1;i++){
    const p0=pts[i-1], p1=pts[i], p2=pts[i+1];
    const v1=[p0[0]-p1[0],p0[1]-p1[1]], v2=[p2[0]-p1[0],p2[1]-p1[1]];
    const l1=Math.hypot(v1[0],v1[1])||1, l2=Math.hypot(v2[0],v2[1])||1;
    const rr=Math.min(r, l1*0.48, l2*0.48);
    const a=[p1[0]+v1[0]/l1*rr, p1[1]+v1[1]/l1*rr];
    const b=[p1[0]+v2[0]/l2*rr, p1[1]+v2[1]/l2*rr];
    d+=` L${f2(a[0])} ${f2(a[1])} Q${f2(p1[0])} ${f2(p1[1])} ${f2(b[0])} ${f2(b[1])}`;
  }
  const last=pts[pts.length-1];
  d+=` L${f2(last[0])} ${f2(last[1])}`;
  return d;
}

/* ============================== LAYOUT ==============================
   Maps are authored once, in portrait. On a landscape window the whole world is
   turned a quarter turn — (x,y) -> (H - y, x) — which is a rigid transform, so
   every distance, every run length and the entire balance are untouched; only
   the framing changes. Trains then run left to right, the depot sits at the
   left and the platforms fan out to the right, and the map can use the window's
   long edge instead of its short one. */
const Layout = {
  landscape:false, W:100, H:170, PW:100, PH:170, PAD:6,
  set(on){ this.landscape=!!on; this.W = on?this.PH:this.PW;
           this.H = on?(this.PW+this.PAD*2):this.PH },
  /* the quarter turn, plus a band top and bottom so station roofs never touch the frame */
  pt(p){ return this.landscape ? [this.PH - p[1], p[0] + this.PAD] : [p[0], p[1]] },
  /* a portrait offset such as "18 above" becomes "18 to the right" */
  off(dx,dy){ return this.landscape ? [-dy, dx] : [dx, dy] }
};
function wantsLandscape(){ return false }

/* ============================== STATION SLOTS ==============================
   Normalised portrait layout (viewBox 100 x 170). Back row sits across the
   top, the two front-row halts hug the outer edges so the middle corridor
   stays clear for the trunk lines. */
const SLOTS = {
  B1:{p:[20,40],  b:[20,22], w:20, h:18},
  B2:{p:[50,40],  b:[50,22], w:20, h:18},
  B3:{p:[80,40],  b:[80,22], w:20, h:18},
  F1:{p:[12,92],  b:[12,72], w:17, h:16},
  F2:{p:[88,92],  b:[88,72], w:17, h:16}
};

/* platform point, and the building set back from it along the direction of travel */
function slotPos(sid){ return Layout.pt(SLOTS[sid].p) }
function slotBuilding(sid){ return Layout.pt(SLOTS[sid].b) }

/* ============================== NETWORK SPECS ==============================
   7 reusable portrait networks. The depot run is deliberately long on every one
   of them: a train is fully visible for about two seconds before its first
   junction, which is what turns this into planning rather than reflex. */
const NETWORK_SPECS = [
{ id:'n1', label:'Two Ways', stations:['B1','B3'],
  entries:[{id:'E1',pos:[50,155]}],
  nodes:{ S1:{type:'switch',pos:[50,100]} },
  edges:[ ['E1','S1'],
          ['S1','B1',[[42,90],[24,74]]],
          ['S1','B3',[[58,90],[76,74]]] ] },

{ id:'n2', label:'Three Ways', stations:['B1','B2','B3'],
  entries:[{id:'E1',pos:[50,155]}],
  nodes:{ S1:{type:'switch',pos:[50,104]}, S2:{type:'switch',pos:[32,86]} },
  edges:[ ['E1','S1'],
          ['S1','S2',[[42,98]]],
          ['S1','B3',[[58,98],[74,84],[80,66]]],
          ['S2','B1',[[26,72]]],
          ['S2','B2',[[40,72],[48,60]]] ] },

{ id:'n3', label:'Crossover', stations:['B1','B2','B3'],
  entries:[{id:'E1',pos:[50,155]}],
  nodes:{ S1:{type:'switch',pos:[50,110]}, S2:{type:'switch',pos:[30,92]},
          S3:{type:'switch',pos:[70,92]}, MG:{type:'pass',pos:[50,80]} },
  edges:[ ['E1','S1'],
          ['S1','S2',[[42,104]]], ['S1','S3',[[58,104]]],
          ['S2','B1',[[24,80]]],  ['S2','MG',[[38,86]]],
          ['S3','MG',[[62,86]]],  ['S3','B3',[[76,80]]],
          ['MG','B2'] ] },

{ id:'n4', label:'Four Halts', stations:['F1','B1','B2','B3'],
  entries:[{id:'E1',pos:[50,155]}],
  nodes:{ S1:{type:'switch',pos:[50,112]}, S2:{type:'switch',pos:[30,100]}, S3:{type:'switch',pos:[70,100]} },
  edges:[ ['E1','S1'],
          ['S1','S2',[[42,106]]], ['S1','S3',[[58,106]]],
          ['S2','F1',[[22,100]]], ['S2','B1',[[34,92],[26,68]]],
          ['S3','B2',[[62,90],[56,64]]], ['S3','B3',[[78,90]]] ] },

{ id:'n5', label:'Double Loop', stations:['F1','B1','B2','B3'],
  entries:[{id:'E1',pos:[50,155]}],
  nodes:{ S1:{type:'switch',pos:[50,112]}, S2:{type:'switch',pos:[28,102]},
          S3:{type:'switch',pos:[72,102]}, MG:{type:'pass',pos:[50,98]},
          S4:{type:'switch',pos:[50,84]} },
  edges:[ ['E1','S1'],
          ['S1','S2',[[42,108]]], ['S1','S3',[[58,108]]],
          ['S2','F1',[[20,100]]], ['S2','MG',[[36,100]]],
          ['S3','MG',[[64,100]]], ['S3','B3',[[80,78]]],
          ['MG','S4'],
          ['S4','B1',[[42,78],[30,62]]], ['S4','B2',[[56,76]]] ] },

{ id:'n6a', label:'Petal Fields', stations:['F1','F2','B1','B2','B3'],
  entries:[{id:'E1',pos:[50,155]}],
  nodes:{ S1:{type:'switch',pos:[50,104]}, S2:{type:'switch',pos:[26,94]},
          S3:{type:'switch',pos:[74,94]},  S4:{type:'switch',pos:[56,72]} },
  edges:[ ['E1','S1'],
          ['S1','S2',[[42,100]]], ['S1','S3',[[58,100]]],
          ['S2','F1',[[18,93]]],  ['S2','B1',[[32,80],[24,58]]],
          ['S3','F2',[[82,93]]],  ['S3','S4',[[68,88]]],
          ['S4','B2',[[52,56]]],  ['S4','B3',[[74,54]]] ] },

{ id:'n6', label:'Rose Junction', stations:['F1','F2','B1','B2','B3'],
  entries:[{id:'E1',pos:[50,155]}],
  nodes:{ S1:{type:'switch',pos:[50,104]}, S2:{type:'switch',pos:[26,96]},
          S3:{type:'switch',pos:[74,96]},  MG:{type:'pass',pos:[50,92]},
          S4:{type:'switch',pos:[50,80]},  S5:{type:'switch',pos:[64,58]} },
  edges:[ ['E1','S1'],
          ['S1','S2',[[42,100]]], ['S1','S3',[[58,100]]],
          ['S2','F1',[[18,94]]],  ['S2','MG',[[36,94]]],
          ['S3','MG',[[64,94]]],  ['S3','F2',[[82,94]]],
          ['MG','S4'],
          ['S4','B1',[[40,74],[28,56]]], ['S4','S5',[[58,74]]],
          ['S5','B2',[[56,48]]],  ['S5','B3',[[76,50]]] ] },

{ id:'n7', label:'Grand Central Rose', stations:['F1','F2','B1','B2','B3'],
  entries:[{id:'E1',pos:[50,155]}],
  nodes:{ S1:{type:'switch',pos:[50,106]}, S2:{type:'switch',pos:[26,96]},
          S3:{type:'switch',pos:[74,96]},  S4:{type:'switch',pos:[38,70]},
          S5:{type:'switch',pos:[62,70]} },
  edges:[ ['E1','S1'],
          ['S1','S2',[[42,102]]], ['S1','S3',[[58,102]]],
          ['S2','F1',[[18,94]]],  ['S2','S4',[[30,86]]],
          ['S3','S5',[[70,86]]],  ['S3','F2',[[82,94]]],
          ['S4','B1',[[28,56]]],  ['S4','B2',[[44,54]]],
          ['S5','B2',[[56,54]]],  ['S5','B3',[[72,54]]] ] }
];

/* ============================== RAIL NETWORK ============================== */
const measureSvg = $('measure');
const SAMPLE_STEP = 1.0;

function buildNetwork(spec){
  const net = { id:spec.id, label:spec.label, nodes:{}, edges:{}, switches:{},
                stations:[], entries:[], spec };
  spec.entries.forEach(e=>{ net.nodes[e.id]={id:e.id,type:'entry',pos:Layout.pt(e.pos),out:[],in:[]}; net.entries.push(e.id); });
  Object.keys(spec.nodes||{}).forEach(id=>{
    const n=spec.nodes[id]; net.nodes[id]={id,type:n.type,pos:Layout.pt(n.pos),out:[],in:[]};
  });
  spec.stations.forEach((sid,i)=>{
    net.nodes[sid]={id:sid,type:'station',pos:slotPos(sid),out:[],in:[],slot:sid,index:i};
    net.stations.push(sid);
  });

  spec.edges.forEach((e,i)=>{
    const [a,b,mid]=e, id='e'+i;
    const pts=[net.nodes[a].pos, ...((mid||[]).map(m=>Layout.pt(m))), net.nodes[b].pos];
    const d=roundedPath(pts,16);
    const el=document.createElementNS(NS,'path');
    el.setAttribute('d',d); measureSvg.appendChild(el);
    const len=el.getTotalLength();
    /* pre-sampled polyline: deterministic, allocation-free lookups per frame */
    const n=Math.max(2,Math.ceil(len/SAMPLE_STEP)+1), sx=new Float32Array(n), sy=new Float32Array(n);
    for(let k=0;k<n;k++){ const p=el.getPointAtLength(Math.min(len,k*SAMPLE_STEP)); sx[k]=p.x; sy[k]=p.y; }
    const bladeLen=Math.min(7,len*0.5);
    let bd='';
    for(let s=0;s<=bladeLen;s+=1){ const p=el.getPointAtLength(s); bd+=(s===0?'M':'L')+f2(p.x)+' '+f2(p.y); }
    net.edges[id]={id,from:a,to:b,d,len,pts,sx,sy,n,blade:bd,el};
    net.nodes[a].out.push(id); net.nodes[b].in.push(id);
  });

  Object.keys(net.nodes).forEach(id=>{
    const nd=net.nodes[id];
    if(nd.type==='switch'){
      net.switches[id]={ switchId:id, node:id, pos:nd.pos, possibleRoutes:nd.out.slice(),
                         currentRoute:0, isLocked:false, pending:null, lockHolders:new Set(),
                         connectedNodes:nd.out.map(eid=>net.edges[eid].to),
                         lastChange:-1e9, taps:0 };
    }
  });
  net.graph = new PathGraph(net);
  return net;
}

function pointAt(edge, s){
  const t=clamp(s,0,edge.len)/SAMPLE_STEP;
  let i=Math.floor(t); if(i>=edge.n-1) i=edge.n-2;
  const fr=t-i;
  const x=lerp(edge.sx[i],edge.sx[i+1],fr), y=lerp(edge.sy[i],edge.sy[i+1],fr);
  let j=Math.min(edge.n-1,i+2), k=Math.max(0,i-1);
  const ang=Math.atan2(edge.sy[j]-edge.sy[k], edge.sx[j]-edge.sx[k])*180/Math.PI;
  return {x,y,ang};
}

/* ============================== PATH GRAPH ==============================
   Knows, independently of any rendering, which destinations each node can
   still reach, the shortest edge route to a station, and therefore which
   switches a train needs and whether a task is possible at all. */
class PathGraph{
  constructor(net){
    this.net=net;
    this.reach={};           // nodeId -> Set(stationId)
    Object.keys(net.nodes).forEach(id=>this._reachFrom(id));
    this.routeCache={};
  }
  _reachFrom(id){
    if(this.reach[id]) return this.reach[id];
    const net=this.net, seen=new Set(), out=new Set(), stack=[id];
    while(stack.length){
      const cur=stack.pop(); if(seen.has(cur)) continue; seen.add(cur);
      const nd=net.nodes[cur];
      if(nd.type==='station'){ out.add(cur); continue; }
      nd.out.forEach(eid=>stack.push(net.edges[eid].to));
    }
    this.reach[id]=out; return out;
  }
  canReach(nodeId, stationId){ return this._reachFrom(nodeId).has(stationId) }
  /* shortest edge route (by geometric length) from a node to a station */
  route(fromNode, stationId){
    const key=fromNode+'>'+stationId;
    if(this.routeCache[key]!==undefined) return this.routeCache[key];
    const net=this.net, dist={[fromNode]:0}, prev={}, q=[fromNode];
    /* small graphs: simple Dijkstra with linear scan */
    const visited=new Set();
    while(true){
      let best=null,bd=Infinity;
      for(const k in dist){ if(!visited.has(k)&&dist[k]<bd){bd=dist[k];best=k;} }
      if(best===null) break;
      visited.add(best);
      if(best===stationId) break;
      net.nodes[best].out.forEach(eid=>{
        const e=net.edges[eid], nd=dist[best]+e.len;
        if(dist[e.to]===undefined||nd<dist[e.to]){ dist[e.to]=nd; prev[e.to]=eid; }
      });
    }
    if(dist[stationId]===undefined){ this.routeCache[key]=null; return null }
    const edges=[]; let cur=stationId;
    while(cur!==fromNode){ const eid=prev[cur]; edges.unshift(eid); cur=net.edges[eid].from; }
    const res={edges, length:dist[stationId]};
    this.routeCache[key]=res; return res;
  }
  /* which switches must be set, and to which route index */
  requiredSwitches(fromNode, stationId){
    const r=this.route(fromNode,stationId); if(!r) return null;
    const out=[];
    r.edges.forEach(eid=>{
      const e=this.net.edges[eid], nd=this.net.nodes[e.from];
      if(nd.type==='switch') out.push({switchId:nd.id, route:nd.out.indexOf(eid)});
    });
    return out;
  }
}

const NETWORKS={};
function buildAllNetworks(){
  /* switch settings survive a reframe, so a window resize never re-points the line */
  const keep={};
  Object.keys(NETWORKS).forEach(id=>Object.values(NETWORKS[id].switches)
    .forEach(sw=>{ keep[id+':'+sw.switchId]=sw.currentRoute }));
  while(measureSvg.firstChild) measureSvg.removeChild(measureSvg.firstChild);
  NETWORK_SPECS.forEach(sp=>{ NETWORKS[sp.id]=buildNetwork(sp) });
  Object.keys(NETWORKS).forEach(id=>Object.values(NETWORKS[id].switches)
    .forEach(sw=>{ const r=keep[id+':'+sw.switchId]; if(r!==undefined) sw.currentRoute=r }));
}
function applyFrame(){
  Layout.set(wantsLandscape());
  $('stage').setAttribute('viewBox', `0 0 ${Layout.W} ${Layout.H}`);
  buildAllNetworks();
}
applyFrame();

/* ============================== RENDERER ==============================
   Pure presentation. It is told what the simulation thinks and never decides
   anything itself, so the drawn track direction can never disagree with the
   logical one. */
const Renderer = {
  layers:{ world:$('worldLayer'), track:$('trackLayer'), sw:$('switchLayer'),
           st:$('stationLayer'), train:$('trainLayer'), fx:$('fxLayer'), hit:$('hitLayer') },
  edgeEls:{}, swEls:{}, stEls:{}, trainEls:{}, net:null, tokens:null,

  /* ---------- world ---------- */
  buildWorld(net, tokens){
    this.net=net; this.tokens=tokens;
    this.edgeEls={}; this.swEls={}; this.stEls={}; this.trainEls={};
    const rng=makeRng(0x9E37 ^ (net.id.charCodeAt(1)*7919));
    const th=ThemeManager.get();

    /* clearance data */
    const tp=[];
    Object.values(net.edges).forEach(e=>{ for(let s=0;s<=e.len;s+=2.6){ const p=pointAt(e,s); tp.push([p.x,p.y]); } });
    const boxes=[];
    net.stations.forEach(sid=>{ const sl=SLOTS[sid], b=slotBuilding(sid), pp=slotPos(sid);
      boxes.push([Math.min(b[0],pp[0])-sl.w/2-4, Math.min(b[1],pp[1])-sl.h/2-6,
                  Math.abs(b[0]-pp[0])+sl.w+8, Math.abs(b[1]-pp[1])+sl.h+18]); });
    net.entries.forEach(eid=>{ const p=net.nodes[eid].pos; boxes.push([p[0]-15,p[1]-15,30,30]); });
    const free=(x,y,pad)=>{
      if(x<5||x>Layout.W-5||y<6||y>Layout.H-6) return false;
      for(let i=0;i<boxes.length;i++){const b=boxes[i];
        if(x>b[0]&&x<b[0]+b[2]&&y>b[1]&&y<b[1]+b[3]) return false;}
      for(let i=0;i<tp.length;i++){ const dx=tp[i][0]-x, dy=tp[i][1]-y;
        if(dx*dx+dy*dy < pad*pad) return false; }
      return true;
    };
    const placed=[];
    const clearOfPlaced=(x,y,d)=>{ for(let i=0;i<placed.length;i++){
        const dx=placed[i][0]-x, dy=placed[i][1]-y;
        if(dx*dx+dy*dy < d*d) return false } return true };
    const spot=(pad,tries,ex,ey,sep)=>{ ex=ex||0; ey=ey===undefined?ex:ey;
      for(let i=0;i<(tries||70);i++){
        const x=rng.range(5,Layout.W-5), y=rng.range(7,Layout.H-7);
        if(free(x,y,pad) && clearOfPlaced(x,y,sep||9) && (!ex || (free(x-ex,y,pad*.7)&&free(x+ex,y,pad*.7)
            &&free(x,y-ey,pad*.7)&&free(x,y+ey,pad*.7)))){ placed.push([x,y]); return [x,y] } } return null; };

    let w='';
    /* diorama tray */
    const TW=Layout.W-2, TH=Layout.H-2;
    $('clipRect').setAttribute('width',TW);
    $('clipRect').setAttribute('height',TH);
    w+=`<rect x="1" y="1" width="${TW}" height="${TH}" rx="10" fill="url(#px-gMeadow)"/>`;
    w+=`<g clip-path="url(#px-clipMeadow)">`;
    w+=`<rect x="1" y="1" width="${TW}" height="${TH}" fill="url(#px-gGlow)"/>`;
    /* soft hills, placed in the portrait frame and carried across by the transform */
    [[18,16,42,20,'far',.55],[88,30,34,19,'far',.45],[60,152,52,24,'near',.4],[6,120,26,30,'near',.32]]
      .forEach(([cx,cy,rx,ry,kind,op])=>{ const c=Layout.pt([cx,cy]);
        const a=Layout.landscape?ry:rx, b2=Layout.landscape?rx:ry;
        w+=`<ellipse cx="${f2(c[0])}" cy="${f2(c[1])}" rx="${a}" ry="${b2}" fill="var(--hill-${kind})" opacity="${op}"/>`; });

    /* pond */
    if(th.water){ const p=spot(15,160,11,8);
      if(p){ const [x,y]=p;
        w+=`<g><path d="M${f2(x-11)} ${f2(y)}c0-5 5-8 11-8s12 2.6 12 7.6-6 8.4-12 8.4-11-3-11-8Z" fill="url(#px-gWater)" opacity=".9"/>
        <path d="M${f2(x-6)} ${f2(y-2)}c2.4-1.6 7-2 9.4-.6" stroke="#fff" stroke-width="1" opacity=".5" fill="none" stroke-linecap="round"/>
        <ellipse cx="${f2(x+2)}" cy="${f2(y+4.4)}" rx="6" ry="1.6" fill="#fff" opacity=".22"/>
        <ellipse cx="${f2(x-4)}" cy="${f2(y+3)}" rx="3.2" ry="1.5" fill="var(--leaf)" opacity=".55"/>
        ${symbolSVG('flower','#FFFFFF','#FFE9A8',.1,x-4,y+2.4)}
        <g class="twinkle">${symbolSVG('star','#FFFFFF','#FFFFFF',.12,x+7,y-3)}</g>
        <g class="twinkle" style="animation-delay:-1.1s">${symbolSVG('star','#FFFFFF','#FFFFFF',.09,x-8,y-2)}</g>
        <g class="twinkle" style="animation-delay:-1.9s">${symbolSVG('heart','#FFFFFF','#FFF',.07,x+4,y-4.6)}</g></g>`;
        boxes.push([x-13,y-10,27,21]); } }

    /* decor scatter */
    const make={
      flowerPatch:(x,y)=>{ let s=`<g class="sway">`;
        for(let i=0;i<3;i++){ const dx=(i-1)*3.1, dy=(i%2)*1.6, c=rng.pick(['#FF8FB6','#FFFFFF','#FFD1E4','#FFC46B']);
          s+=`<line x1="${f2(x+dx)}" y1="${f2(y+dy)}" x2="${f2(x+dx)}" y2="${f2(y+dy-2.2)}" stroke="var(--leaf)" stroke-width=".6"/>`
           +symbolSVG('flower',c,'#FFE9A8',.14,x+dx,y+dy-2.8); }
        return s+`</g>` },
      heartBush:(x,y)=>`<g class="sway"><ellipse cx="${f2(x)}" cy="${f2(y)}" rx="4.4" ry="3.4" fill="var(--bush)"/>
        <ellipse cx="${f2(x-2.4)}" cy="${f2(y+.8)}" rx="2.8" ry="2.2" fill="var(--bush)" opacity=".85"/>
        ${symbolSVG('heart','#FFFFFF','#FFFFFF',.16,x+.4,y-1.4,'opacity=".7"')}</g>`,
      tree:(x,y)=>`<g class="sway"><rect x="${f2(x-.7)}" y="${f2(y-1)}" width="1.4" height="4.4" rx=".7" fill="#C98BA8"/>
        <circle cx="${f2(x)}" cy="${f2(y-3.4)}" r="4" fill="var(--leaf)"/>
        <circle cx="${f2(x-2.6)}" cy="${f2(y-1.6)}" r="2.8" fill="var(--leaf-2)"/>
        <circle cx="${f2(x+2.6)}" cy="${f2(y-1.8)}" r="2.6" fill="var(--leaf-2)" opacity=".9"/>
        <circle cx="${f2(x+1)}" cy="${f2(y-5.2)}" r="1.1" fill="#FFF" opacity=".5"/></g>`,
      cottage:(x,y)=>`<g><rect x="${f2(x-4.4)}" y="${f2(y-2.6)}" width="8.8" height="6.2" rx="1.2" fill="var(--cottage)"/>
        <path d="M${f2(x-5.6)} ${f2(y-2.4)}L${f2(x)} ${f2(y-7)}L${f2(x+5.6)} ${f2(y-2.4)}Z" fill="var(--cottage-roof)"/>
        <rect x="${f2(x-1.2)}" y="${f2(y-.6)}" width="2.4" height="2.4" rx=".5" fill="var(--water-lite)"/>
        ${symbolSVG('heart','#FFFFFF','#FFFFFF',.07,x+3,y-4.2,'opacity=".8"')}</g>`,
      lamp:(x,y)=>`<g><rect x="${f2(x-.4)}" y="${f2(y-5)}" width=".8" height="5.6" rx=".4" fill="#C9973F"/>
        <circle cx="${f2(x)}" cy="${f2(y-5.6)}" r="1.3" fill="#FFF8E4" stroke="#C9973F" stroke-width=".35"/>
        <circle cx="${f2(x)}" cy="${f2(y-5.6)}" r="2.1" fill="#FFFFFF" opacity=".3" class="twinkle"/>
        <ellipse cx="${f2(x)}" cy="${f2(y+.8)}" rx="1.8" ry=".6" fill="var(--shadow)"/></g>`,
      pebbles:(x,y)=>{ let s='';for(let i=0;i<4;i++){ s+=`<circle cx="${f2(x+(i-1.5)*2.2)}" cy="${f2(y+(i%2)*1.4)}" r="${f2(.6+rng.range(0,.5))}" fill="#FFF" opacity=".5"/>`}return s }
    };
    const plan=[['tree',6],['heartBush',6],['flowerPatch',9],['cottage',3],['lamp',4],['pebbles',5]];
    const ext={tree:[4.5,5],heartBush:[4.5,3.5],cottage:[6,7],lamp:[2,6],flowerPatch:[4.5,3],pebbles:[4,2]};
    plan.forEach(([kind,count])=>{ for(let i=0;i<count;i++){
      const e=ext[kind], p=spot(kind==='flowerPatch'?7.5:9.5,90,e[0],e[1],10.5);
      if(p) w+=make[kind](p[0],p[1]); } });
    /* sparkle dust + clouds */
    for(let i=0;i<15;i++){ const p=spot(6.2,50,0,0,7); if(p)
      w+=`<g class="twinkle" style="animation-delay:${f2(rng.range(0,2.4))}s">${symbolSVG('star','#FFFFFF','#FFF',.1,p[0],p[1],'opacity=".85"')}</g>`; }
    if(th.clouds){ for(let i=0;i<3;i++){ const x=rng.range(14,86), y=rng.range(10,150);
      w+=`<g class="drift" style="animation-delay:-${f2(i*7)}s" opacity=".5">
        <ellipse cx="${f2(x)}" cy="${f2(y)}" rx="9" ry="3.4" fill="#fff"/>
        <ellipse cx="${f2(x-4)}" cy="${f2(y+1)}" rx="5.4" ry="2.4" fill="#fff"/>
        <ellipse cx="${f2(x+5)}" cy="${f2(y+1.2)}" rx="4.6" ry="2" fill="#fff"/></g>`; } }

    /* entry portals */
    net.entries.forEach(eid=>{ const [x,y]=net.nodes[eid].pos;
      const rot = Layout.landscape ? ` transform="rotate(90 ${f2(x)} ${f2(y)})"` : '';
      const txt = Layout.landscape
        ? `<text x="${f2(x)}" y="${f2(y+19.5)}" text-anchor="middle" style="font-family:var(--ui);font-size:2.6px;font-weight:900;letter-spacing:.2em" fill="var(--plum-soft)">DEPOT</text>`
        : '';
      w+=`${txt}<g${rot}><ellipse cx="${f2(x)}" cy="${f2(y+5)}" rx="15" ry="9" fill="var(--hill-near)"/>
        <path d="M${f2(x-7)} ${f2(y+7)}v-4a7 7 0 0 1 14 0v4Z" fill="var(--plum)" opacity=".78"/>
        <path d="M${f2(x-8.6)} ${f2(y+7.4)}v-4.6a8.6 8.6 0 0 1 17.2 0v4.6" fill="none" stroke="var(--cream)" stroke-width="1.6" stroke-linecap="round"/>
        ${symbolSVG('heart','var(--gold)','var(--gold)',.09,x,y-4.4)}
        ${Layout.landscape?'':`<text x="${f2(x)}" y="${f2(y+5.6)}" text-anchor="middle" style="font-family:var(--ui);font-size:2.6px;font-weight:900;letter-spacing:.2em" fill="var(--cream)" opacity=".72">DEPOT</text>`}</g>`; });
    w+=`</g><rect x="1" y="1" width="${TW}" height="${TH}" rx="10" fill="none" stroke="var(--gold-lite)" stroke-width=".7" opacity=".75"/>`;
    this.layers.world.innerHTML=w;

    /* ---------- tracks ---------- */
    let t='';
    Object.values(net.edges).forEach(e=>{
      t+=`<g class="edge-g" data-e="${e.id}">
        <path d="${e.d}" fill="none" stroke="var(--ballast)" stroke-width="6.2" stroke-linecap="round"/>
        <path d="${e.d}" fill="none" stroke="var(--sleeper)" stroke-width="5.6" stroke-linecap="butt" stroke-dasharray="1.1 2.3" opacity=".95"/>
        <path d="${e.d}" fill="none" stroke="var(--rail-edge)" stroke-width="3.6" stroke-linecap="round" opacity=".8"/>
        <path d="${e.d}" fill="none" stroke="var(--rail)" stroke-width="2.4" stroke-linecap="round"/>
        <path class="live" d="${e.d}" fill="none" stroke="var(--gold)" stroke-width="1.9" stroke-linecap="round" opacity="0"/>
      </g>`;
    });
    this.layers.track.innerHTML=t;
    Object.values(net.edges).forEach(e=>{ this.edgeEls[e.id]=this.layers.track.querySelector(`[data-e="${e.id}"]`) });

    /* ---------- stations ---------- */
    let s='';
    net.stations.forEach(sid=>{
      const slot=SLOTS[sid], tok=tokens[sid], id=IDBY[tok.base];
      const [px,py]=slotPos(sid), [bx,by]=slotBuilding(sid), hw=slot.w/2, hh=slot.h/2;
      s+=`<g data-st="${sid}">`;
      /* platform: two paved edges either side of the rails, canopy line on top */
      let ax,ay,aw,ah;
      if(Layout.landscape){ ax=px-4.2; ay=py-5.1; aw=(bx-hw+1.4)-ax; ah=10.2 }
      else { ax=bx-5.9; ay=by+hh-1.2; aw=11.8; ah=py-(by+hh)+3.4 }
      const apron=`x="${f2(ax)}" y="${f2(ay)}" width="${f2(aw)}" height="${f2(ah)}" rx="2"`;
      s+=`<rect ${apron} fill="var(--cream)" opacity=".95"/>`;
      s+=`<rect ${apron} fill="${id.body}" opacity=".16"/>`;
      s+=`<rect ${apron} fill="none" stroke="${id.roof}" stroke-width=".55" opacity=".55"/>`;
      if(Layout.landscape){
        s+=`<path d="M${f2(ax+aw-2.2)} ${f2(ay+1.2)}v7.8" stroke="${id.roof}" stroke-width=".8" opacity=".45" stroke-linecap="round"/>`;
        for(let k=0;k<3;k++) s+=`<path d="M${f2(ax+2+k*2.4)} ${f2(ay+1.3)}v1.5M${f2(ax+2+k*2.4)} ${f2(ay+7.4)}v1.5"
              stroke="${id.roof}" stroke-width=".4" opacity=".3" stroke-linecap="round"/>`;
      } else {
        s+=`<path d="M${f2(bx-4.6)} ${f2(by+hh+1.2)}h9.2" stroke="${id.roof}" stroke-width=".8" opacity=".45" stroke-linecap="round"/>`;
        for(let k=0;k<3;k++) s+=`<path d="M${f2(bx-4.4)} ${f2(by+hh+3.6+k*2.4)}h1.6M${f2(bx+2.8)} ${f2(by+hh+3.6+k*2.4)}h1.6"
              stroke="${id.roof}" stroke-width=".4" opacity=".3" stroke-linecap="round"/>`;
      }
      s+=`<circle cx="${f2(bx-5)}" cy="${f2(py+2.2)}" r=".85" fill="var(--gold)" opacity=".6"/>`;
      s+=`<circle cx="${f2(bx+5)}" cy="${f2(py+2.2)}" r=".85" fill="var(--gold)" opacity=".6"/>`;
      s+=`<ellipse cx="${f2(bx)}" cy="${f2(by+hh+1.4)}" rx="${f2(hw*.92)}" ry="2" fill="var(--shadow)" opacity=".5"/>`;
      /* building */
      s+=`<rect x="${f2(bx-hw)}" y="${f2(by-hh)}" width="${slot.w}" height="${slot.h}" rx="2.6" fill="var(--cottage)" stroke="var(--plum)" stroke-opacity=".16" stroke-width=".5"/>`;
      /* awning */
      s+=`<path d="M${f2(bx-hw-1.6)} ${f2(by-hh+3.4)}H${f2(bx+hw+1.6)}L${f2(bx+hw-1)} ${f2(by-hh-1.6)}H${f2(bx-hw+1)}Z" fill="${id.roof}"/>`;
      s+=`<path d="M${f2(bx-hw-1.6)} ${f2(by-hh+3.4)}H${f2(bx+hw+1.6)}" stroke="var(--gold)" stroke-width=".6" opacity=".7"/>`;
      /* roof ornament by identity */
      s+=symbolSVG(id.sym,id.s1,id.s2,.2,bx,by-hh-4.2);
      /* badge */
      const wide=slot.w>19, by2=by-1.4;
      s+=`<g data-badge="${sid}">`;
      if(tok.sub){
        const sd=IDBY[tok.sub], r1=wide?4.6:4.1, r2=wide?3.8:3.4;
        const x1=bx-(wide?3.9:3.4), x2=bx+(wide?4.3:3.8);
        s+=`<circle cx="${f2(x1)}" cy="${f2(by2)}" r="${f2(r1)}" fill="#FFFDFE" stroke="${id.roof}" stroke-width="1"/>`
          +symbolSVG(id.sym,id.s1,id.s2,r1/11.5,x1,by2)
          +`<circle cx="${f2(x2)}" cy="${f2(by2)}" r="${f2(r2)}" fill="#FFFDFE" stroke="${sd.roof}" stroke-width=".9"/>`
          +symbolSVG(sd.sym,sd.s1,sd.s2,r2/11.5,x2,by2);
      } else {
        const br=wide?5.6:5;
        s+=`<circle cx="${f2(bx)}" cy="${f2(by2)}" r="${f2(br)}" fill="#FFFDFE" stroke="${id.roof}" stroke-width="1.1"/>`
          +symbolSVG(id.sym,id.s1,id.s2,br/11.5,bx,by2);
      }
      s+=`</g>`;
      /* nameplate */
      const lbl=(txt,y,size,col)=>{ const w=Math.min(slot.w-3.4, txt.length*size*.72);
        return `<text x="${f2(bx)}" y="${f2(y)}" text-anchor="middle" textLength="${f2(w)}" lengthAdjust="spacingAndGlyphs"
          style="font-family:var(--ui);font-size:${size}px;font-weight:900;letter-spacing:.05em" fill="${col}">${txt}</text>` };
      if(tok.sub){
        s+=lbl(IDBY[tok.base].name+' + '+IDBY[tok.sub].name, by+hh-2.3, 2.7, 'var(--facade-ink)');
      } else {
        s+=lbl(tokenName(tok), by+hh-2.4, 3.2, 'var(--facade-ink)');
      }
      /* identity detailing */
      s+=this.stationDetail(id,bx,by,hw,hh);
      s+=`</g>`;
    });
    this.layers.st.innerHTML=s;
    net.stations.forEach(sid=>{ this.stEls[sid]=this.layers.st.querySelector(`[data-st="${sid}"]`) });

    /* ---------- switches ---------- */
    let sw='', hit='';
    Object.values(net.switches).forEach(w2=>{
      const [x,y]=w2.pos;
      sw+=`<g data-sw="${w2.switchId}">`;
      w2.possibleRoutes.forEach((eid,i)=>{
        sw+=`<g class="blade" data-blade="${i}" opacity="${i===w2.currentRoute?'1':'0'}">
            <path d="${net.edges[eid].blade}" fill="none" stroke="var(--accent)" stroke-width="3.6" stroke-linecap="round"/>
            <path d="${net.edges[eid].blade}" fill="none" stroke="var(--cream)" stroke-width="1.4" stroke-linecap="round"/></g>`;
      });
      sw+=`<circle class="ring-lock" cx="${f2(x)}" cy="${f2(y)}" r="7.2" fill="none" stroke="var(--plum-soft)"
            stroke-width="1" stroke-dasharray="1.6 1.8" opacity="0"/>`;
      sw+=`<circle class="ring-app" cx="${f2(x)}" cy="${f2(y)}" r="6.6" fill="none" stroke="var(--accent)"
            stroke-width="1.4" opacity="0"/>`;
      sw+=`<circle cx="${f2(x)}" cy="${f2(y+.9)}" r="4.6" fill="var(--shadow)"/>`;
      sw+=`<circle cx="${f2(x)}" cy="${f2(y)}" r="4.6" fill="var(--card)" stroke="var(--gold)" stroke-width=".9"/>`;
      sw+=`<g class="plate" data-plate="${w2.switchId}" style="transform-origin:${f2(x)}px ${f2(y)}px">
             <path d="M${f2(x+.6)} ${f2(y-1.9)}L${f2(x+4.1)} ${f2(y)}L${f2(x+.6)} ${f2(y+1.9)}Z" fill="var(--accent)"/>
             <circle cx="${f2(x)}" cy="${f2(y)}" r="2.2" fill="var(--accent)"/>
             <circle cx="${f2(x)}" cy="${f2(y)}" r=".95" fill="var(--cream)"/>
             <path d="M${f2(x-3.4)} ${f2(y)}h1.6" stroke="var(--accent)" stroke-width="1.1" stroke-linecap="round" opacity=".7"/>
           </g>`;
      sw+=`<circle class="tap" cx="${f2(x)}" cy="${f2(y)}" r="4.6" fill="none" stroke="var(--cream)" stroke-width="1.4" opacity="0"/>`;
      sw+=`</g>`;
      hit+=`<circle data-hit="${w2.switchId}" cx="${f2(x)}" cy="${f2(y)}" r="11" fill="transparent"
            tabindex="0" role="button" aria-label="Track switch ${w2.switchId} — change where the rails lead"
            style="pointer-events:all;cursor:pointer"/>`;
    });
    this.layers.sw.innerHTML=sw; this.layers.hit.innerHTML=hit;
    Object.values(net.switches).forEach(w2=>{
      const g=this.layers.sw.querySelector(`[data-sw="${w2.switchId}"]`);
      this.swEls[w2.switchId]={ g, blades:[...g.querySelectorAll('.blade')],
        plate:g.querySelector('.plate'), lock:g.querySelector('.ring-lock'),
        app:g.querySelector('.ring-app'), tap:g.querySelector('.tap') };
      this.paintSwitch(w2);
    });
    this.layers.train.innerHTML=''; this.layers.fx.innerHTML='';
    this.refreshLive(net);
    this.listHalts(net, tokens);
  },

  /* the wide-screen legend, rebuilt whenever the line changes */
  listHalts(net, tokens){
    const host=$('haltsList'); if(!host) return;
    host.innerHTML = net.stations.map(sid=>{
      const tok=tokens[sid], id=IDBY[tok.base];
      const emblem=(i)=>`<svg viewBox="-11 -11 22 22" aria-hidden="true">${SYMBOLS[i.sym](i.s1,i.s2)}</svg>`;
      return `<div class="halt">${emblem(id)}${tok.sub?emblem(IDBY[tok.sub]):''}
        <span>${tokenName(tok)}</span></div>`;
    }).join('');
  },

  stationDetail(id,bx,by,hw,hh){
    const y=by+hh-.4; let s='';
    switch(id.detail){
      case 'hearts': for(let i=0;i<3;i++) s+=symbolSVG('heart',id.body,id.trim,.1,bx-hw+2.6+i*3.4,y+1.8); break;
      case 'ribbon': s+=`<path d="M${f2(bx-hw)} ${f2(by-hh+3.4)}q${f2(hw)} 4 ${f2(hw*2)} 0" fill="none" stroke="${id.body}" stroke-width="1.2"/>`
        +symbolSVG('bow',id.s1,id.s2,.13,bx,by-hh+5.6); break;
      case 'stars': for(let i=0;i<4;i++) s+=`<g class="twinkle" style="animation-delay:${i*.4}s">`+symbolSVG('star','#FFD75E','#FFF',.09,bx-hw+2+i*(hw*2-4)/3,y+1.9)+`</g>`; break;
      case 'crystal': s+=`<path d="M${f2(bx-hw+2)} ${f2(by-hh+3.2)}l${f2(hw-2)}-4.6 ${f2(hw-2)} 4.6" fill="none" stroke="#FFF" stroke-width=".8" opacity=".8"/>`
        +symbolSVG('diamond',id.s1,id.s2,.1,bx-hw+3,y+1.9)+symbolSVG('diamond',id.s1,id.s2,.1,bx+hw-3,y+1.9); break;
      case 'garden': for(let i=0;i<4;i++) s+=symbolSVG('flower',i%2?'#FFB6D0':'#FFD34A','#FFF',.11,bx-hw+2.4+i*(hw*2-4.8)/3,y+2); break;
      case 'dots': for(let i=0;i<3;i++) s+=symbolSVG('cherry',id.s1,id.s2,.09,bx-hw+3+i*4,y+2); break;
      case 'wings': s+=symbolSVG('butterfly',id.s1,id.s2,.12,bx-hw+3,y+1.9)+symbolSVG('butterfly',id.s1,id.s2,.12,bx+hw-3,y+1.9); break;
      case 'pearls': for(let i=0;i<5;i++) s+=`<circle cx="${f2(bx-hw+2+i*(hw*2-4)/4)}" cy="${f2(y+1.9)}" r="1.1" fill="#FFF" stroke="${id.s1}" stroke-width=".4"/>`; break;
      case 'gold': s+=`<rect x="${f2(bx-hw+2)}" y="${f2(y+1)}" width="${f2(hw*2-4)}" height="1.5" rx=".7" fill="var(--gold)" opacity=".7"/>`
        +symbolSVG('crown',id.s1,id.s2,.11,bx,y+4); break;
      default: for(let i=0;i<5;i++) s+=`<circle cx="${f2(bx-hw+2+i*(hw*2-4)/4)}" cy="${f2(y+1.9)}" r=".9" fill="${i%2?id.body:id.s2}"/>`;
    }
    return s;
  },

  /* the visible blade + knob always mirror switch.currentRoute */
  paintSwitch(sw){
    const els=this.swEls[sw.switchId]; if(!els) return;
    els.blades.forEach((b,i)=>b.setAttribute('opacity',
      i===sw.currentRoute?'1' : (i===sw.pending?'.42':'0')));
    const eid=sw.possibleRoutes[sw.currentRoute], e=this.net.edges[eid];
    const p=pointAt(e,Math.min(6,e.len*.5));
    els.plate.style.transform=`rotate(${f2(Math.atan2(p.y-sw.pos[1],p.x-sw.pos[0])*180/Math.PI)}deg)`;
    els.lock.setAttribute('opacity', sw.isLocked?'.9':'0');
    els.lock.setAttribute('stroke', sw.pending!==null?'var(--accent)':'var(--plum-soft)');
  },
  flashSwitch(sw){
    const els=this.swEls[sw.switchId]; if(!els) return;
    els.tap.classList.remove('tapflash'); void els.tap.getBoundingClientRect();
    els.tap.setAttribute('opacity','1'); els.tap.classList.add('tapflash');
  },
  shakeSwitch(sw){
    const els=this.swEls[sw.switchId]; if(!els) return;
    els.g.classList.remove('wig'); void els.g.getBoundingClientRect(); els.g.classList.add('wig');
  },
  approachRing(swId,color){
    const els=this.swEls[swId]; if(!els) return;
    if(els.lastRing===color) return; els.lastRing=color;
    if(color){ els.app.setAttribute('stroke',color); els.app.setAttribute('opacity','.8'); }
    else els.app.setAttribute('opacity','0');
  },

  /* every edge currently reachable from an entry through open switch routes */
  refreshLive(net){
    const live=new Set(), stack=net.entries.slice(), seen=new Set();
    while(stack.length){
      const id=stack.pop(); if(seen.has(id)) continue; seen.add(id);
      const nd=net.nodes[id]; if(nd.type==='station') continue;
      const outs = nd.type==='switch' ? [net.switches[id].possibleRoutes[net.switches[id].currentRoute]] : nd.out;
      outs.forEach(eid=>{ if(!eid) return; live.add(eid); stack.push(net.edges[eid].to); });
    }
    Object.values(net.edges).forEach(e=>{
      const g=this.edgeEls[e.id]; if(!g) return;
      const on=live.has(e.id);
      g.classList.toggle('dimmed',!on);
      g.querySelector('.live').setAttribute('opacity', on?'.8':'0');
    });
  },

  /* ---------- trains ---------- */
  trainMarkup(tok){
    /* Seen from above, like a toy on a rug: capsule body, roof medallion carrying
       the emblem, wheels peeking out, a little face on the front plate.
       Reads instantly at ~35px and rotates naturally along the rails. */
    const id=IDBY[tok.base], dark='#4A1D33';
    let g='';
    g+=`<ellipse cx="-1" cy="1.4" rx="9" ry="5" fill="${dark}" opacity=".12"/>`;
    g+=`<g class="wob">`;
    /* wheels peeking from under the running boards */
    [-5,2.2].forEach(cx=>{ [-1,1].forEach(sy=>{
      g+=`<rect x="${f2(cx-1.4)}" y="${f2(sy>0?3.6:-5.1)}" width="2.8" height="1.5" rx=".7" fill="#7B3B58"/>`; }); });
    /* body */
    g+=`<rect x="-8.4" y="-4.1" width="15.4" height="8.2" rx="3.6" fill="${id.body}" stroke="${dark}" stroke-opacity=".6" stroke-width=".5"/>`;
    /* roof panel */
    g+=`<rect x="-7.2" y="-3" width="12.4" height="6" rx="2.6" fill="${id.roof}" opacity=".92"/>`;
    g+=`<path d="M-7 -3.1h12.2M-7 3.1h12.2" stroke="${id.trim}" stroke-width=".5" opacity=".8" stroke-linecap="round"/>`;
    /* front plate, windscreen and face */
    g+=`<path d="M4.6-3.5h.6a3.5 3.5 0 0 1 0 7h-.6Z" fill="${id.trim}" opacity=".8"/>`;
    g+=`<path d="M4.7-3.4v6.8" stroke="${id.roof}" stroke-width=".45" opacity=".7"/>`;
    g+=`<g data-face><circle cx="5.4" cy="-1.4" r=".62" fill="${dark}"/><circle cx="5.4" cy="1.4" r=".62" fill="${dark}"/>
        <circle cx="5.55" cy="-1.56" r=".2" fill="#fff"/><circle cx="5.55" cy="1.24" r=".2" fill="#fff"/>
        <path d="M6.1-.5a1.1 1.1 0 0 0 0 1" stroke="${dark}" stroke-width=".4" fill="none" stroke-linecap="round"/></g>`;
    /* chimney + heart steam (moves aft when a second emblem needs the roof) */
    const cx0=tok.sub?-6.4:2.4;
    g+=`<circle cx="${cx0}" cy="0" r="1.15" fill="${id.roof}" stroke="${dark}" stroke-opacity=".35" stroke-width=".3"/>`;
    g+=`<g data-steam>${symbolSVG('heart','#FFFFFF','#FFF',.075,cx0,-.6,'class="puff" opacity=".8"')}
        ${symbolSVG('heart','#FFFFFF','#FFF',.055,cx0,.6,'class="puff" style="animation-delay:-.55s" opacity=".55"')}</g>`;
    /* tail lamp + ribbon detail */
    g+=`<circle cx="-7.4" cy="0" r=".8" fill="${id.trim}"/>`;
    g+=`</g>`;
    /* roof medallion: the identity, always upright */
    const mx=tok.sub?-3.2:-2.6, mr=tok.sub?2.35:2.6;
    g+=`<g data-badge transform="translate(${mx} 0)"><g data-badgein>
        <circle r="${mr}" fill="#FFFDFE" stroke="${id.roof}" stroke-width=".85"/>
        ${symbolSVG(id.sym,id.s1,id.s2,mr/12.1,0,0)}`;
    if(tok.sub){ const sd=IDBY[tok.sub];
      g+=`<circle cx="4.7" cy="0" r="2.05" fill="#FFFDFE" stroke="${sd.roof}" stroke-width=".8"/>`
        +symbolSVG(sd.sym,sd.s1,sd.s2,.175,4.7,0); }
    g+=`</g></g>`;
    return g;
  },
  addTrain(tr){
    const g=document.createElementNS(NS,'g');
    g.setAttribute('data-train',tr.trainId);
    g.innerHTML=this.trainMarkup(tr.identity);
    g.style.opacity='0'; g.style.transition='opacity .3s';
    this.layers.train.appendChild(g);
    requestAnimationFrame(()=>{ g.style.opacity='1' });
    this.trainEls[tr.trainId]={ g, badge:g.querySelector('[data-badgein]'), face:g.querySelector('[data-face]'),
      steam:g.querySelector('[data-steam]') };
  },
  moveTrain(tr,x,y,ang,scale){
    const el=this.trainEls[tr.trainId]; if(!el) return;
    el.g.setAttribute('transform',`translate(${f2(x)} ${f2(y)}) rotate(${f2(ang)}) scale(${scale||1})`);
    el.badge.setAttribute('transform',`rotate(${f2(-ang)})`);
  },
  trainFace(tr,kind){
    const el=this.trainEls[tr.trainId]; if(!el) return;
    const dark='#4A1D33';
    if(kind==='happy') el.face.innerHTML=`<path d="M4.9-1.7a1 1 0 0 1 1 .5M4.9 1.7a1 1 0 0 0 1-.5" stroke="${dark}" stroke-width=".45" fill="none" stroke-linecap="round"/>
      <path d="M6-.7a1.5 1.5 0 0 0 0 1.4" stroke="${dark}" stroke-width=".45" fill="none" stroke-linecap="round"/>
      <circle cx="4.9" cy="-2.4" r=".7" fill="#FF6FA5" opacity=".5"/><circle cx="4.9" cy="2.4" r=".7" fill="#FF6FA5" opacity=".5"/>`;
    if(kind==='dizzy') el.face.innerHTML=`<path d="M4.9-1.9l1 1M5.9-1.9l-1 1M4.9 .9l1 1M5.9 .9l-1 1" stroke="${dark}" stroke-width=".4" stroke-linecap="round"/>
      <path d="M6.3-.3h.1" stroke="${dark}" stroke-width=".5" stroke-linecap="round"/>`;
    if(el.steam) el.steam.style.display='none';
  },
  removeTrain(tr,mode){
    const el=this.trainEls[tr.trainId]; if(!el) return;
    const g=el.g;
    g.style.transition='opacity .34s ease, transform .34s ease';
    g.style.opacity='0';
    if(mode!=='silent'){ const cur=g.getAttribute('transform')||''; g.setAttribute('transform',cur+' scale(.5)'); }
    setTimeout(()=>{ g.remove() },380);
    delete this.trainEls[tr.trainId];
  },

  /* ---------- fx ---------- */
  burst(x,y,tok,n){
    if(reduced()){ this.ring(x,y,IDBY[tok.base].body); return }
    const id=IDBY[tok.base], syms=['heart','star',id.sym], frag=document.createDocumentFragment();
    for(let i=0;i<(n||9);i++){
      const a=(i/(n||9))*Math.PI*2+Math.random()*.6, d=4+Math.random()*7;
      const g=document.createElementNS(NS,'g');
      g.setAttribute('class','spark'); g.setAttribute('transform',`translate(${f2(x)} ${f2(y)})`);
      const c=i%3===0?id.body:(i%3===1?'#FFFFFF':id.trim);
      g.innerHTML=`<g style="--dx:${f2(Math.cos(a)*d)}px;--dy:${f2(Math.sin(a)*d-2)}px;--s:${f2(.5+Math.random()*.7)};--dur:${f2(.55+Math.random()*.4)}s">
        ${symbolSVG(syms[i%3],c,'#FFF',.14,0,0)}</g>`;
      frag.appendChild(g);
      setTimeout(()=>g.remove(),1100);
    }
    this.layers.fx.appendChild(frag);
    this.ring(x,y,id.body);
  },
  ring(x,y,color){
    const g=document.createElementNS(NS,'g');
    g.setAttribute('transform',`translate(${f2(x)} ${f2(y)})`);
    g.innerHTML=`<circle class="ring" r="5" fill="none" stroke="${color}" stroke-width="1.6" style="transform-box:fill-box;transform-origin:center"/>`;
    this.layers.fx.appendChild(g); setTimeout(()=>g.remove(),700);
  },
  popStation(sid){
    const el=this.stEls[sid]; if(!el) return;
    const b=el.querySelector(`[data-badge]`); if(!b) return;
    b.style.transition='transform .18s cubic-bezier(.3,1.7,.4,1)';
    b.style.transformBox='fill-box'; b.style.transformOrigin='center';
    b.style.transform='scale(1.22)';
    setTimeout(()=>{ b.style.transform='none' },180);
  },
  wiggleStation(sid){
    const el=this.stEls[sid]; if(!el) return;
    el.classList.remove('wig'); void el.getBoundingClientRect(); el.classList.add('wig');
  },
  floatScore(x,y,txt){
    const g=document.createElementNS(NS,'g');
    g.setAttribute('transform',`translate(${f2(x)} ${f2(y)})`);
    g.innerHTML=`<g class="spark"><g style="--dx:0px;--dy:-8px;--s:1.05;--dur:.95s">
      <text x="0" y="0" text-anchor="middle" style="font-family:var(--display);font-size:6px;font-weight:700;
        font-variant-numeric:tabular-nums" fill="var(--gold)" stroke="#FFFDFE" stroke-width=".9"
        paint-order="stroke">${txt}</text></g></g>`;
    this.layers.fx.appendChild(g); setTimeout(()=>g.remove(),1100);
  },
  oops(x,y){
    const g=document.createElementNS(NS,'g');
    g.setAttribute('transform',`translate(${f2(x)} ${f2(y-9)})`);
    g.innerHTML=`<g class="spark"><g style="--dx:0px;--dy:-7px;--s:1;--dur:1s">
      <rect x="-8" y="-3.4" width="16" height="6.8" rx="3.4" fill="var(--card)" stroke="var(--plum-soft)" stroke-width=".5"/>
      <text x="0" y="1.5" text-anchor="middle" style="font-family:var(--ui);font-size:4px;font-weight:900" fill="var(--plum)">Oops!</text>
      </g></g>`;
    this.layers.fx.appendChild(g); setTimeout(()=>g.remove(),1100);
  }
};

/* ============================== SCORING ==============================
   Documented formula
   -------------------
   correct arrival        : 100 x levelMultiplier
   levelMultiplier       : min(2.0, 1 + (level - 1) / 7)          (L1 1.00 · L5 1.57 · L8 2.00)
   planning bonus        : round(10 + 30 x planningRatio) x levelMultiplier, only when the
                           train actually needed at least one switch set for it.
   planningRatio         : average over the train's junctions of
                           (time the junction was already correct before the train committed)
                           / (time available since the train appeared)      -> 0..1
   streak bonus          : 5 -> +50 · 10 -> +150 · 20 -> +300 · every 10 after 20 -> +300
   wrong destination     : 0 points, streak resets, never a negative score.
   ============================================================================ */
const ScoringEngine = {
  mult(level){ return Math.min(2.0, 1 + (level-1)/7) },
  arrival(level, planningRatio, hadSwitches){
    const m=this.mult(level);
    const base=Math.round(100*m);
    const plan=hadSwitches?Math.round((10+30*planningRatio)*m):0;
    return {base, plan, total:base+plan, mult:m};
  },
  streakBonus(streak){
    if(streak===5) return 50;
    if(streak===10) return 150;
    if(streak>=20 && streak%10===0) return 300;
    return 0;
  }
};

/* ============================== DIFFICULTY ==============================
   Smooth, never jerks the map back to an easier one: it only nudges spacing
   and the concurrent-train ceiling, and can promote the next stage early. */
class DifficultyController{
  constructor(){ this.recent=[]; this.gapScale=1; this.extraActive=0; this.planning=[]; }
  note(ok, planning){
    this.recent.push(ok?1:0); if(this.recent.length>8) this.recent.shift();
    if(planning!=null){ this.planning.push(planning); if(this.planning.length>10) this.planning.shift(); }
    this.evaluate();
  }
  get acc(){ return this.recent.length? this.recent.reduce((a,b)=>a+b,0)/this.recent.length : 1 }
  get plan(){ return this.planning.length? this.planning.reduce((a,b)=>a+b,0)/this.planning.length : .5 }
  evaluate(){
    const misses=this.recent.slice(-5).filter(v=>v===0).length;
    if(misses>=2){ this.gapScale=Math.min(1.45,this.gapScale+.18); this.extraActive=Math.max(0,this.extraActive-1); }
    else if(this.recent.length>=5 && this.acc>=.98 && this.plan>=.55){
      this.gapScale=Math.max(.78,this.gapScale-.07);
      this.extraActive=Math.min(1,this.extraActive+1); }
    else { this.gapScale=lerp(this.gapScale,1,.25); }
  }
  wantsPromotion(deliveredInStage){ return deliveredInStage>=5 && this.acc>=.99 }
  stretch(){ const m=this.recent.slice(-5).filter(v=>v===0).length; return m>=2?1.22:(this.acc>=.99?.82:1) }
}

/* ============================== RECORDER ============================== */
class SessionRecorder{
  constructor(seed){
    this.sessionId='PX-'+seed.toString(36).toUpperCase()+'-'+Math.floor(performance.now()).toString(36);
    this.seed=seed; this.trains=[]; this.switchActions=[]; this.maxConcurrent=0;
  }
  train(rec){ this.trains.push(rec) }
  switchAction(rec){ this.switchActions.push(rec) }
  concurrent(n){ if(n>this.maxConcurrent) this.maxConcurrent=n }
  metrics(){
    const done=this.trains.filter(t=>t.status==='ARRIVED_CORRECT'||t.status==='ARRIVED_WRONG');
    const good=done.filter(t=>t.status==='ARRIVED_CORRECT');
    const planned=good.filter(t=>t.requiredSwitches.length>0 && t.planningScore!=null);
    const acted=this.switchActions.filter(a=>a.wasNeeded!==null);
    const useful=acted.filter(a=>a.wasNeeded===true).length;
    return {
      sessionId:this.sessionId, seed:this.seed,
      delivered:good.length, attempted:done.length,
      accuracy: done.length? good.length/done.length : 0,
      planning: planned.length? planned.reduce((a,t)=>a+t.planningScore,0)/planned.length : 0,
      switchEfficiency: acted.length? useful/acted.length : 1,
      switchActions:this.switchActions.length,
      reversals:this.switchActions.filter(a=>a.reversedLater).length,
      maxConcurrent:this.maxConcurrent,
      avgDelivery: good.length? good.reduce((a,t)=>a+t.deliveryDuration,0)/good.length : 0
    };
  }
}

/* ============================== GAME ENGINE ============================== */
const STAGES=[
 /* Speed rises gently to level 4 and then eases back: from level 5 on, the maps
    get wider and the trains get calmer, never the other way round. */
 {net:'n1', gap:[3.1,3.9],max:2,speed:17,  dur:14},
 {net:'n2', gap:[2.9,3.7],max:2,speed:17.4,dur:17},
 {net:'n3', gap:[2.6,3.4],max:2,speed:17.9,dur:17},
 {net:'n4', gap:[1.9,2.5],max:3,speed:18.4,dur:18},
 {net:'n5', gap:[2.0,2.6],max:3,speed:17.9,dur:18},
 {net:'n6a',gap:[2.8,3.4],max:3,speed:17.5,dur:19},
 {net:'n6', gap:[3.0,3.8],max:3,speed:17.2,dur:19},
 /* Level 8 is the last one. It has no time limit of its own: the rest of the
    run happens here, and the difficulty controller tightens it a little for a
    player who is coping (down to a 0.78x release gap and one extra train). */
 {net:'n7', gap:[2.5,3.1],max:3,speed:16.9,dur:999}
];
/* Two-emblem destinations (a halt marked HEART + STAR, told apart from HEART + BOW)
   are implemented and tested, but no shipped level turns them on. Add `dual:true`
   to a stage row to bring them in. */
const SESSION_LENGTH = 180;      // seconds of actual play
const DECISION_DIST  = 8.0;      // junction decision threshold (units before the node)
const CLEAR_DIST     = 4.0;      // how far past a switch a train must be to release the lock
const MIN_GAP        = 26;       // automatic safe spacing, no collisions in this mode
const STOP_GAP       = 21;       // a following train holds station at this distance
const BUSY_HOLD      = 24;       // how far short of an occupied junction a train waits
const HOLD_DIST      = 13;       // tutorial only: trains wait politely at a wrong junction

const Engine = {
  state:'INTRO', mode:'game', net:null, tokens:{}, stageIdx:0, level:1,
  trains:[], nextId:1, t:0, sessionT:0, spawnIn:2, stageT:0,
  score:0, streak:0, bestStreak:0, delivered:0, attempted:0, deliveredInStage:0,
  rng:null, seed:0, diff:null, rec:null, pendingStage:null, drainT:0,
  lastRaf:0, running:false, tutorial:null, listenersBound:false,

  /* ---------- lifecycle ---------- */
  start(mode, seed){
    this.mode=mode;
    this.seed=seed || (Date.now()%1000000);
    this.rng=makeRng(this.seed);
    this.diff=new DifficultyController();
    this.rec=new SessionRecorder(this.seed);
    this.trains=[]; this.nextId=1; this.t=0; this.sessionT=0; this.stageT=0;
    this.score=0; this.streak=0; this.bestStreak=0; this.delivered=0; this.attempted=0;
    this.deliveredInStage=0; this.pendingStage=null; this.swapT=undefined; this.endT=0;
    this._recent=[];   /* destination history: cleared so a seed replays exactly */
    this.stageIdx = mode==='tutorial' ? 0 : 0;
    this.level = 1;
    this.applyStage(this.stageIdx, mode==='tutorial');
    this.spawnIn = mode==='tutorial' ? .8 : 1.4;
    UI.syncHud(); UI.streak(0);
    this.state = mode==='tutorial' ? 'TUTORIAL' : 'READY';
    if(mode==='tutorial'){ Tutorial.begin() } else { UI.readyGo() }
    this.startLoop();
  },

  applyStage(i, tutorialMap){
    const st=STAGES[i]; const net=NETWORKS[tutorialMap?'n1':st.net];
    this.net=net; this.stage=st;
    this.tokens=this.assignTokens(net, i, tutorialMap);
    Object.values(net.switches).forEach(sw=>{
      sw.currentRoute=0; sw.isLocked=false; sw.pending=null; sw.lockHolders.clear();
      sw.lastChange=this.t-6; sw.lastTap=-9; sw.taps=0;
    });
    if(tutorialMap){ net.switches.S1.currentRoute = 1; }
    Renderer.buildWorld(net, this.tokens);
    this.bindTaps();
  },

  assignTokens(net, stageIdx, tutorialMap, forceDual){
    const tok={};
    if(tutorialMap){ tok.B1={base:'bow'}; tok.B3={base:'heart'}; return tok }
    const r=makeRng((this.seed*2654435761 ^ (stageIdx+1)*40503)>>>0);
    const pool=IDENTITIES.map(i=>i.id);
    for(let i=pool.length-1;i>0;i--){ const j=r.int(i+1); const t=pool[i];pool[i]=pool[j];pool[j]=t }
    const n=net.stations.length;
    const dual = forceDual!==undefined ? forceDual : STAGES[stageIdx].dual;
    if(dual && n>=3){
      /* Interference: two halts share an emblem and are told apart by the second one.
         The shared emblem and both markers are drawn from the strongly coloured
         identities, so the pair never becomes two pale smudges. */
      const soft={pearl:1,bow:1};
      const strong=pool.filter(id=>!soft[id]), rest=pool.filter(id=>soft[id]);
      const ordered=strong.concat(rest);
      pool.length=0; ordered.forEach(id=>pool.push(id));
      const shared=pool[0], a=pool[1], b=pool[2];
      net.stations.forEach((sid,k)=>{
        if(k===0) tok[sid]={base:shared, sub:a};
        else if(k===1) tok[sid]={base:shared, sub:b};
        else tok[sid]={base:pool[2+k]};
      });
    } else {
      net.stations.forEach((sid,k)=>{ tok[sid]={base:pool[k]} });
    }
    return tok;
  },

  bindTaps(){
    Renderer.layers.hit.querySelectorAll('[data-hit]').forEach(el=>{
      const id=el.getAttribute('data-hit');
      el.addEventListener('pointerdown', ev=>{ ev.preventDefault(); this.tapSwitch(id) });
      el.addEventListener('keydown', ev=>{
        if(ev.key===' '||ev.key==='Enter'||ev.key==='Spacebar'){ ev.preventDefault(); this.tapSwitch(id) }
      });
    });
  },

  /* ---------- switch controller ---------- */
  tapSwitch(swId){
    if(this.state!=='PLAYING' && this.state!=='TUTORIAL' && this.state!=='LEVEL_TRANSITION') return;
    const sw=this.net.switches[swId]; if(!sw) return;
    if(this.t - sw.lastTap < .11) return;                  // swallow accidental double taps
    sw.lastTap=this.t;
    if(sw.isLocked){
      /* a train is on the points: remember the instruction and throw them the
         moment it clears, so a tap is never wasted and a follower is never
         dragged to the wrong platform */
      const from = sw.pending===null ? sw.currentRoute : sw.pending;
      sw.pending = (from+1)%sw.possibleRoutes.length;
      if(sw.pending===sw.currentRoute) sw.pending=null;
      Renderer.paintSwitch(sw); Sfx.locked();
      return;
    }
    const prev=sw.currentRoute;
    sw.currentRoute=(prev+1)%sw.possibleRoutes.length;
    sw.lastChange=this.t; sw.taps++;
    Renderer.paintSwitch(sw); Renderer.refreshLive(this.net); Renderer.flashSwitch(sw); Sfx.click();

    /* --- was this action needed? (switch-efficiency metric) --- */
    const waiting=this.trains
      .filter(t=>t.status==='MOVING'&&t.reqMap&&t.reqMap[swId]!==undefined&&!t.committedAt.has(swId))
      .sort((a,b)=>a.spawnTime-b.spawnTime);
    let needed=null, nearest=null;
    if(waiting.length){ needed = waiting[0].reqMap[swId]===sw.currentRoute; nearest=waiting[0].trainId }
    const action={ switchId:swId, prev, next:sw.currentRoute, t:f2(this.t),
      approaching:waiting.length, nearestTrain:nearest, wasNeeded:needed, reversedLater:false, level:this.level };
    /* a flip straight back with nothing gained counts as churn */
    const last=this.rec.switchActions[this.rec.switchActions.length-1];
    if(last && last.switchId===swId && last.prev===sw.currentRoute && this.t-last.t<1.6) last.reversedLater=true;
    this.rec.switchAction(action);
    if(this.mode==='tutorial') Tutorial.onTap(swId);
  },

  /* ---------- spawner ---------- */
  spawnTrain(forced){
    const net=this.net;
    let entry;
    if(forced) entry=forced.entry;
    else{
      const free=net.entries.filter(e=>!this.trains.some(t=>t.edgeId===net.nodes[e].out[0]&&t.s<MIN_GAP));
      const pool=free.length?free:net.entries;
      entry=pool[this.rng.int(pool.length)];
    }
    /* fairness: only destinations this entry can actually reach */
    const options=net.stations.filter(s=>net.graph.canReach(entry,s));
    if(!options.length) return null;
    let dest;
    if(forced&&forced.dest){ dest=forced.dest }
    else{
      const recent=this._recent||(this._recent=[]);
      const weights=options.map(s=>{
        let w=1;
        if(recent[recent.length-1]===s) w*=.08;
        if(recent.slice(-3).includes(s)) w*=.42;
        if(recent.slice(-4,-2).includes(s)) w*=.7;   // discourages A-B-A-B rhythms
        return w;
      });
      let sum=weights.reduce((a,b)=>a+b,0), pick=this.rng()*sum;
      dest=options[options.length-1];
      for(let i=0;i<options.length;i++){ pick-=weights[i]; if(pick<=0){ dest=options[i]; break } }
      recent.push(dest); if(recent.length>6) recent.shift();
    }
    const route=net.graph.route(entry,dest);
    if(!route) return null;                                   // never generate impossible tasks
    const edgeId=net.nodes[entry].out[0];
    const req=net.graph.requiredSwitches(entry,dest)||[];
    const reqMap={}; req.forEach(r=>reqMap[r.switchId]=r.route);
    const tr={
      trainId:this.nextId++, identity:this.tokens[dest], destStationId:dest, entryPoint:entry,
      edgeId, s:0, progress:0, speed:(forced&&forced.speed)||this.stage.speed,
      spawnTime:this.t, status:'SPAWNING', committedNext:null, committedAt:new Set(),
      lockedSwitch:null, requiredSwitches:req.slice(), reqMap, routeHistory:[edgeId],
      planning:[], wrongTurns:0, switchTouches:0, activeAtSpawn:this.trains.length, level:this.level,
      routeComplexity:req.length, held:false
    };
    this.trains.push(tr);
    Renderer.addTrain(tr);
    tr.status='MOVING';
    this.rec.concurrent(this.trains.length);
    Sfx.pop();
    return tr;
  },

  entryClear(){
    /* at least one depot mouth has room for another train */
    return this.net.entries.some(e=>{
      const eid=this.net.nodes[e].out[0];
      return !this.trains.some(t=>t.edgeId===eid && t.s<MIN_GAP);
    });
  },

  /* ---------- train controller ---------- */
  commit(tr){
    const net=this.net, edge=net.edges[tr.edgeId], node=net.nodes[edge.to];
    if(node.type==='station'){ tr.committedNext='STATION'; return }
    let chosen;
    if(node.type==='switch'){
      const sw=net.switches[node.id];
      chosen=sw.possibleRoutes[sw.currentRoute];
      /* planning-ahead metric: how early was this junction already correct? */
      const window=Math.max(.35, this.t-tr.spawnTime);
      const early=Math.max(0, this.t - Math.max(sw.lastChange, tr.spawnTime));
      const ok=net.graph.canReach(net.edges[chosen].to, tr.destStationId);
      if(ok) tr.planning.push(clamp(early/window,0,1)); else tr.wrongTurns++;
      /* lock the junction while the train is physically on it */
      sw.lockHolders.add(tr.trainId); sw.isLocked=true; Renderer.paintSwitch(sw);
      tr.lockedSwitch=node.id; tr.committedAt.add(node.id);
      tr.status='ENTERING_SWITCH';
    } else {
      chosen=node.out[0];
    }
    tr.committedNext=chosen;
  },
  release(tr){
    if(!tr.lockedSwitch) return;
    const sw=this.net.switches[tr.lockedSwitch];
    if(sw){ sw.lockHolders.delete(tr.trainId);
      if(!sw.lockHolders.size){
        sw.isLocked=false;
        if(sw.pending!==null){          /* honour the instruction given while it was busy */
          sw.currentRoute=sw.pending; sw.pending=null; sw.lastChange=this.t; sw.taps++;
          Renderer.refreshLive(this.net); Renderer.flashSwitch(sw); Sfx.click();
        }
        Renderer.paintSwitch(sw);
      } }
    tr.lockedSwitch=null;
  },
  gapAhead(tr){
    /* automatic safe spacing: trains queue politely, they never crash */
    const net=this.net, myEdge=net.edges[tr.edgeId], myDist=myEdge.len-tr.s;
    let best=Infinity;
    for(let i=0;i<this.trains.length;i++){
      const o=this.trains[i]; if(o===tr||o.status.startsWith('ARRIVED')) continue;
      if(o.edgeId===tr.edgeId){ if(o.s>tr.s) best=Math.min(best,o.s-tr.s); continue }
      const oEdge=net.edges[o.edgeId];
      if(tr.committedNext ? tr.committedNext===o.edgeId : oEdge.from===myEdge.to)
        best=Math.min(best, myDist+o.s);      /* someone just ahead, over the junction */
      else if(oEdge.to===myEdge.to && myDist<40){
        /* Both are closing on the same junction. The one behind yields, and yields
           far enough back that once the junction frees up it still has time to be
           re-pointed — otherwise it would inherit the leader's route. */
        const od=oEdge.len-o.s;
        if(od<myDist || (od===myDist && o.trainId<tr.trainId)){
          best=Math.min(best, myDist-od);
          if(net.nodes[myEdge.to].type==='switch') best=Math.min(best, myDist-BUSY_HOLD+STOP_GAP);
        }
      }
    }
    return best;
  },
  arrive(tr){
    const net=this.net, sid=net.edges[tr.edgeId].to, tok=this.tokens[sid];
    const p=slotPos(sid);
    const correct=tokenSame(tr.identity,tok);
    const planning = tr.planning.length? tr.planning.reduce((a,b)=>a+b,0)/tr.planning.length : null;
    tr.status = correct?'ARRIVED_CORRECT':'ARRIVED_WRONG';
    this.attempted++;
    let award=0, streakBonus=0;
    if(correct){
      this.delivered++; this.deliveredInStage++; this.streak++;
      this.bestStreak=Math.max(this.bestStreak,this.streak);
      const sc=ScoringEngine.arrival(this.level, planning==null?0:planning, tr.requiredSwitches.length>0);
      streakBonus=ScoringEngine.streakBonus(this.streak);
      award=sc.total+streakBonus;
      this.score+=award;
      Renderer.trainFace(tr,'happy'); Renderer.burst(p[0],p[1]-4,tok,10); Renderer.popStation(sid);
      Renderer.floatScore(p[0],p[1]-7,'+'+award);
      if(streakBonus){ Sfx.rich(); UI.milestone(this.streak) } else Sfx.chime();
      UI.streak(this.streak);
    } else {
      this.streak=0;
      Renderer.trainFace(tr,'dizzy'); Renderer.wiggleStation(sid); Renderer.oops(p[0],p[1]);
      Sfx.oops(); UI.streak(0);
    }
    if(this.mode!=='tutorial'){
      this.diff.note(correct, planning);
      this.rec.train({
        sessionId:this.rec.sessionId, trainId:tr.trainId, identity:tokenKey(tr.identity),
        destination:tr.destStationId, spawnTime:f2(tr.spawnTime), entryPoint:tr.entryPoint,
        activeAtSpawn:tr.activeAtSpawn, level:tr.level, routeComplexity:tr.routeComplexity,
        requiredSwitches:tr.requiredSwitches, switchTouches:tr.switchTouches,
        arrivedAt:sid, status:tr.status, planningScore:planning,
        deliveryDuration:f2(this.t-tr.spawnTime), streakAfter:this.streak, scoreAwarded:award
      });
    }
    UI.syncHud(award>0);
    if(this.mode==='tutorial') Tutorial.onArrive(tr,correct);
    this.release(tr);
    Renderer.removeTrain(tr);
    tr.dead=0.06;
  },

  update(dt){
    const net=this.net;
    this.t+=dt;
    if(this.state==='PLAYING'||this.state==='LEVEL_TRANSITION'){ this.sessionT+=dt; this.stageT+=dt }

    /* ---- trains ---- */
    for(let i=this.trains.length-1;i>=0;i--){
      const tr=this.trains[i];
      if(tr.dead!==undefined){ tr.dead-=dt;
        if(tr.dead<=0){ tr.status='REMOVED'; this.trains.splice(i,1) } continue }
      if(tr.status.startsWith('ARRIVED')||tr.status==='REMOVED') continue;
      const edge=net.edges[tr.edgeId];
      const toNode=net.nodes[edge.to];
      const distToNode=edge.len-tr.s;

      /* decision threshold: read the switch exactly once, then it is fixed */
      if(!tr.committedNext && distToNode<=DECISION_DIST) this.commit(tr);

      let v=tr.speed;
      let gap=this.gapAhead(tr);
      if(!tr.committedNext && toNode.type==='switch'){
        const sw=net.switches[toNode.id];
        if(sw.isLocked && !sw.lockHolders.has(tr.trainId))
          gap=Math.min(gap, distToNode-BUSY_HOLD+STOP_GAP);   /* hold well short, then decide */
      }
      if(gap<MIN_GAP) v*=clamp((gap-STOP_GAP)/(MIN_GAP-STOP_GAP),0,1);
      if(this.mode==='tutorial' && !tr.committedNext && toNode.type==='switch' && distToNode<HOLD_DIST){
        const sw=net.switches[toNode.id];
        const ok=net.graph.canReach(net.edges[sw.possibleRoutes[sw.currentRoute]].to, tr.destStationId);
        if(!ok){ v=0; tr.held=true } else tr.held=false;
      }
      tr.s+=v*dt;

      if(tr.lockedSwitch && tr.s>CLEAR_DIST && tr.routeHistory[tr.routeHistory.length-1]===tr.edgeId
         && net.edges[tr.edgeId].from===tr.lockedSwitch) this.release(tr);

      if(tr.s>=edge.len){
        if(toNode.type==='station'){ this.arrive(tr); continue }
        const nextId=tr.committedNext||toNode.out[0];
        tr.s-=edge.len; tr.edgeId=nextId; tr.committedNext=null;
        tr.routeHistory.push(nextId);
        tr.status = net.nodes[net.edges[nextId].to].type==='station' ? 'APPROACHING_STATION'
                  : (tr.lockedSwitch?'MOVING_THROUGH_SWITCH':'MOVING');
        /* keep the plan honest even if the player routed it a new way */
        const rq=net.graph.requiredSwitches(net.edges[nextId].to, tr.destStationId);
        tr.reqMap={}; (rq||[]).forEach(r=>tr.reqMap[r.switchId]=r.route);
        if(tr.status!=='MOVING_THROUGH_SWITCH'&&tr.status!=='APPROACHING_STATION') tr.status='MOVING';
      }
      const e2=net.edges[tr.edgeId], p=pointAt(e2,tr.s);
      tr.progress=tr.s/e2.len;
      Renderer.moveTrain(tr,p.x,p.y,p.ang);
    }

    /* ---- which junction wants attention: identity halo on the nearest claim ---- */
    if(this.state==='PLAYING'||this.state==='TUTORIAL'){
      const claim={};
      this.trains.forEach(tr=>{
        if(tr.status.startsWith('ARRIVED')) return;
        const e=net.edges[tr.edgeId], nd=net.nodes[e.to];
        if(nd.type!=='switch') return;
        const d=e.len-tr.s; if(d>34) return;
        if(!claim[nd.id]||d<claim[nd.id].d) claim[nd.id]={d,tr};
      });
      Object.keys(net.switches).forEach(id=>{
        const c=claim[id];
        Renderer.approachRing(id, c?IDBY[c.tr.identity.base].body:null);
      });
    }

    /* ---- spawning ---- */
    if(this.state==='PLAYING'){
      const cap=this.stage.max+this.diff.extraActive;
      this.spawnIn-=dt;
      if(this.spawnIn<=0){
        if(this.trains.length<cap && this.entryClear()){
          this.spawnTrain();
          const g=this.stage.gap;
          this.spawnIn=this.rng.range(g[0],g[1])*this.diff.gapScale;
        } else this.spawnIn=.35;
      }
      /* ---- stage progression ---- */
      const dur=this.stage.dur*this.diff.stretch();
      if((this.stageT>dur || this.diff.wantsPromotion(this.deliveredInStage)) && this.stageIdx<STAGES.length-1){
        this.beginStageChange();
      }
    }
    if((this.state==='PLAYING'||this.state==='LEVEL_TRANSITION') && this.sessionT>=SESSION_LENGTH) this.finish();

    /* ---- deferred map swap: let the last trains get home first ---- */
    if(this.state==='LEVEL_TRANSITION'){
      if(this.swapT!==undefined){ this.swapT-=dt; if(this.swapT<=0) this.finishSwap() }
      else { this.drainT+=dt; if(!this.trains.length || this.drainT>6.5) this.commitStageChange() }
    }
    if(this.state==='SESSION_COMPLETE'){ this.endT-=dt;
      if(this.endT<=0){ this.state='RESULTS'; UI.showResults() } }
  },

  beginStageChange(){
    this.stageIdx++; this.level=this.stageIdx+1; this.stageT=0; this.deliveredInStage=0;
    const next=STAGES[this.stageIdx];
    UI.syncHud();
    const prev=STAGES[this.stageIdx-1]||{};
    if(NETWORKS[next.net].id===this.net.id && !!next.dual===!!prev.dual){
      this.stage=next; UI.banner(this.level, NETWORKS[next.net].label);
    } else {
      this.state='LEVEL_TRANSITION'; this.drainT=0; this.pendingStage=this.stageIdx;
      UI.banner(this.level, NETWORKS[next.net].label);
    }
  },
  commitStageChange(){
    if(this.swapT!==undefined) return;
    this.trains.forEach(tr=>{ this.release(tr); Renderer.removeTrain(tr,'silent'); tr.status='REMOVED' });
    this.trains=[];
    $('stage').classList.add('swapping');
    this.swapT=0.3;
  },
  finishSwap(){
    const stage=STAGES[this.pendingStage];
    this.stage=stage; this.applyStage(this.pendingStage,false);
    $('stage').classList.remove('swapping');
    this.pendingStage=null; this.swapT=undefined; this.state='PLAYING'; this.spawnIn=.7;
  },

  finish(){
    if(this.state==='SESSION_COMPLETE'||this.state==='RESULTS') return;
    this.state='SESSION_COMPLETE'; this.endT=.55; this.swapT=undefined; this.pendingStage=null;
    $('stage').classList.remove('swapping');
    this.trains.forEach(tr=>{ this.release(tr); Renderer.removeTrain(tr,'silent'); tr.status='REMOVED' });
    this.trains=[];
  },

  pause(){ if(this.state==='PLAYING'||this.state==='TUTORIAL'||this.state==='LEVEL_TRANSITION'||this.state==='READY'){
    this._resume=this.state; this.state='PAUSED'; UI.showPause() } },
  resume(){
    if(this.state!=='PAUSED') return;
    /* the ready beat is driven by a timer that has already fired, so resume into play */
    this.state = (this._resume==='READY'||!this._resume) ? 'PLAYING' : this._resume;
    if(this._resume==='READY') this.spawnIn=.4;
    UI.hideOverlay(); this.lastRaf=performance.now();
  },

  startLoop(){
    /* exactly one animation loop, ever: restarting a run used to leave the old
       one running, which piled up frame work with every replay */
    if(this._raf) cancelAnimationFrame(this._raf);
    this._raf=null;
    this.loop(performance.now(), true);
  },
  loop(now, first){
    if(first){ this.lastRaf=now; this.running=true }
    if(!this.running){ this._raf=null; return }
    let dt=(now-this.lastRaf)/1000; this.lastRaf=now;
    if(dt>0.05) dt=0.05;                       /* long tab-switch never teleports a train */
    if(this.state!=='PAUSED'&&this.state!=='INTRO'&&this.state!=='RESULTS'){
      this.update(dt);
      if(this.mode==='tutorial') Tutorial.update(dt);
      UI.tick();
    }
    this._raf=requestAnimationFrame(t=>this.loop(t));
  },
  stop(){ this.running=false }
};

/* ============================== TUTORIAL ==============================
   ~25 seconds, interactive, forgiving: a train politely waits at a junction
   that is pointed the wrong way instead of failing the newcomer. */
const Tutorial = {
  step:0, t:0, ringT:0, active:null, target:null,
  begin(){ this.step=0; this.t=0; this.ringT=0; this.active=null;
    UI.coach('', false); UI.skip(true); },
  spawn(dest,label){
    this.active=Engine.spawnTrain({entry:'E1',dest,speed:17.5});
    this.target=dest;
  },
  update(dt){
    this.t+=dt; this.ringT-=dt;
    if(this.step===0 && this.t>.5){
      this.spawn('B1');
      UI.coach('This little <b>Bow</b> train is looking for <b>Bow Station</b>.');
      this.step=1; this.t=0;
    }
    else if((this.step===1||this.step===2) && this.routeOk()){
      /* the player got there on their own - never keep nagging */
      UI.coach('Lovely, the track moved. Off it goes.'); this.step=3;
    }
    else if(this.step===1 && this.t>2.4){
      UI.coach('The rails point the wrong way. <b>Tap the switch</b> to send it home.');
      this.step=2; this.t=0;
    }
    else if(this.step===2){
      if(this.ringT<=0){ this.ringT=.95;
        const sw=Engine.net.switches.S1;
        Renderer.ring(sw.pos[0],sw.pos[1],'var(--accent)');
        const p=slotPos('B1'); Renderer.ring(p[0],p[1],IDBY.bow.body);
      }
    }
    else if(this.step===4 && this.t>1.1){
      this.spawn('B3');
      UI.coach('Now a <b>Heart</b> train. Switch it over <b>before</b> it reaches the junction.');
      this.step=5; this.t=0;
    }
    else if((this.step===5||this.step===55) && this.routeOk()){
      UI.coach('Beautifully early. That is the whole game.'); this.step=6;
    }
    else if(this.step===5){
      if(this.ringT<=0){ this.ringT=1.1;
        const p=slotPos('B3'); Renderer.ring(p[0],p[1],IDBY.heart.body); }
    }
    else if(this.step===7 && this.t>1.9){ this.finish() }
  },
  routeOk(){
    const t=this.active;
    if(!t || t.status.startsWith('ARRIVED') || t.dead!==undefined) return false;
    const sw=Engine.net.switches.S1;
    return Engine.net.graph.canReach(Engine.net.edges[sw.possibleRoutes[sw.currentRoute]].to, t.destStationId);
  },
  onTap(){ /* the per-frame check above owns the messaging, so a tap at any moment lands well */ },
  onArrive(tr,correct){
    if(this.step<=3){ UI.coach('One home. <b>+100</b>'); this.step=4; this.t=0 }
    else { UI.coach('More trains will run at once. Watch them all, and switch <b>early</b>.');
      this.step=7; this.t=0 }
  },
  finish(){
    if(this.step===99) return; this.step=99;
    UI.coach('',false); UI.skip(false);
    const p=Store.get(); p.seenTutorial=true; Store.save(p);
    Engine.start('game');
  }
};



return { Engine, Tutorial, Renderer, NETWORKS, IDENTITIES, IDBY, SYMBOLS, symbolSVG, STAGES, SESSION_LENGTH, ScoringEngine, tokenName };
}

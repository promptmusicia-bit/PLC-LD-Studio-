/* PLC LD Studio v0.3.0 — educational PLC scan engine */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const TYPES={
NO:["Contacto NO","contact-no.png","Fecha quando o endereço está em 1."],NC:["Contacto NC","contact-nc.png","Fecha quando o endereço está em 0."],
COIL:["Bobina de saída","coil.png","Escreve o resultado lógico numa saída Q."],MCOIL:["Bobina de memória","relay.png","Guarda o resultado numa memória M."],
TON:["Temporizador TON","timer.png","Atraso à ligação: Q activa após PT."],TOF:["Temporizador TOF","timer.png","Atraso à desligação: Q mantém-se durante PT."],TP:["Temporizador TP","timer.png","Pulso temporizado de duração PT."],
CTU:["Contador CTU","timer.png","Incrementa no flanco ascendente até PV."],CTD:["Contador CTD","timer.png","Decrementa no flanco ascendente até zero."],CTUD:["Contador CTUD","timer.png","Contagem crescente/decrescente simplificada."],
CMP:["Comparador","relay.png","Compara dois valores numéricos."],ADD:["Soma ADD","relay.png","Soma dois valores numéricos."]
};
const svgSym={NO:'<path d="M5 25H25 M25 8V42 M55 8V42 M55 25H75"/>',NC:'<path d="M5 25H25 M25 8V42 M55 8V42 M25 8L55 42 M55 25H75"/>',COIL:'<path d="M25 7C5 7 5 43 25 43 M55 7C75 7 75 43 55 43"/>',MCOIL:'<rect x="22" y="7" width="36" height="36" rx="8"/><text x="40" y="29" fill="currentColor" stroke="none" text-anchor="middle" font-size="15">M</text>',TON:'<circle cx="40" cy="25" r="18"/><path d="M40 12V25L51 31"/>',TOF:'<circle cx="40" cy="25" r="18"/><path d="M40 12V25L51 31"/>',TP:'<circle cx="40" cy="25" r="18"/><path d="M40 12V25L51 31"/>',CTU:'<rect x="14" y="8" width="52" height="34" rx="5"/><text x="40" y="29" fill="currentColor" stroke="none" text-anchor="middle" font-size="12">CTU</text>',CTD:'<rect x="14" y="8" width="52" height="34" rx="5"/><text x="40" y="29" fill="currentColor" stroke="none" text-anchor="middle" font-size="12">CTD</text>',CTUD:'<rect x="10" y="8" width="60" height="34" rx="5"/><text x="40" y="29" fill="currentColor" stroke="none" text-anchor="middle" font-size="11">CTUD</text>',CMP:'<rect x="13" y="8" width="54" height="34" rx="4"/><text x="40" y="29" fill="currentColor" stroke="none" text-anchor="middle" font-size="12">CMP</text>',ADD:'<rect x="13" y="8" width="54" height="34" rx="4"/><text x="40" y="29" fill="currentColor" stroke="none" text-anchor="middle" font-size="15">+</text>'};
let uid=()=>Date.now()+Math.floor(Math.random()*1e6),nextId=1;
const part=(type,address,label)=>({id:nextId++,type,address,label,preset:2000,pv:5});
let project={name:"Motor START / STOP",rungs:[{id:1,branches:[[part("NO","I0.1","STOP OK"),part("NO","I0.0","START")],[part("NO","I0.1","STOP OK"),part("NO","Q0.0","RETENÇÃO")]],coil:part("COIL","Q0.0","KM1")}]};
let selected=null,selectedRung=1,selectedBranch=0,zoom=100,running=false,raf=0,last=0,cycles=0,scanMs=0;
let vars={"I0.0":false,"I0.1":true,"I0.2":false,"I0.3":false,"Q0.0":false,"Q0.1":false,"M0.0":false},timers={},counters={},prev={},history=[],future=[];
const clone=x=>JSON.parse(JSON.stringify(x));
function saveHistory(){history.push(clone(project));if(history.length>50)history.shift();future=[]}
function setMsg(s){$("#editorMsg").textContent=s}
function addressValue(a){if(a in vars)return !!vars[a];if(a in timers)return !!timers[a].q;if(a in counters)return !!counters[a].q;return false}
function cleanModel(){let m=clone(project);m.rungs.forEach(r=>{r.branches.flat().forEach(p=>{delete p.live});if(r.coil)delete r.coil.live});return m}
function drawPart(p,live){let mode=$("#viewMode").value,desc=TYPES[p.type],sym=`<svg viewBox="0 0 80 50">${svgSym[p.type]||""}</svg>`,img=`<img src="assets/components/${desc[1]}" alt="${desc[0]}">`;let v=mode==="png"?img:mode==="mixed"?sym+img:sym;return `<div class="part ${selected===p.id?"selected":""} ${live?"live":""}" data-id="${p.id}" title="${desc[0]}"><div>${v}</div><span class="addr">${p.address}</span><span class="partlabel">${p.label||desc[0]}</span></div>`}
function render(){
 $("#projectName").value=project.name||"Projecto sem nome";
 let html="";
 project.rungs.forEach((r,ri)=>{
  let branchCount=r.branches.length,slots=Math.max(2,...r.branches.map(b=>b.length+1));
  html+=`<div class="rung" data-rung="${r.id}" style="--slots:${slots}"><div class="rungtitle">RUNG ${String(ri+1).padStart(3,"0")} <button class="mini" data-delrung="${r.id}">×</button></div>`;
  for(let bi=0;bi<branchCount;bi++){
   let b=r.branches[bi];html+=`<div class="branchline" style="top:${42+bi*0}px"></div>`;
   for(let si=0;si<slots-1;si++){let p=b[si];html+=`<div class="slot" data-rung="${r.id}" data-branch="${bi}" data-slot="${si}">${p?drawPart(p,p.live):`<div class="dropzone" data-rung="${r.id}" data-branch="${bi}" data-slot="${si}">＋</div>`}</div>`}
  }
  html+=`<div class="slot coilslot">${r.coil?drawPart(r.coil,r.coil.live):`<div class="dropzone" data-coil="${r.id}">＋ Q</div>`}</div></div>`;
 });
 $("#rungs").innerHTML=html;
 $$(".part").forEach(el=>el.onclick=()=>{selected=+el.dataset.id;let rungEl=el.closest(".rung");if(rungEl)selectedRung=+rungEl.dataset.rung;let slotEl=el.closest(".slot");if(slotEl&&slotEl.dataset.branch!==undefined)selectedBranch=+slotEl.dataset.branch;render();renderProperties()});
 $$(".dropzone").forEach(el=>{el.ondragover=e=>{e.preventDefault();el.classList.add("over")};el.ondragleave=()=>el.classList.remove("over");el.ondrop=e=>{e.preventDefault();let type=e.dataTransfer.getData("type");if(type)insert(type,el)};el.onclick=()=>{let type=prompt("Tipo de componente: NO, NC, COIL, MCOIL, TON, TOF, TP, CTU, CTD, CTUD");if(type&&TYPES[type.toUpperCase()])insert(type.toUpperCase(),el)}});
 $$("[data-delrung]").forEach(b=>b.onclick=()=>{if(project.rungs.length<2)return alert("O programa deve manter pelo menos um rung.");saveHistory();project.rungs=project.rungs.filter(r=>r.id!==+b.dataset.delrung);render()});
 updatePanels();$("#zoom").textContent=zoom+"%";$("#ladder").style.zoom=zoom/100;
}
function renderProperties(){
 let p=findPart(selected);let box=$("#properties");
 if(!p){$("#selectionType").textContent="Nenhum elemento seleccionado";box.innerHTML='<div class="empty">◇<b>Seleccione um componente</b><small>As propriedades aparecem aqui.</small></div>';return}
 $("#selectionType").textContent=TYPES[p.type][0];
 let timed=["TON","TOF","TP"].includes(p.type),count=["CTU","CTD","CTUD"].includes(p.type),math=["CMP","ADD"].includes(p.type);
 box.innerHTML=`<div class="form"><b>${TYPES[p.type][0]}</b><p style="font-size:9px;color:var(--muted)">${TYPES[p.type][2]}</p><label>Endereço</label><input id="propAddr" value="${p.address}"><label>Identificação</label><input id="propLabel" value="${p.label||""}">${timed?`<label>Preset PT (ms)</label><input id="propPreset" type="number" min="1" value="${p.preset||2000}">`:''}${count?`<label>Preset PV</label><input id="propPV" type="number" min="1" value="${p.pv||5}">`:''}${math?`<label>Valor A</label><input id="propA" type="number" value="${p.a||0}"><label>Valor B</label><input id="propB" type="number" value="${p.b||0}">`:''}<div class="formbuttons"><button class="btn primary" id="applyProp">Aplicar</button><button class="btn" id="removeProp">Remover</button></div></div>`;
 $("#applyProp").onclick=()=>{saveHistory();p.address=$("#propAddr").value.trim()||p.address;p.label=$("#propLabel").value.trim();if($("#propPreset"))p.preset=Math.max(1,+$("#propPreset").value||1);if($("#propPV"))p.pv=Math.max(1,+$("#propPV").value||1);if($("#propA")){p.a=+$("#propA").value;p.b=+$("#propB").value}render();renderProperties()};
 $("#removeProp").onclick=()=>{saveHistory();for(let r of project.rungs){r.branches.forEach(b=>r.branches[r.branches.indexOf(b)]=b.filter(x=>x.id!==p.id));if(r.coil?.id===p.id)r.coil=null}selected=null;render();renderProperties()};
}
function findPart(id){for(let r of project.rungs){for(let b of r.branches){let p=b.find(x=>x.id===id);if(p)return p}if(r.coil?.id===id)return r.coil}return null}
function insert(type,zone){
 let rung=project.rungs.find(r=>r.id===+(zone.dataset.rung||zone.dataset.coil))||project.rungs[0],p;
 saveHistory();
 if(type==="COIL"||type==="MCOIL"){p=part(type,type==="COIL"?"Q0.1":"M0.0",type==="COIL"?"SAÍDA":"MEMÓRIA");rung.coil=p}
 else{let bi=+(zone.dataset.branch??selectedBranch),slot=+(zone.dataset.slot??rung.branches[bi].length);bi=Math.min(bi,rung.branches.length-1);let b=rung.branches[bi];p=part(type,type==="TON"||type==="TOF"||type==="TP"?"T0":type.startsWith("CT")?"C0":type==="CMP"?"CMP0":type==="ADD"?"ADD0":`I0.${Math.min(7,2+b.length)}`,type);b.splice(Math.min(slot,b.length),0,p)}
 selected=p.id;selectedRung=rung.id;render();renderProperties();setMsg("Componente inserido.");
}
$$("[data-type]").forEach(b=>{b.addEventListener("dragstart",e=>e.dataTransfer.setData("type",b.dataset.type));b.onclick=()=>{let r=project.rungs.find(x=>x.id===selectedRung)||project.rungs[0];let z={dataset:{rung:r.id,branch:String(selectedBranch),slot:String(r.branches[selectedBranch]?.length||0)}};insert(b.dataset.type,z)}});
$("#newRung").onclick=()=>{saveHistory();let r={id:uid(),branches:[[]],coil:part("COIL",`Q0.${project.rungs.length}`,"SAÍDA")};project.rungs.push(r);selectedRung=r.id;selectedBranch=0;render();setMsg("Novo rung criado.")};
$("#newBranch").onclick=()=>{let r=project.rungs.find(x=>x.id===selectedRung)||project.rungs[0];saveHistory();r.branches.push([]);selectedRung=r.id;selectedBranch=r.branches.length-1;render();setMsg("Ramo paralelo criado (OR).")};
$("#viewMode").onchange=render;
$("#zoomIn").onclick=()=>{zoom=Math.min(160,zoom+10);render()};$("#zoomOut").onclick=()=>{zoom=Math.max(60,zoom-10);render()};
$("#undo").onclick=()=>{if(!history.length)return;future.push(clone(project));project=history.pop();render();renderProperties()};
$("#redo").onclick=()=>{if(!future.length)return;history.push(clone(project));project=future.pop();render();renderProperties()};
$$(".nav").forEach(b=>b.onclick=()=>showPage(b.dataset.page));
function showPage(p){$$(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===p));$$(".page").forEach(x=>x.classList.toggle("show",x.id==="page-"+p));$("#pageTitle").textContent=({editor:"Editor Ladder",plant:"Simulação 2D",variables:"Tabela de variáveis",library:"Biblioteca",academy:"Academia PLC",diagnostics:"Diagnóstico",settings:"Regras e definições"})[p]||p}
$("#goEditor").onclick=()=>showPage("editor");
$("#collapse").onclick=()=>$("#sidebar").classList.toggle("collapsed");
$("#theme").onclick=()=>document.body.classList.toggle("dark");
$("#menuSearch").oninput=e=>$$(".nav").forEach(b=>b.style.display=b.textContent.toLowerCase().includes(e.target.value.toLowerCase())?"flex":"none");
function scan(dt=50){
 const inputSnapshot={};["I0.0","I0.1","I0.2","I0.3"].forEach((a,i)=>inputSnapshot[a]=$("#"+["I00","I01","I02","I03"][i]).checked);
 Object.assign(vars,inputSnapshot);
 let pending={};
 function evalContact(p,power){
  let active=power;
  if(p.type==="NO")active=power&&addressValue(p.address);
  else if(p.type==="NC")active=power&&!addressValue(p.address);
  else if(["TON","TOF","TP"].includes(p.type)){
   let t=timers[p.address]||(timers[p.address]={elapsed:0,q:false,prev:false,pulse:false});
   let pt=p.preset||2000,inp=power;
   if(p.type==="TON"){t.elapsed=inp?Math.min(pt,t.elapsed+dt):0;t.q=inp&&t.elapsed>=pt}
   if(p.type==="TOF"){if(inp){t.elapsed=pt;t.q=true}else{t.elapsed=Math.max(0,t.elapsed-dt);t.q=t.elapsed>0}}
   if(p.type==="TP"){if(inp&&!t.prev){t.elapsed=0;t.pulse=true}if(t.pulse){t.elapsed+=dt;if(t.elapsed>=pt)t.pulse=false}t.q=t.pulse}
   t.prev=inp;vars[p.address]=t.q;active=power&&t.q;
  }else if(p.type.startsWith("CT")){
   let c=counters[p.address]||(counters[p.address]={value:p.type==="CTD"?(p.pv||5):0,prev:false,q:false});
   if(power&&!c.prev){if(p.type==="CTD")c.value=Math.max(0,c.value-1);else c.value++}
   c.prev=power;c.q=p.type==="CTD"?c.value===0:c.value>=(p.pv||5);vars[p.address]=c.q;active=power&&c.q;
  }else if(p.type==="CMP"){let result=(p.a||0)>=(p.b||0);vars[p.address]=result;active=power&&result}
  else if(p.type==="ADD"){vars[p.address]=(p.a||0)+(p.b||0);active=power}
  else active=power;
  p.live=active;return active;
 }
 for(const r of project.rungs){
  let branchResults=r.branches.map(b=>{let power=true;for(const p of b)power=evalContact(p,power);return power});
  let result=branchResults.some(Boolean);
  if(r.coil){r.coil.live=result;pending[r.coil.address]=result}
 }
 Object.assign(vars,pending);
 cycles++;scanMs=dt;return pending;
}
function updatePanels(){
 $("#q00").textContent=vars["Q0.0"]?"1 · ON":"0 · OFF";$("#q00").classList.toggle("on",!!vars["Q0.0"]);
 $("#q01").textContent=vars["Q0.1"]?"1 · ON":"0 · OFF";$("#q01").classList.toggle("on",!!vars["Q0.1"]);
 $("#m00").textContent=vars["M0.0"]?"1 · ON":"0 · OFF";$("#m00").classList.toggle("on",!!vars["M0.0"]);
 $("#cpuPill").textContent=running?"● RUN":"● STOP";$("#cpuPill").classList.toggle("stop",!running);
 $("#scanInfo").textContent=`Scan: ${scanMs} ms · ${cycles} ciclos`;
 updatePlant();renderVariables();
}
function updatePlant(){
 let on=!!vars["Q0.0"],lamp=!!vars["Q0.1"],sensor=!!vars["I0.2"];
 $("#contactor").classList.toggle("on",on);$("#motor").classList.toggle("on",on);$("#lamp").classList.toggle("on",lamp);
 $(".conveyor").classList.toggle("running",on);$("#sensor").classList.toggle("active",sensor);$("#plantState").textContent=on?"EM FUNCIONAMENTO":"PARADA";
 $("#tankfill").style.height=sensor?"75%":"35%";$("#cylRod").classList.toggle("extended",sensor);
 $("#equipmentStates").innerHTML=[["Contactor KM1",on],["Motor M1",on],["Lâmpada L1",lamp],["Sensor B1",sensor],["Esteira",on],["Cilindro",sensor]].map(([n,v])=>`<div class="equiprow"><span>${n}</span><b class="${v?"on":""}">${v?"ACTIVO":"INACTIVO"}</b></div>`).join("");
}
function renderVariables(){
 let entries=Object.entries(vars).map(([a,v])=>[a,a.startsWith("I")?"Entrada":a.startsWith("Q")?"Saída":"Memória",typeof v==="boolean"?(v?"1":"0"):v]);
 Object.entries(timers).forEach(([a,t])=>entries.push([a,"Temporizador",`${Math.round(t.elapsed)} ms / ${t.q?1:0}`]));
 Object.entries(counters).forEach(([a,c])=>entries.push([a,"Contador",`${c.value} / ${c.q?1:0}`]));
 $("#variableRows").innerHTML=entries.map(([a,type,v])=>`<tr><td><code>${a}</code></td><td>${a==="I0.0"?"START":a==="I0.1"?"STOP OK":a==="Q0.0"?"KM1":a==="M0.0"?"Memória interna":a}</td><td>${type}</td><td><b>${v}</b></td><td>${a.startsWith("I")?`<button data-force="${a}">Alternar</button>`:"—"}</td></tr>`).join("");
 $$("[data-force]").forEach(b=>b.onclick=()=>{let a=b.dataset.force,ids={"I0.0":"I00","I0.1":"I01","I0.2":"I02","I0.3":"I03"};$("#"+ids[a]).click()});
}
function cycle(){scan(50);render();updatePanels()}
function loop(t){if(!running)return;let dt=Math.max(10,Math.min(250,(t-last||50)*(+$("#speed").value/10)));last=t;scan(dt);render();raf=requestAnimationFrame(loop)}
function start(){if(running)return;running=true;last=0;raf=requestAnimationFrame(loop);updatePanels()}
function stop(){running=false;cancelAnimationFrame(raf);updatePanels();render()}
$("#run").onclick=()=>running?stop():start();
$("#step").onclick=()=>{scan(50);render();setMsg("Ciclo de varrimento executado.");};
$("#reset").onclick=()=>{stop();timers={};counters={};prev={};vars["Q0.0"]=vars["Q0.1"]=vars["M0.0"]=false;["I00","I02","I03"].forEach(id=>$("#"+id).checked=false);$("#I01").checked=true;cycles=0;scan(0);render();updatePanels()};
["I00","I01","I02","I03"].forEach(id=>$("#"+id).onchange=()=>{if(!running){scan(0);render();updatePanels()}});
$("#speed").oninput=e=>$("#speedLabel").textContent=e.target.value+"×";
function download(blob,name){let a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function exportJSON(){project.name=$("#projectName").value;download(new Blob([JSON.stringify({format:"PLC-LD-Studio",version:"0.3.0",project:cleanModel(),variables:vars},null,2)],{type:"application/json"}),"plc-ld-studio-project.json")}
$("#save").onclick=exportJSON;$("#exportJson").onclick=exportJSON;
$("#importJson").onclick=()=>$("#fileJson").click();
$("#fileJson").onchange=async e=>{try{let d=JSON.parse(await e.target.files[0].text()),m=d.project||d.model||d;if(!Array.isArray(m.rungs))throw Error("Ficheiro sem rungs");saveHistory();project=m;project.rungs.forEach(r=>{r.branches.forEach(b=>b.forEach(p=>nextId=Math.max(nextId,p.id+1)));if(r.coil)nextId=Math.max(nextId,r.coil.id+1)});render();renderProperties();alert("Projecto importado com sucesso.")}catch(err){alert("Erro ao importar: "+err.message)}e.target.value=""};
$("#exportPng").onclick=()=>{let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="${project.rungs.length*145+80}"><rect width="100%" height="100%" fill="white"/><text x="30" y="35" font-size="22" font-family="Arial" fill="#183247">PLC LD Studio · ${project.name}</text>${project.rungs.map((r,i)=>`<g transform="translate(30 ${65+i*145})"><text y="0" font-size="13" fill="#65798a">RUNG ${i+1}</text><path d="M0 25H1330" stroke="#71899a" stroke-width="3"/>${r.branches[0].map((p,j)=>`<g transform="translate(${90+j*170} 5)"><rect width="130" height="42" rx="6" fill="#f3f7fa" stroke="#8da3b3"/><text x="65" y="17" text-anchor="middle" font-size="12" fill="#243f52">${p.type}</text><text x="65" y="32" text-anchor="middle" font-size="10" fill="#526c7f">${p.address}</text></g>`).join("")}<g transform="translate(1110 5)"><rect width="130" height="42" rx="6" fill="#eaf4ef" stroke="#3b9c78"/><text x="65" y="17" text-anchor="middle" font-size="12" fill="#243f52">${r.coil?.type||"BOBINA"}</text><text x="65" y="32" text-anchor="middle" font-size="10" fill="#526c7f">${r.coil?.address||""}</text></g></g>`).join("")}</svg>`;download(new Blob([svg],{type:"image/svg+xml"}),"plc-ladder-diagram.svg");};
$("#printPdf").onclick=()=>window.print();
$("#newProject").onclick=()=>{if(!confirm("Criar um projecto novo? Guarde o actual antes de continuar."))return;saveHistory();project={name:"Novo projecto",rungs:[{id:uid(),branches:[[]],coil:part("COIL","Q0.0","SAÍDA")}]};selected=null;render();renderProperties();showPage("editor")};
$("#addVariable").onclick=()=>{let a=prompt("Endereço da variável (ex.: M0.1, Q0.2)");if(!a)return;if(a in vars)return alert("Esse endereço já existe.");vars[a]=false;renderVariables()};
$("#validate").onclick=()=>{let issues=[],used=new Set();project.rungs.forEach((r,i)=>{if(!r.coil)issues.push(["error",`Rung ${i+1}: falta uma bobina de saída.`]);if(!r.branches.some(b=>b.length))issues.push(["warn",`Rung ${i+1}: não contém contactos ou instruções.`]);r.branches.flat().forEach(p=>{if(!p.address)issues.push(["error",`Componente ${p.type} sem endereço.`]);if(p.type==="NO"||p.type==="NC")used.add(p.address)})});if(!issues.length)issues.push(["ok","Estrutura básica válida. Verifique a lógica funcional com os exercícios e a simulação."]);$("#diagnosticList").innerHTML=issues.map(([c,t])=>`<div class="diag ${c}">${c==="ok"?"✓":c==="warn"?"⚠":"✕"} ${t}</div>`).join("")};
const libraryTypes=Object.keys(TYPES);
$("#library").innerHTML=libraryTypes.map(t=>`<article class="libcard"><div class="libvisual"><img src="assets/components/${TYPES[t][1]}" alt=""></div><b>${TYPES[t][0]}</b><p>${TYPES[t][2]}</p><button class="btn" data-libadd="${t}">＋ Adicionar ao programa</button></article>`).join("")+["Motor eléctrico","Sensor fotoeléctrico","Contactor","Lâmpada","Cilindro pneumático","Esteira transportadora","Disjuntor","Fusível"].map((n,i)=>`<article class="libcard"><div class="libvisual"><img src="assets/components/${["motor.png","sensor.png","relay.png","coil.png","motor.png","motor.png","relay.png","relay.png"][i]}"></div><b>${n}</b><p>Equipamento ilustrativo para composição e compreensão de sistemas de automação.</p><span class="tag">ELEMENTO VISUAL</span></article>`).join("");
$$("[data-libadd]").forEach(b=>b.onclick=()=>{showPage("editor");insert(b.dataset.libadd,{dataset:{rung:String(project.rungs[0].id),branch:"0",slot:String(project.rungs[0].branches[0].length)}})});
const exercises=[
["01","Lâmpada com interruptor","Ligar Q0.1 quando I0.0 estiver activo.","Iniciante","Adicione um contacto NO I0.0 e uma bobina Q0.1."],
["02","Comando START / STOP","Criar um circuito de comando com retenção.","Iniciante","O projecto inicial já demonstra uma lógica de retenção com ramo paralelo."],
["03","Sensor e sinalizador","Acender uma lâmpada quando o sensor detectar uma peça.","Iniciante","Use um contacto NO I0.2 e uma bobina Q0.1."],
["04","Atraso TON","Ligar uma saída após um tempo preset.","Intermédio","Insira TON com endereço T0 e ajuste o preset em milissegundos."],
["05","Desligamento TOF","Manter uma saída activa durante um intervalo após perder o sinal.","Intermédio","Use TOF com preset e observe a saída temporizada."],
["06","Contagem de peças","Contar impulsos de um sensor até atingir PV.","Intermédio","Use CTU com endereço C0 e PV igual a 5."],
["07","Dois motores interbloqueados","Impedir que duas saídas funcionem simultaneamente.","Avançado","Use contactos NC cruzados nas redes de comando."],
["08","Esteira transportadora","Controlar motor, sensor e sinalizador.","Avançado","Associe Q0.0 ao motor e I0.2 ao sensor visual."]
];
$("#lessons").innerHTML=exercises.map(([n,t,d,l,h])=>`<article class="lesson"><span class="number">${n}</span><h3>${t}</h3><p>${d}</p><small>${l.toUpperCase()}</small><p>${h}</p><button class="btn" data-ex="${n}">Abrir exercício</button></article>`).join("");
$$("[data-ex]").forEach(b=>b.onclick=()=>{let n=b.dataset.ex;showPage("editor");if(n==="02"){}else if(n==="01"||n==="03"){saveHistory();project={name:exercises[+n-1][1],rungs:[{id:uid(),branches:[[part("NO",n==="01"?"I0.0":"I0.2","ENTRADA")]],coil:part("COIL","Q0.1","LÂMPADA")}]};render();renderProperties()}else setMsg("Exercício seleccionado: "+exercises[+n-1][1]+". Configure os blocos indicados.");});
$("#projectName").onchange=e=>project.name=e.target.value;
$("#menuSearch").value="";
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
render();renderProperties();renderVariables();updatePanels();
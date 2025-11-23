(() => {
  // ---------- State ----------
  let data = {};
  let chartObj = null;
  let lastDeleted = {};

  // ---------- DOM ----------
  const $ = id => document.getElementById(id);
  const dateInput = $('date');
  const totalCouvertsInput = $('totalCouverts');
  const dessertsTableBody = $('dessertsTableBody');
  const dessertNom = $('dessertNom');
  const dessertType = $('dessertType');
  const dessertProduits = $('dessertProduits');
  const dessertVentes = $('dessertVentes');
  const btnAdd = $('addDessert');
  const btnSaveDay = $('saveDayBtn');
  const btnRefresh = $('refreshDay');
  const btnRecalc = $('recalcCumul');
  const totalPerte = $('totalPerte');
  const poidsPerteKg = $('poidsPerteKg');
  const importFile = $('importFile');
  const btnImport = $('btnImport');
  const btnExport = $('btnExport');
  const bilanMonth = $('bilan_month');
  const btnShowBilan = $('showBilan');
  const btnHideBilan = $('hideBilan');
  const bilanTable = $('bilanTable');
  const chartCanvas = $('chart');
  const btnExportChartPng = $('exportChartPng');
  const btnGenerateMenu = $('generateMenu');
  const btnHideMenu = $('hideMenu');
  const menuContainer = $('menuContainer');
  const btnExportMenuCsv = $('exportMenuCsv');
  const btnExportMenuImg = $('exportMenuImg');
  const msgTop = $('msgTop');
  const saveMessage = $('saveMessage');

  // ---------- Init ----------
  try { const raw = localStorage.getItem('patisserieData'); if(raw) data = JSON.parse(raw); } catch(e){data={};}

  function saveData() { localStorage.setItem('patisserieData', JSON.stringify(data)); }

function ensureDay(date){
  if(!data[date]) data[date] = {
    total_couverts: Number(totalCouvertsInput.value)||0,
    desserts: [],
    perte: 0              //  ajouter ici
  };
  if(data[date].perte === undefined) data[date].perte = 0;
  return data[date];
}

  function showTempMessage(text, timeout=1800){
    if(!msgTop) return;
    msgTop.textContent=text;
    msgTop.style.opacity=1;
    setTimeout(()=>{ msgTop.style.opacity=0; },timeout);
  }

  // ---------- Pertes ----------
  if(totalPerte) totalPerte.addEventListener('input',()=>{ 
    const g = Number(totalPerte.value)||0; 
    if(poidsPerteKg) poidsPerteKg.textContent = (g/1000).toFixed(3)+' kg'; 
  });

  // ---------- Render day ----------
  function renderDay(){
    const date = dateInput.value;
    if(!date){ dessertsTableBody.innerHTML=''; return; }
    const day = ensureDay(date);
    totalCouvertsInput.value = day.total_couverts||0;
    dessertsTableBody.innerHTML='';
  

totalCouvertsInput.value = day.total_couverts || 0;
  
totalPerte.value = day.perte || 0;
if(poidsPerteKg) poidsPerteKg.textContent = ((day.perte||0)/1000).toFixed(3) + ' kg';


    let totalProduits=0, totalVentes=0;
    (day.desserts||[]).forEach((d,idx)=>{
      totalProduits+=Number(d.produits||0);
      totalVentes+=Number(d.ventes||0);
      const taux = day.total_couverts?((d.ventes/day.total_couverts)*100).toFixed(1):'0.0';

      const tr=document.createElement('tr');
      tr.dataset.idx=idx;
      tr.innerHTML=`
        <td contenteditable="true" class="cell-nom">${escapeHtml(String(d.nom||''))}</td>
        <td>
          <select class="cell-type">
            <option ${d.type==="Tarte"?"selected":""}>Tarte</option>
            <option ${d.type==="Tartelette"?"selected":""}>Tartelette</option>
            <option ${d.type==="Verrine"?"selected":""}>Verrine</option>
            <option ${d.type==="Entremets"?"selected":""}>Entremets</option>
            <option ${d.type==="Mousse"?"selected":""}>Mousse</option>
            <option ${d.type==="Autre"?"selected":""}>Autre</option>
          </select>
        </td>
        <td contenteditable="true" class="cell-produits">${d.produits||0}</td>
        <td contenteditable="true" class="cell-ventes">${d.ventes||0}</td>
        <td class="cell-taux">${taux}%</td>
        <td>
          <button class="delete-row">Supprimer</button>
          <button class="undo-row">Undo</button>
        </td>
      `;
      dessertsTableBody.appendChild(tr);
    });

    const trC=document.createElement('tr'); trC.className='cumul-row';
    const tauxJour = day.total_couverts?((totalVentes/day.total_couverts)*100).toFixed(1):'0.0';
    trC.innerHTML=`<td colspan="2"><strong>Cumul Journee</strong></td>
      <td><strong>${totalProduits}</strong></td>
      <td><strong>${totalVentes}</strong></td>
      <td><strong>${tauxJour}%</strong></td>
      <td colspan="2"></td>`;
    dessertsTableBody.appendChild(trC);
    attachRowListeners();
  }

  function attachRowListeners(){
    const rows = Array.from(dessertsTableBody.querySelectorAll('tr')).filter(r=>!r.classList.contains('cumul-row'));
    rows.forEach((tr,idx)=>{
      const date=dateInput.value;
      const day=ensureDay(date);

      const nameCell=tr.querySelector('.cell-nom');
      if(nameCell) nameCell.onblur=()=>{ day.desserts[idx].nom=nameCell.textContent.trim(); saveData(); };

      const prodCell=tr.querySelector('.cell-produits');
      if(prodCell) prodCell.onblur=()=>{ day.desserts[idx].produits=Number(prodCell.textContent)||0; saveData(); renderDay(); };

      const ventesCell=tr.querySelector('.cell-ventes');
      if(ventesCell) ventesCell.onblur=()=>{ day.desserts[idx].ventes=Number(ventesCell.textContent)||0; saveData(); renderDay(); };

      const typeSelect=tr.querySelector('.cell-type');
      if(typeSelect) typeSelect.onchange=()=>{ day.desserts[idx].type=typeSelect.value; saveData(); };

      const deleteBtn=tr.querySelector('.delete-row');
      if(deleteBtn) deleteBtn.onclick=()=>{ lastDeleted[date]={item:JSON.parse(JSON.stringify(day.desserts[idx])),index:idx}; day.desserts.splice(idx,1); saveData(); renderDay(); };

      const undoBtn=tr.querySelector('.undo-row');
      if(undoBtn) undoBtn.onclick=()=>{
        const ld=lastDeleted[date]; if(ld){day.desserts.splice(ld.index,0,ld.item); delete lastDeleted[date]; saveData(); renderDay();} else alert('Rien à annuler.');
      };
    });
  }

  // utility to avoid injection when rendering contenteditable
  function escapeHtml(unsafe) {
    return unsafe.replace(/[&<>"'`]/g, function(m) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;', '`':'&#96;'}[m]; });
  }

  // ---------- Add dessert ----------
  if(btnAdd) btnAdd.addEventListener('click',()=>{
    const date=dateInput.value; if(!date){showTempMessage('Choisir une date'); return;}
    const day=ensureDay(date);
    const newDessert={
      nom:(dessertNom.value||'Nouveau').trim(),
      type:dessertType.value||'Autre',
      produits:Number(dessertProduits.value)||0,
      ventes:Number(dessertVentes.value)||0
    };
    day.desserts.push(newDessert);
    saveData();
    renderDay();
    clearAddFields();
    showTempMessage('Dessert ajoute');
  });

  function clearAddFields(){ if(dessertNom) dessertNom.value=''; if(dessertType) dessertType.value='Tarte'; if(dessertProduits) dessertProduits.value=''; if(dessertVentes) dessertVentes.value='';}

  // ---------- Save day ----------
  if(btnSaveDay) btnSaveDay.addEventListener('click',()=>{
    const date=dateInput.value; if(!date){showTempMessage('Choisir une date'); return;}
    const day=ensureDay(date); day.total_couverts=Number(totalCouvertsInput.value)||0;
    day.perte = Number(totalPerte.value) || 0;

    const rows=Array.from(dessertsTableBody.querySelectorAll('tr')).filter(r=>!r.classList.contains('cumul-row'));
    rows.forEach((tr,i)=>{
      const nom=tr.querySelector('.cell-nom')?.textContent.trim()||'';
      const type=tr.querySelector('.cell-type')?.value||'Autre';
      const produits=Number(tr.querySelector('.cell-produits')?.textContent)||0;
      const ventes=Number(tr.querySelector('.cell-ventes')?.textContent)||0;
      if(!day.desserts[i]) day.desserts[i]={nom,type,produits,ventes};
      day.desserts[i].nom=nom; day.desserts[i].type=type; day.desserts[i].produits=produits; day.desserts[i].ventes=ventes;
    });
    
    saveData(); renderDay();
    if(saveMessage) { saveMessage.textContent=`Journee ${date} enregistree !`; setTimeout(()=>saveMessage.textContent='',3000);}
    else showTempMessage('Journee enregistree !');
  });

  // ---------- Refresh / Recalc ----------
  if(btnRefresh) btnRefresh.addEventListener('click',()=>renderDay());
  if(dateInput) dateInput.addEventListener('change',()=>renderDay());
  if(btnRecalc) btnRecalc.addEventListener('click',()=>renderDay());

  // ---------- Import / Export ----------
  if(btnImport) btnImport.addEventListener('click',()=>importFile.click());
  if(importFile) importFile.addEventListener('change',e=>{
    const f=e.target.files[0]; if(!f) return;
    const reader=new FileReader();
    reader.onload=ev=>{
      try{ 
        const parsed=JSON.parse(ev.target.result); 
        // normalize 
         Object.keys(parsed).forEach(k=>{
  const day = parsed[k] || {};

  day.total_couverts = Number(day.total_couverts) || 0;

  //  NE PAS ÉCRASER perte – conserver si existe, sinon mettre 0
  day.perte = Number(day.perte) || 0;

  day.desserts = Array.isArray(day.desserts)
    ? day.desserts.map(it => ({
        nom: it.nom || '',
        type: it.type || 'Autre',
        produits: Number(it.produits) || 0,
        ventes: Number(it.ventes) || 0
      }))
    : [];

  parsed[k] = day;
});
 
          
          
          
          parsed[k]=day;
        });
        data=parsed; saveData();
        if(!dateInput.value && Object.keys(data).length) dateInput.value=Object.keys(data)[0];
        renderDay(); showTempMessage('Import OK');
      } catch(err){ console.error(err); showTempMessage('Erreur import JSON'); }
    };
    reader.readAsText(f); importFile.value='';
  });

  if(btnExport) btnExport.addEventListener('click',()=>{
    const choice = prompt('Exporter en json ou csv ? (json/csv)','json');
    if(!choice) return;
    if(choice.toLowerCase()==='json'){
      const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
      const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='patisserie_data.json'; a.click();
    } else {
   
      
      let csv='date,nom,type,produits,ventes,total_couverts,perte\n';

      
      Object.entries(data).forEach(([date,day])=>{
        (day.desserts||[]).forEach(d=>{
          const nom=`"${String(d.nom||'').replace(/"/g,'""')}"`;
        
         csv += `${date},${nom},${d.type},${d.produits},${d.ventes},${day.total_couverts},${day.perte}\n`;
 
        });
      });
      const blob=new Blob([csv],{type:'text/csv'});
      const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='patisserie_data.csv'; a.click();
    }
  });

  // ---------- Bilan ----------
  if(btnShowBilan) btnShowBilan.addEventListener('click',()=>{
    const ym=bilanMonth.value; if(!ym){showTempMessage('Choisir un mois'); return;}
    const days=Object.keys(data).filter(d=>d.startsWith(ym)).sort();
    if(!days.length){showTempMessage('Aucune donnee pour ce mois'); return;}

    bilanTable.innerHTML='';
    const tbl=document.createElement('table');
    tbl.innerHTML='<tr><th>Date</th><th>Total couverts</th><th>Total ventes</th><th>Taux prise (%)</th><th>Desserts (ventes - %)</th></tr>';

    const labels=[]; const series=[];
    days.forEach(date=>{
      const day=data[date];
      const totalV=(day.desserts||[]).reduce((s,x)=>s+Number(x.ventes||0),0);
      const tauxCum=day.total_couverts?((totalV/day.total_couverts)*100):0;
      const details=(day.desserts||[]).map(it=>{ const t=day.total_couverts?((it.ventes/day.total_couverts)*100).toFixed(1):'0.0'; return `${it.nom} (${it.ventes} - ${t}%)`; }).join('<br>')||'-';
      const tr=document.createElement('tr');
      tr.innerHTML=`<td>${date}</td><td>${day.total_couverts}</td><td>${totalV}</td><td>${tauxCum.toFixed(1)}</td><td>${details}</td>`;
      tbl.appendChild(tr);
      labels.push(date.split('-')[2]); series.push(Number(tauxCum.toFixed(2)));
    });
    bilanTable.appendChild(tbl);

    if(chartObj) chartObj.destroy();
    chartObj=new Chart(chartCanvas,{type:'line',data:{labels,datasets:[{label:'Taux prise cumule (%)',data:series,fill:true,tension:0.3}]},options:{scales:{y:{beginAtZero:true,max:100}}}});
  });

  if(btnHideBilan) btnHideBilan.addEventListener('click',()=>{ bilanTable.innerHTML=''; if(chartObj){chartObj.destroy(); chartObj=null;} });
  if(btnExportChartPng) btnExportChartPng.addEventListener('click',()=>{
    if(!chartCanvas) return;
    const a=document.createElement('a'); a.href=chartCanvas.toDataURL('image/png'); a.download='bilan.png'; a.click();
  });

  // ---------- Menu 4 semaines ----------
  if(btnGenerateMenu) btnGenerateMenu.addEventListener('click',()=>{
    const poolMap={};
    Object.values(data).forEach(day=>{ (day.desserts||[]).forEach(d=>{ const key=(d.nom||'').trim(); if(!key) return; if(!poolMap[key]) poolMap[key]={nom:key,ventes:0,produits:0,type:d.type||'Autre'}; poolMap[key].ventes+=Number(d.ventes||0); poolMap[key].produits+=Number(d.produits||0);}); });
    const pool=Object.values(poolMap); if(!pool.length){showTempMessage('Pas de desserts suffisants'); return;}
    pool.forEach(p=>{ p.score=p.produits? (p.ventes/p.produits*100) : 0; });
    menuContainer.innerHTML='';
    for(let w=0;w<4;w++){
      const wkDiv=document.createElement('div'); wkDiv.className='week-block';
      wkDiv.innerHTML=`<h4>Semaine ${w+1}</h4>`;
      const tbl=document.createElement('table'); tbl.style.marginBottom='12px';
      tbl.innerHTML='<tr><th>Jour</th><th>Dessert 1</th><th>Dessert 2</th><th>Dessert 3</th></tr>';
      for(let d=0;d<5;d++){
        // choose candidates by score
        const high=pool.filter(p=>p.score>=10);
        const good=pool.filter(p=>p.score>=8 && p.score<10);
        let candidates = high.length ? shuffle(high.slice()) : (good.length ? shuffle(good.slice()) : shuffle(pool.slice()));
        const picks=[];
        if(candidates.length) picks.push(candidates.shift());
        const rest=shuffle(pool.slice());
        for(let i=0;i<rest.length && picks.length<3;i++){ if(!picks.find(p=>p.nom===rest[i].nom)) picks.push(rest[i]); }
        while(picks.length<3) picks.push({nom:'-' , type:'-'});
        const tr=document.createElement('tr');
        tr.innerHTML = `<td>Jour ${d+1}</td><td>${picks[0].nom}</td><td>${picks[1].nom}</td><td>${picks[2].nom}</td>`;
        tbl.appendChild(tr);
      }
      wkDiv.appendChild(tbl); menuContainer.appendChild(wkDiv);
    }
  });

  if(btnHideMenu) btnHideMenu.addEventListener('click',()=>{ menuContainer.innerHTML=''; });

  if(btnExportMenuCsv) btnExportMenuCsv.addEventListener('click',()=>{
    const tables=menuContainer.querySelectorAll('table'); if(!tables.length){showTempMessage('Pas de menu'); return;}
    let csv='Semaine,Jour,Dessert1,Dessert2,Dessert3\n';
    tables.forEach((tbl,wi)=>{
      const rows=tbl.querySelectorAll('tr'); rows.forEach((tr,ri)=>{ if(ri===0) return; const tds=tr.querySelectorAll('td'); csv+=`${wi+1},${tds[0].textContent.trim()},${tds[1].textContent.trim()},${tds[2].textContent.trim()},${tds[3].textContent.trim()}\n`; });
    });
    const blob=new Blob([csv],{type:'text/csv'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='menu4semaines.csv'; a.click();
  });

  if(btnExportMenuImg) btnExportMenuImg.addEventListener('click',()=>{
    if(!menuContainer || !menuContainer.children.length){ showTempMessage('Pas de menu à exporter'); return; }
    html2canvas(menuContainer).then(canvas=>{
      const a=document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'menu4semaines.png';
      a.click();
    }).catch(e=>{ console.error(e); showTempMessage('Erreur export image'); });
  });

  // ---------- Utility ----------
  function shuffle(array){ for(let i=array.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [array[i],array[j]]=[array[j],array[i]]; } return array; }

  // ---------- Initial render ----------
  if(!dateInput.value && Object.keys(data).length>0) dateInput.value=Object.keys(data)[0];
  renderDay();
})();
 
// Storage key and helpers
const STORAGE_KEY = 'dkut_state_v1';
const ADMIN_PASS_KEY = 'dkut_admin_password';
const DEFAULT_ADMIN_PASS = 'admin';
const sessionId = Math.random().toString(36).slice(2,8).toUpperCase();

// BroadcastChannel for cross-tab sync if available
const bc = ('BroadcastChannel' in window) ? new BroadcastChannel('dkut_channel') : null;
if(bc) bc.onmessage = (ev)=>{ if(ev.data && ev.data.type==='state_update'){ state = loadState(); renderAll(); } };

// Ensure admin password exists
if(!localStorage.getItem(ADMIN_PASS_KEY)) localStorage.setItem(ADMIN_PASS_KEY, DEFAULT_ADMIN_PASS);

// Default state
const defaultState = {
  elections: [],
  candidates: {},
  voters: [],
  votes: {},
  voted: {}
};

// Load/save state
function loadState(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(!raw){ saveState(defaultState); return JSON.parse(JSON.stringify(defaultState)); }
  try { return JSON.parse(raw); } catch(e){ saveState(defaultState); return JSON.parse(JSON.stringify(defaultState)); }
}
function saveState(s){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  if(bc) bc.postMessage({ type:'state_update' });
}

// In-memory state
let state = loadState();
// previous stats for animated counters
const prevStats = { active: 0, voters: 0, votes: 0 };

// Chart
let chart = null;
function initChart(){
  const ctx = document.getElementById('resultsChart').getContext('2d');
  chart = new Chart(ctx, {
    type:'bar',
    data:{ labels:[], datasets:[{ label:'Votes', data:[], backgroundColor:[] }] },
    options:{ 
        responsive:true, 
        plugins:{legend:{display:false}}, 
        scales:{ 
            y:{ 
                beginAtZero:true, 
                ticks:{precision:0, color:'#9aa29a'},
                grid:{color:'rgba(255,255,255,0.05)'}
            },
            x:{
                ticks:{color:'#9aa29a'},
                grid:{color:'rgba(255,255,255,0.05)'}
            }
        } 
    }
  });
}

// Simple number animation helper
function animateNumber(el, start, end, duration=700){
  if(!el) return; const range = end - start; const startTime = performance.now();
  function step(now){ const t = Math.min(1, (now - startTime) / duration); const value = Math.round(start + range * t); el.textContent = value; if(t < 1) requestAnimationFrame(step); }
  requestAnimationFrame(step);
}

function pulseElement(el){ if(!el) return; el.classList.add('pulse'); setTimeout(()=> el.classList.remove('pulse'), 900); }

// UI refs
const roleSelect = document.getElementById('roleSelect');
const adminArea = document.getElementById('adminArea');
const voterArea = document.getElementById('voterArea');
const sessionIdEl = document.getElementById('sessionId');
const appUser = document.getElementById('appUser');
const appRole = document.getElementById('appRole');

// Modal refs
const modalBackdrop = document.getElementById('modalBackdrop');
const adminPasswordInput = document.getElementById('adminPasswordInput');
const modalError = document.getElementById('modalError');
const modalOk = document.getElementById('modalOk');
const modalCancel = document.getElementById('modalCancel');

const changePassBackdrop = document.getElementById('changePassBackdrop');
const currentPass = document.getElementById('currentPass');
const newPass = document.getElementById('newPass');
const confirmPass = document.getElementById('confirmPass');
const changeError = document.getElementById('changeError');
const changeOk = document.getElementById('changeOk');
const changeCancel = document.getElementById('changeCancel');

// Buttons and actions
const themeBtn = document.getElementById('themeBtn');
function updateThemeButton(){
  // When body has 'dark' class we treat that as the bright green/light theme
  const activeGreen = document.body.classList.contains('dark');
  themeBtn.textContent = activeGreen ? 'Green Mode' : 'Classic Dark';
}
themeBtn.addEventListener('click', ()=>{ document.body.classList.toggle('dark'); updateThemeButton(); });
// set initial label based on current class
updateThemeButton();
document.getElementById('newElectionBtn').addEventListener('click', openNewElection);
document.getElementById('addCandBtn').addEventListener('click', addCandidateAdmin);
document.getElementById('clearCandBtn').addEventListener('click', clearCandidatesAdmin);
document.getElementById('registerBtn').addEventListener('click', registerVoter);
document.getElementById('logoutBtn').addEventListener('click', logoutVoter);
document.getElementById('simulateBtn').addEventListener('click', ()=> simulateVotes(5));
document.getElementById('seedBtn').addEventListener('click', seedDemo);
document.getElementById('resetVotesBtn').addEventListener('click', resetVotes);
document.getElementById('changePassBtn').addEventListener('click', ()=> openChangePass());
modalOk.addEventListener('click', handleAdminLogin);
modalCancel.addEventListener('click', ()=> closeModal());
changeOk.addEventListener('click', handleChangePassword);
changeCancel.addEventListener('click', ()=> closeChangePass());

// Role switch behavior: when switching to admin, require password
roleSelect.addEventListener('change', ()=>{
  const role = roleSelect.value;
  document.getElementById('appRole').textContent = 'Role: ' + (role === 'admin' ? 'Admin' : 'Voter');
  if(role === 'admin'){
    // show password modal
    openModal();
  } else {
    // show voter area
    adminArea.style.display = 'none';
    voterArea.style.display = '';
    renderAll();
  }
});

// Modal functions
function openModal(){
  adminPasswordInput.value = '';
  modalError.style.display = 'none';
  modalBackdrop.style.display = 'flex';
  adminPasswordInput.focus();
}
function closeModal(){
  modalBackdrop.style.display = 'none';
  // revert role select to voter if not authenticated
  roleSelect.value = 'voter';
  document.getElementById('appRole').textContent = 'Role: Voter';
  adminArea.style.display = 'none';
  voterArea.style.display = '';
}
function handleAdminLogin(){
  const entered = adminPasswordInput.value || '';
  const stored = localStorage.getItem(ADMIN_PASS_KEY) || DEFAULT_ADMIN_PASS;
  if(entered === stored){
    modalBackdrop.style.display = 'none';
    adminArea.style.display = '';
    voterArea.style.display = 'none';
    document.getElementById('appUser').textContent = 'Admin';
    renderAll();
  } else {
    modalError.style.display = 'block';
    modalError.textContent = 'Incorrect password';
    adminPasswordInput.focus();
  }
}

// Change password modal
function openChangePass(){
  currentPass.value = ''; newPass.value = ''; confirmPass.value = '';
  changeError.style.display = 'none';
  changePassBackdrop.style.display = 'flex';
  currentPass.focus();
}
function closeChangePass(){ changePassBackdrop.style.display = 'none'; }
function handleChangePassword(){
  const cur = currentPass.value || '';
  const np = newPass.value || '';
  const cp = confirmPass.value || '';
  const stored = localStorage.getItem(ADMIN_PASS_KEY) || DEFAULT_ADMIN_PASS;
  if(cur !== stored){ changeError.style.display = 'block'; changeError.textContent = 'Current password incorrect'; return; }
  if(np.length < 4){ changeError.style.display = 'block'; changeError.textContent = 'New password must be at least 4 characters'; return; }
  if(np !== cp){ changeError.style.display = 'block'; changeError.textContent = 'New password and confirmation do not match'; return; }
  localStorage.setItem(ADMIN_PASS_KEY, np);
  changePassBackdrop.style.display = 'none';
  alert('Admin password changed');
}

// Basic app functions (same as earlier prototype, simplified)
function uid(prefix='id'){ return prefix + Math.random().toString(36).slice(2,9) }
function now(){ return Date.now() }

function loadState(){ const raw = localStorage.getItem(STORAGE_KEY); if(!raw){ saveState(defaultState); return JSON.parse(JSON.stringify(defaultState)); } try { return JSON.parse(raw); } catch(e){ saveState(defaultState); return JSON.parse(JSON.stringify(defaultState)); } }
function saveState(s){ localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); if(bc) bc.postMessage({ type:'state_update' }); }

// Admin actions
function openNewElection(){
  const title = prompt('Election title');
  if(!title) return;
  const desc = prompt('Description (optional)') || '';
  const id = uid('e_');
  state.elections.push({ id, title, desc, active:false, created: now() });
  saveState(state); renderAll();
}
function toggleElectionActive(eid){
  const e = state.elections.find(x=>x.id===eid); if(!e) return;
  e.active = !e.active; saveState(state); renderAll();
}
function selectElectionAdmin(eid){ localStorage.setItem('dkut_admin_selected', eid); renderAll(); }
function addCandidateAdmin(){
  const name = document.getElementById('candName').value.trim();
  const pos = document.getElementById('candPos').value.trim() || 'Candidate';
  if(!name){ alert('Enter candidate name'); return; }
  const eid = localStorage.getItem('dkut_admin_selected') || (state.elections[0] && state.elections[0].id);
  if(!eid){ alert('Create an election first'); return; }
  state.candidates[eid] = state.candidates[eid] || [];
  const cid = uid('c_');
  state.candidates[eid].push({ id:cid, name, pos });
  state.votes[eid] = state.votes[eid] || {}; state.votes[eid][cid] = 0;
  document.getElementById('candName').value=''; document.getElementById('candPos').value='';
  saveState(state); renderAll();
}
function clearCandidatesAdmin(){
  const eid = localStorage.getItem('dkut_admin_selected') || (state.elections[0] && state.elections[0].id);
  if(!eid) return alert('No election selected');
  if(!confirm('Clear all candidates for this election?')) return;
  state.candidates[eid] = []; state.votes[eid] = {}; saveState(state); renderAll();
}
function removeCandidateAdmin(eid, cid){
  if(!confirm('Remove candidate?')) return;
  state.candidates[eid] = (state.candidates[eid]||[]).filter(c=>c.id!==cid);
  if(state.votes[eid]) delete state.votes[eid][cid];
  saveState(state); renderAll();
}

// Voter actions
function registerVoter(){
  const name = document.getElementById('voterName').value.trim();
  const reg = document.getElementById('voterReg').value.trim();
  if(!name || !reg) return alert('Enter name and registration number');
  const vid = uid('v_');
  state.voters.push({ id:vid, name, reg });
  saveState(state);
  sessionStorage.setItem('dkut_voter', JSON.stringify({ id:vid, name, reg }));
  updateVoterUI(); renderAll(); alert('Registered for this session (demo).');
}
function logoutVoter(){ sessionStorage.removeItem('dkut_voter'); updateVoterUI(); renderAll(); }
function openElectionVoter(eid){ openVoteArea(eid); }
function openVoteArea(eid){
  document.getElementById('voteArea').style.display = '';
  document.getElementById('voteTitle').textContent = (state.elections.find(e=>e.id===eid)||{}).title || 'Election';
  renderCandidateGrid(eid); updateVoteNotice(eid); sessionStorage.setItem('dkut_current_election', eid);
}
function renderCandidateGrid(eid){
  const grid = document.getElementById('candidateGrid'); grid.innerHTML = '';
  const list = state.candidates[eid] || [];
  if(list.length===0){ grid.innerHTML = '<div class="muted-small">No candidates</div>'; return; }
  list.forEach(c=>{
    const div = document.createElement('div'); div.className = 'item';
    const votes = (state.votes[eid] && state.votes[eid][c.id]) || 0;
    div.innerHTML = `<div><strong>${c.name}</strong><div class="small muted-small">${c.pos}</div></div>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
        <div class="small muted-small">Votes: <strong>${votes}</strong></div>
        <div style="display:flex;gap:6px">
          <button class="btn" onclick="vote('${eid}','${c.id}')">Vote</button>
          <button class="btn ghost" onclick="viewCandidate('${eid}','${c.id}')">Details</button>
        </div>
      </div>`;
    grid.appendChild(div);
  });
}
function vote(eid, cid){
  const voter = JSON.parse(sessionStorage.getItem('dkut_voter') || 'null');
  if(!voter) return alert('Register first');
  const e = state.elections.find(x=>x.id===eid);
  if(!e || !e.active) return alert('Election not active');
  // support both old session-limited format and new regno-array format
  const votedForElection = state.voted && state.voted[eid];
  if(Array.isArray(votedForElection)){
    if(votedForElection.includes(voter.reg)) return alert('You already voted in this election');
  } else if(votedForElection){
    // older format where a single id was stored
    if(votedForElection === voter.id) return alert('You already voted in this election (session-limited)');
  }
  if(!confirm('Confirm your vote?')) return;
  state.votes[eid] = state.votes[eid] || {}; state.votes[eid][cid] = (state.votes[eid][cid]||0) + 1;
  // normalize to array of registration numbers
  if(!state.voted) state.voted = {};
  if(!Array.isArray(state.voted[eid])){
    if(state.voted[eid]) state.voted[eid] = [state.voted[eid]]; else state.voted[eid] = [];
  }
  state.voted[eid].push(voter.reg);
  saveState(state); renderCandidateGrid(eid); renderAll(); alert('Vote recorded. Thank you.');
}
function viewCandidate(eid, cid){ const c = (state.candidates[eid]||[]).find(x=>x.id===cid); if(c) alert(`${c.name}\nPosition: ${c.pos}`); }

// Simulate and reset
function simulateVotes(n=1){
  const eid = (state.elections.find(e=>e.active) || state.elections[0])?.id;
  if(!eid) return alert('No election to simulate');
  const list = state.candidates[eid] || [];
  if(list.length===0) return alert('No candidates');
  for(let i=0;i<n;i++){ const idx = Math.floor(Math.random()*list.length); const cid = list[idx].id; state.votes[eid] = state.votes[eid] || {}; state.votes[eid][cid] = (state.votes[eid][cid]||0) + 1; }
  saveState(state); renderAll();
}
function resetVotes(){ if(!confirm('Reset all votes?')) return; Object.keys(state.votes).forEach(k=>{ Object.keys(state.votes[k]).forEach(cid=> state.votes[k][cid]=0); }); state.voted = {}; saveState(state); renderAll(); }
function exportData(){ const data = JSON.stringify(state, null, 2); const blob = new Blob([data], {type:'application/json'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'dkut_state.json'; a.click(); URL.revokeObjectURL(url); }

// Seed demo
function seedDemo(){ if(!confirm('Seed demo data? This will overwrite current state.')) return;
  state = {
    elections: [{id:'e_sc_2025', title:'Student Council 2025', desc:'Main campus', active:true}],
    candidates: {'e_sc_2025': [{id:'c_a',name:'Alice Mwangi',pos:'President'},{id:'c_b',name:'Brian Otieno',pos:'President'},{id:'c_c',name:'Catherine Njeri',pos:'President'}]},
    voters: [{id:'v1',name:'Student A',reg:'REG1001'}],
    votes: {'e_sc_2025': {c_a:12,c_b:8,c_c:5}},
    voted: {}
  }; saveState(state); renderAll();
}

// Render functions
function renderAll(){
  state = loadState();
  renderAdmin(); renderVoter(); renderResults(); updateStats(); updateVoterUI();
}
function renderAdmin(){
  const el = document.getElementById('electionListAdmin'); el.innerHTML = '';
  if(state.elections.length===0) el.innerHTML = '<div class="muted-small">No elections</div>';
  state.elections.forEach(e=>{
    const div = document.createElement('div'); div.className='item';
    div.innerHTML = `<div><strong>${e.title}</strong><div class="small muted-small">${e.desc || ''}</div></div>
      <div style="display:flex;gap:8px">
        <button class="btn ghost" onclick="toggleElectionActive('${e.id}')">${e.active ? 'Stop' : 'Start'}</button>
        <button class="btn" onclick="selectElectionAdmin('${e.id}')">Select</button>
      </div>`;
    el.appendChild(div);
  });
  const candEl = document.getElementById('candidateListAdmin'); candEl.innerHTML = '';
  const sel = localStorage.getItem('dkut_admin_selected') || (state.elections[0] && state.elections[0].id);
  if(!sel){ candEl.innerHTML = '<div class="muted-small">No election selected</div>'; return; }
  const list = state.candidates[sel] || [];
  if(list.length===0) candEl.innerHTML = '<div class="muted-small">No candidates</div>';
  list.forEach(c=>{
    const d = document.createElement('div'); d.className='item';
    d.innerHTML = `<div><strong>${c.name}</strong><div class="small muted-small">${c.pos}</div></div>
      <div style="display:flex;gap:8px;align-items:center">
        <div class="small muted-small">Votes: <strong>${(state.votes[sel] && state.votes[sel][c.id])||0}</strong></div>
        <button class="btn ghost" onclick="removeCandidateAdmin('${sel}','${c.id}')">Remove</button>
      </div>`;
    candEl.appendChild(d);
  });
}
function renderVoter(){
  const el = document.getElementById('electionListVoter'); el.innerHTML = '';
  const active = state.elections.filter(e=>e.active);
  if(active.length===0) el.innerHTML = '<div class="muted-small">No active elections</div>';
  active.forEach(e=>{
    const div = document.createElement('div'); div.className='item';
    div.innerHTML = `<div><strong>${e.title}</strong><div class="small muted-small">${e.desc || ''}</div></div>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
        <div class="small muted-small">Status: <strong style="color:var(--accent)">Active</strong></div>
        <div><button class="btn" onclick="openElectionVoter('${e.id}')">Open</button></div>
      </div>`;
    el.appendChild(div);
  });
}
function renderResults(){
  const eid = (state.elections.find(e=>e.active) || state.elections[0])?.id;
  const list = eid ? (state.candidates[eid] || []) : [];
  const labels = list.map(c=>c.name);
  const data = list.map(c=> (state.votes[eid] && state.votes[eid][c.id]) || 0 );
  // Update Chart colors to match the bright green accent
  const colors = list.map((_,i)=>`rgba(0,255,0,${0.9 - i*0.08})`);
  if(chart){ chart.data.labels = labels; chart.data.datasets[0].data = data; chart.data.datasets[0].backgroundColor = colors; chart.update(); }
  const rl = document.getElementById('resultsList'); rl.innerHTML = '';
  list.forEach((c,i)=>{
    const div = document.createElement('div');
    div.className='item'; div.style.marginBottom='6px';
    div.innerHTML = `<div>${c.name}</div><div style="font-weight:800">${data[i]}</div>`;
    rl.appendChild(div);
  });

  // highlight leader
  if(list.length>0){
    const max = Math.max(...data);
    const idx = data.indexOf(max);
    const leaderName = labels[idx] || '-';
    const leaderVotes = max || 0;
    const leaderInfo = document.getElementById('leaderInfo');
    if(leaderInfo){
      document.getElementById('leaderName').textContent = leaderName;
      document.getElementById('leaderVotes').textContent = leaderVotes + ' votes';
      leaderInfo.style.display = ''; pulseElement(leaderInfo);
    }
  } else {
    const leaderInfo = document.getElementById('leaderInfo'); if(leaderInfo) leaderInfo.style.display='none';
  }
}
function updateStats(){
  const activeCount = state.elections.filter(e=>e.active).length;
  const votersCount = state.voters.length;
  const totalVotes = Object.values(state.votes).reduce((sum, obj)=> sum + Object.values(obj).reduce((s,v)=>s+v,0), 0);
  document.getElementById('statActive').textContent = activeCount;
  document.getElementById('statVoters').textContent = votersCount;
  document.getElementById('statVotes').textContent = totalVotes;
  // animate hero counters
  animateNumber(document.getElementById('statActiveHero'), prevStats.active, activeCount);
  animateNumber(document.getElementById('statVotersHero'), prevStats.voters, votersCount);
  animateNumber(document.getElementById('statVotesHero'), prevStats.votes, totalVotes);
  // pulse hero when values change
  if(activeCount !== prevStats.active) pulseElement(document.getElementById('statActiveHero'));
  if(votersCount !== prevStats.voters) pulseElement(document.getElementById('statVotersHero'));
  if(totalVotes !== prevStats.votes) pulseElement(document.getElementById('statVotesHero'));
  prevStats.active = activeCount; prevStats.voters = votersCount; prevStats.votes = totalVotes;
}
function updateVoterUI(){
  const v = JSON.parse(sessionStorage.getItem('dkut_voter') || 'null');
  if(v){
    document.getElementById('appUser').textContent = v.name;
    document.getElementById('voterName').value = v.name;
    document.getElementById('voterReg').value = v.reg;
    const profile = document.getElementById('voterProfile');
    if(!profile.querySelector('.registered-note')) profile.insertAdjacentHTML('afterbegin', `<div class="small muted-small registered-note">Registered</div>`);
  } else {
    document.getElementById('appUser').textContent = 'Guest';
    const note = document.querySelector('.registered-note'); if(note) note.remove();
  }
}

// Init
window.addEventListener('load', ()=>{
  initChart();
  renderAll();
  roleSelect.value = 'voter';
  roleSelect.dispatchEvent(new Event('change'));
  document.getElementById('sessionId').textContent = sessionId;
});

// Expose some functions for inline handlers
window.toggleElectionActive = toggleElectionActive;
window.selectElectionAdmin = selectElectionAdmin;
window.addCandidateAdmin = addCandidateAdmin;
window.clearCandidatesAdmin = clearCandidatesAdmin;
window.removeCandidateAdmin = removeCandidateAdmin;
window.registerVoter = registerVoter;
window.logoutVoter = logoutVoter;
window.openElectionVoter = openElectionVoter;
window.vote = vote;
window.viewCandidate = viewCandidate;
window.simulateVotes = simulateVotes;
window.resetVotes = resetVotes;
window.seedDemo = seedDemo;
window.exportData = exportData;
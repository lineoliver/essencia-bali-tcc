// ================================================================
// DASHBOARD DA ESSÊNCIA BALI
// Este arquivo controla:
// 1. Sessão e dados separados por usuário.
// 2. Navegação entre as páginas internas.
// 3. Clima, humor, calendário, planner e lembretes.
// 4. Chat com Gemini, perfil, personalização e jogos.
// Os dados locais usam chaves iniciadas com aurora_<id>_<tipo>.
// ================================================================

// Proteção de sessão: usuários sem login são enviados ao login imediatamente.
const session = JSON.parse(localStorage.getItem('aurora_session') || 'null');
if (!session) {
  location.href = 'login.html';
  throw new Error('Sessão Essência Bali não encontrada');
}

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const todayKey = () => new Date().toISOString().slice(0, 10);
const uid = () => crypto.randomUUID?.() || String(Date.now());
const store = (key, value) => localStorage.setItem(`aurora_${session.id}_${key}`, JSON.stringify(value));
const read = (key, fallback = []) => JSON.parse(localStorage.getItem(`aurora_${session.id}_${key}`) || JSON.stringify(fallback));
const escapeHTML = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

$('#profileName').textContent = session.name;
$('#avatar').textContent = session.name.charAt(0).toUpperCase();
$('#greeting').textContent = `Olá, ${session.name.split(' ')[0]}`;
const date = new Date();
$('#dateText').textContent = date.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
const quotes = ['Faça o possível hoje e permita-se descansar.','Um passo pequeno também é progresso.','Seu ritmo é válido. Respeite suas necessidades.','Você merece cuidado, inclusive nos dias comuns.','Hoje é um bom dia para respirar com calma.'];
$('#welcomeQuote').textContent = quotes[Math.floor(Math.random() * quotes.length)];

const navItems = $$('[data-view]');
function showView(name) {
  $$('.view').forEach(view => view.classList.remove('active'));
  $(`#view-${name}`)?.classList.add('active');
  $$('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.view === name));
  if (window.innerWidth < 821) $('.chat-panel').classList.remove('open');
  if (name === 'monitoramento') renderMoodHistory();
}
navItems.forEach(item => item.addEventListener('click', () => showView(item.dataset.view)));

const savedColor = localStorage.getItem('aurora_theme') || 'blue';
function applyTheme(name) {
  const colors = { blue:'#bddaf0', pink:'#f4c2d1', purple:'#cbc0df', yellow:'#f5dfa4', green:'#bcdccb' };
  if (!colors[name]) return;
  document.documentElement.style.setProperty('--accent', colors[name]);
  localStorage.setItem('aurora_theme', name);
  $$('.color-options button').forEach(button => {
    const selected = button.dataset.color === name;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}
applyTheme(savedColor);
$$('.color-options button').forEach(button => button.addEventListener('click', () => applyTheme(button.dataset.color)));

async function getWeather(lat, lon, label) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&timezone=auto`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Clima indisponível');
    const data = await response.json();
    const codes = {0:'Céu limpo',1:'Pouco nublado',2:'Nublado',3:'Encoberto',45:'Neblina',51:'Garoa',61:'Chuva',71:'Neve',95:'Tempestade'};
    $('#weatherTemp').textContent = `${Math.round(data.current.temperature_2m)}°`;
    $('#weatherCondition').textContent = codes[data.current.weather_code] || 'Condição variável';
    $('#weatherLocation').textContent = label;
    $('#feels').textContent = `${Math.round(data.current.apparent_temperature)}°`;
    $('#humidity').textContent = `${data.current.relative_humidity_2m}%`;
    $('#wind').textContent = `${Math.round(data.current.wind_speed_10m)} km/h`;
  } catch (error) {
    $('#weatherCondition').textContent = 'Não foi possível atualizar o clima.';
  }
}

function locateWeather() {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(position => {
    getWeather(position.coords.latitude, position.coords.longitude, 'Sua localização');
  }, () => {
    $('#weatherCondition').textContent = 'Ative a localização ou pesquise uma cidade.';
  });
}
locateWeather();
$('#weatherSearch').addEventListener('click', async () => {
  const city = prompt('Digite o nome da cidade:');
  if (!city) return;
  $('#weatherCondition').textContent = 'Buscando...';
  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt&format=json`);
    const data = await response.json();
    if (!data.results?.length) throw new Error('Cidade não encontrada');
    const place = data.results[0];
    getWeather(place.latitude, place.longitude, `${place.name}${place.admin1 ? `, ${place.admin1}` : ''}`);
  } catch (error) {
    $('#weatherCondition').textContent = 'Cidade não encontrada.';
  }
});

let selectedMood = 0;
const moodValues = read('moods', []);
const todaysMood = moodValues.find(item => item.date === todayKey());
if (todaysMood) {
  selectedMood = todaysMood.score;
  $('#moodDescription').value = todaysMood.description;
  $(`.emoji-row button[data-score="${selectedMood}"]`)?.classList.add('selected');
}
$$('.emoji-row button').forEach(button => button.addEventListener('click', () => {
  selectedMood = Number(button.dataset.score);
  $$('.emoji-row button').forEach(item => item.classList.remove('selected'));
  button.classList.add('selected');
}));
$('#saveMood').addEventListener('click', () => {
  if (!selectedMood) return alert('Escolha como está sendo seu dia.');
  const moods = read('moods', []);
  const record = { id: uid(), date: todayKey(), score: selectedMood, description: $('#moodDescription').value.trim(), updatedAt: new Date().toISOString() };
  const index = moods.findIndex(item => item.date === record.date);
  if (index >= 0) moods[index] = { ...moods[index], ...record }; else moods.push(record);
  store('moods', moods);
  renderMoodHistory();
  renderCalendar();
  $('#saveMood').textContent = 'Avaliação salva ✓';
  setTimeout(() => $('#saveMood').textContent = 'Salvar avaliação', 1800);
});

function renderMoodHistory() {
  const allMoods = read('moods', []).slice().sort((a, b) => a.date.localeCompare(b.date));
  const period = Number($('#moodPeriod').value);
  let moods = allMoods;
  if (period) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - period + 1);
    const startKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
    moods = allMoods.filter(item => item.date >= startKey && item.date <= todayKey());
  }
  const averageValue = moods.length ? moods.reduce((sum, item) => sum + Number(item.score), 0) / moods.length : 0;
  const average = moods.length ? averageValue.toFixed(1) : '—';
  $('#moodAverage').textContent = average;
  $('#moodCount').textContent = moods.length;
  $('#moodAverageLabel').textContent = moods.length
    ? `Média de ${moods.length} ${moods.length === 1 ? 'avaliação' : 'avaliações'}`
    : 'Salve avaliações para acompanhar sua jornada';
  $('#moodAverageFill').style.width = `${averageValue * 20}%`;

  const moodFaces = ['', '😢', '😕', '😐', '🙂', '😄'];
  const moodNames = ['', 'Muito difícil', 'Difícil', 'Neutro', 'Bem', 'Muito bem'];
  const chart = $('#moodChart');
  if (!moods.length) {
    chart.innerHTML = '<p class="chart-empty">🌱 Suas avaliações aparecerão aqui. Registre seu dia na página inicial.</p>';
  } else {
    const bars = moods.map(item => {
      const score = Math.max(1, Math.min(5, Number(item.score) || 1));
      const dateLabel = new Date(`${item.date}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
      return `<div class="chart-column" title="${escapeHTML(dateLabel)} — ${escapeHTML(moodNames[score])}">
        <div class="chart-bar-wrap"><div class="chart-bar mood-${score}" style="height:${score * 20}%"><span>${moodFaces[score]}</span></div></div>
        <small>${escapeHTML(dateLabel)}</small>
      </div>`;
    }).join('');
    chart.innerHTML = `<div class="chart-scale" aria-hidden="true"><span>5</span><span>4</span><span>3</span><span>2</span><span>1</span></div>
      <div class="chart-plot"><div class="chart-grid-lines" aria-hidden="true"></div>
        <div class="chart-average-line" style="bottom:${averageValue * 20}%"><span>Média ${average}</span></div>
        <div class="chart-columns">${bars}</div>
      </div>`;
  }
  const history = allMoods.slice().reverse();
  $('#moodHistory').innerHTML = history.length ? history.map(item => {
    const score = Math.max(1, Math.min(5, Number(item.score) || 1));
    return `<article class="history-item"><span>${item.date ? new Date(`${item.date}T12:00:00`).toLocaleDateString('pt-BR') : ''}</span> <strong>${moodFaces[score]}</strong><p>${escapeHTML(item.description || 'Nenhuma descrição adicionada.')}</p></article>`;
  }).join('') : '<p>Nenhuma avaliação registrada ainda.</p>';
}
$('#moodPeriod').addEventListener('change', renderMoodHistory);

let calendarDate = new Date();
function reminderOccursOn(reminder, dateKey) {
  if (!reminder.date || dateKey < reminder.date) return false;
  const recurrence = reminder.recurrence || 'Uma vez';
  if (recurrence === 'Diária') return true;
  if (recurrence === 'Semanal') {
    return new Date(`${dateKey}T12:00:00`).getDay() === new Date(`${reminder.date}T12:00:00`).getDay();
  }
  if (recurrence === 'Mensal') {
    return new Date(`${dateKey}T12:00:00`).getDate() === new Date(`${reminder.date}T12:00:00`).getDate();
  }
  return dateKey === reminder.date;
}

async function renderCalendar() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  $('#calendarTitle').textContent = calendarDate.toLocaleDateString('pt-BR', { month:'long', year:'numeric' });
  const first = new Date(year, month, 1);
  const gridStart = new Date(year, month, 1 - first.getDay());
  const calendar = [];
  for (let i = 0; i < 42; i++) {
    const day = new Date(gridStart); day.setDate(gridStart.getDate() + i);
    const key = `${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}`;
    const mood = read('moods', []).find(item => item.date === key);
    const events = [...read('tasks', []).filter(item => item.date === key), ...read('reminders', []).filter(item => reminderOccursOn(item, key)), ...read('appointments', []).filter(item => item.date === key)].length;
    calendar.push(`<button class="day ${day.getMonth() !== month ? 'out' : ''} ${key === todayKey() ? 'today' : ''}" data-date="${key}"><b>${day.getDate()}</b><span class="day-events">${mood ? ['','😢','😕','😐','🙂','😄'][mood.score] : ''}${events ? ' •' : ''}</span></button>`);
  }
  $('#calendarGrid').innerHTML = calendar.join('');
  $$('.day').forEach(day => day.addEventListener('click', () => openAppointment(day.dataset.date)));
}
$('#prevMonth').addEventListener('click', () => { calendarDate.setMonth(calendarDate.getMonth()-1); renderCalendar(); });
$('#nextMonth').addEventListener('click', () => { calendarDate.setMonth(calendarDate.getMonth()+1); renderCalendar(); });
renderCalendar();

function openAppointment(dateKey) {
  const appointments = read('appointments', []);
  const existing = appointments.filter(item => item.date === dateKey);
  showModal('Compromissos do dia', `<p>${new Date(`${dateKey}T12:00:00`).toLocaleDateString('pt-BR', {dateStyle:'full'})}</p>${existing.map(item => `<div class="phone-item"><span>${item.title}</span><button data-delete-app="${item.id}">Excluir</button></div>`).join('')}<label>Descrição<input id="appointmentTitle" placeholder="Ex.: consulta às 14h"></label>`, [{ text:'Adicionar', action: () => { const title=$('#appointmentTitle').value.trim(); if(title){appointments.push({id:uid(),date:dateKey,title});store('appointments',appointments);renderCalendar();closeModal();} } }]);
  $$('[data-delete-app]').forEach(button => button.onclick = () => { store('appointments', appointments.filter(item => item.id !== button.dataset.deleteApp)); renderCalendar(); closeModal(); });
}

function showModal(title, body, actions = []) {
  $('#modalRoot').innerHTML = `<div class="modal-backdrop"><section class="modal"><h2>${title}</h2>${body}<div class="modal-actions">${actions.map((action,index)=>`<button class="primary" data-modal-action="${index}">${action.text}</button>`).join('')}<button id="modalCancel">Fechar</button></div></section></div>`;
  $('#modalCancel').onclick = closeModal;
  actions.forEach((action,index) => $(`[data-modal-action="${index}"]`).onclick = action.action);
}
function closeModal(){ $('#modalRoot').innerHTML = ''; }

function renderTasks(filter='todas') {
  let tasks = read('tasks', []);
  if(filter==='pendentes') tasks=tasks.filter(item=>!item.done);
  if(filter==='concluidas') tasks=tasks.filter(item=>item.done);
  $('#taskList').innerHTML = tasks.length ? tasks.map(item=>`<article class="task-item ${item.done?'done':''}"><input type="checkbox" ${item.done?'checked':''} data-task-check="${escapeHTML(item.id)}" aria-label="Concluir ${escapeHTML(item.title)}"><div><b>${escapeHTML(item.title)}</b><small>${escapeHTML(item.category || 'Pessoal')}${item.date?' • '+escapeHTML(item.date):''}</small></div><button type="button" data-task-delete="${escapeHTML(item.id)}" aria-label="Excluir tarefa ${escapeHTML(item.title)}">×</button></article>`).join('') : '<p>Nenhuma tarefa encontrada.</p>';
  $$('[data-task-check]').forEach(box => box.onchange = () => { const all=read('tasks',[]);const task=all.find(item=>item.id===box.dataset.taskCheck);if(!task)return;task.done=box.checked;store('tasks',all);renderTasks($('.filters button.active')?.dataset.filter); });
  $$('[data-task-delete]').forEach(button=>button.onclick=()=>{store('tasks',read('tasks',[]).filter(item=>item.id!==button.dataset.taskDelete));renderTasks($('.filters button.active')?.dataset.filter);renderCalendar();});
}
$$('.filters button').forEach(button=>button.onclick=()=>{$$('.filters button').forEach(item=>item.classList.remove('active'));button.classList.add('active');renderTasks(button.dataset.filter);});
renderTasks();

$('#addTask').addEventListener('click', () => showModal(
  'Nova tarefa',
  '<label>Tarefa<input id="taskTitle" maxlength="120" required placeholder="Ex.: caminhar por 20 minutos"></label><label>Categoria<input id="taskCategory" maxlength="40" placeholder="Ex.: autocuidado"></label><label>Data<input id="taskDate" type="date"></label>',
  [{ text: 'Adicionar tarefa', action: () => {
    const title = $('#taskTitle').value.trim();
    if (!title) {
      $('#taskTitle').focus();
      return;
    }
    const tasks = read('tasks', []);
    tasks.push({
      id: uid(),
      title,
      category: $('#taskCategory').value.trim() || 'Pessoal',
      date: $('#taskDate').value,
      done: false
    });
    store('tasks', tasks);
    renderTasks($('.filters button.active')?.dataset.filter || 'todas');
    renderCalendar();
    closeModal();
  } }]
));

let editingNoteId = null;
function resetNoteEditor() {
  editingNoteId = null;
  $('#quickNotes').value = '';
  $('#saveNotes').textContent = '💾 Salvar anotação';
  $('#cancelNoteEdit').hidden = true;
}

function renderNotes() {
  const notes = read('quickNotes', []).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  $('#notesList').innerHTML = notes.length ? notes.map(note => `<article class="quick-note">
    <p>${escapeHTML(note.text)}</p>
    <small>${new Date(note.createdAt).toLocaleString('pt-BR')}</small>
    <div class="quick-note-actions">
      <button type="button" data-note-edit="${escapeHTML(note.id)}">Editar</button>
      <button type="button" class="delete-note" data-note-delete="${escapeHTML(note.id)}">Excluir</button>
    </div>
  </article>`).join('') : '<p class="empty-notes">Suas anotações salvas aparecerão aqui.</p>';
  $$('[data-note-edit]').forEach(button => button.onclick = () => {
    const note = read('quickNotes', []).find(item => item.id === button.dataset.noteEdit);
    if (!note) return;
    editingNoteId = note.id;
    $('#quickNotes').value = note.text;
    $('#saveNotes').textContent = '💾 Salvar alterações';
    $('#cancelNoteEdit').hidden = false;
    $('#quickNotes').focus();
  });
  $$('[data-note-delete]').forEach(button => button.onclick = () => {
    store('quickNotes', read('quickNotes', []).filter(item => item.id !== button.dataset.noteDelete));
    if (editingNoteId === button.dataset.noteDelete) resetNoteEditor();
    renderNotes();
  });
}

renderNotes();
$('#saveNotes').addEventListener('click', () => {
  const text = $('#quickNotes').value.trim();
  if (!text) {
    $('#quickNotes').focus();
    return alert('Escreva uma anotação antes de salvar.');
  }
  const notes = read('quickNotes', []);
  if (editingNoteId) {
    const note = notes.find(item => item.id === editingNoteId);
    if (note) {
      note.text = text;
      note.updatedAt = new Date().toISOString();
    }
  } else {
    notes.push({ id: uid(), text, createdAt: new Date().toISOString() });
  }
  store('quickNotes', notes);
  resetNoteEditor();
  renderNotes();
});
$('#cancelNoteEdit').addEventListener('click', resetNoteEditor);

function renderReminders(){
  const reminders=read('reminders',[]);
  $('#reminderList').innerHTML=reminders.length?reminders.map(item=>{
    const times = item.times || (item.time ? [item.time] : []);
    const timeLabel = times.length ? times.join(' • ') : 'Sem horário';
    const recurrence = item.recurrence || 'Uma vez';
    const dateLabel = item.date ? new Date(`${item.date}T12:00:00`).toLocaleDateString('pt-BR') : 'Sem data';
    return `<article class="reminder-item ${item.done?'done':''}">
      <input type="checkbox" ${item.done?'checked':''} data-reminder-check="${escapeHTML(item.id)}" aria-label="Concluir lembrete ${escapeHTML(item.description)}">
      <div><b>${escapeHTML(item.description)}</b><small>${escapeHTML(dateLabel)} · ${escapeHTML(recurrence)} · ${escapeHTML(timeLabel)}</small></div>
      <button type="button" data-reminder-delete="${escapeHTML(item.id)}" aria-label="Excluir lembrete ${escapeHTML(item.description)}">×</button>
    </article>`;
  }).join(''):'<section class="card reminder-empty">🌿 Nenhum lembrete por aqui. Adicione um para organizar seu cuidado.</section>';
  $$('[data-reminder-check]').forEach(box=>box.onchange=()=>{const all=read('reminders',[]);all.find(item=>item.id===box.dataset.reminderCheck).done=box.checked;store('reminders',all);renderReminders();});
  $$('[data-reminder-delete]').forEach(button=>button.onclick=()=>{store('reminders',read('reminders',[]).filter(item=>item.id!==button.dataset.reminderDelete));renderReminders();renderCalendar();});
}
renderReminders();
$('#addReminder').addEventListener('click',()=>{
  showModal('Novo lembrete',`
    <label>O que você quer lembrar?<input id="reminderDescription" maxlength="120" placeholder="Ex.: tomar um remédio" required></label>
    <label>Para qual dia?<input id="reminderDate" type="date" min="${todayKey()}" required></label>
    <label>Repetição<select id="reminderRecurrence"><option value="Uma vez">Só uma vez</option><option value="Semanal">Toda semana</option><option value="Mensal">Todo mês</option><option value="Diária">Todos os dias</option></select></label>
    <div id="reminderTimes" class="reminder-time-list"><label class="reminder-time-field">Horário 1<input type="time" data-reminder-time required></label></div>
    <button type="button" class="add-time-button" id="addReminderTime">＋ Adicionar outro horário</button>`,
    [{text:'Salvar lembrete',action:()=>{
      const description=$('#reminderDescription').value.trim();
      const date=$('#reminderDate').value;
      const times=$$('[data-reminder-time]').map(input=>input.value).filter(Boolean);
      if(!description||!date||!times.length){
        alert('Preencha o lembrete, o dia e pelo menos um horário.');
        return;
      }
      const all=read('reminders',[]);
      all.push({id:uid(),description,date,times,recurrence:$('#reminderRecurrence').value,done:false});
      store('reminders',all);
      renderReminders();
      renderCalendar();
      closeModal();
    }}]
  );
  const refreshTimeButtons=()=>{
    const fields=$$('.reminder-time-field',$('#modalRoot'));
    fields.forEach(field=>{
      let remove=field.querySelector('[data-remove-reminder-time]');
      if(!remove){
        remove=document.createElement('button');
        remove.type='button';
        remove.className='remove-time-button';
        remove.dataset.removeReminderTime='';
        remove.setAttribute('aria-label','Remover horário');
        remove.textContent='×';
        field.appendChild(remove);
      }
      remove.hidden=fields.length===1;
      remove.onclick=()=>{field.remove();refreshTimeButtons();};
    });
    fields.forEach((field,index)=>{field.firstChild.textContent=`Horário ${index+1}`;});
  };
  $('#addReminderTime').onclick=()=>{
    const field=document.createElement('label');
    field.className='reminder-time-field';
    field.append(`Horário ${$$('.reminder-time-field',$('#modalRoot')).length+1}`);
    const input=document.createElement('input');
    input.type='time';
    input.dataset.reminderTime='';
    input.required=true;
    field.appendChild(input);
    $('#reminderTimes').appendChild(field);
    refreshTimeButtons();
  };
  refreshTimeButtons();
});

$('#waterEnabled').checked=read('waterEnabled',false);
function renderWaterTimes(){const times=read('waterTimes',['08:00','12:00','18:00']);$('#waterTimes').innerHTML=times.map((time,index)=>`<input type="time" value="${time}" data-water-time="${index}">`).join('')+'<button class="primary" id="addWaterTime">+ horário</button>';$$('[data-water-time]').forEach(input=>input.onchange=()=>{const all=read('waterTimes',['08:00','12:00','18:00']);all[Number(input.dataset.waterTime)]=input.value;store('waterTimes',all);});$('#addWaterTime').onclick=()=>{const all=read('waterTimes',['08:00','12:00','18:00']);all.push('20:00');store('waterTimes',all);renderWaterTimes();};}
renderWaterTimes();
$('#waterEnabled').onchange=async()=>{store('waterEnabled',$('#waterEnabled').checked);if($('#waterEnabled').checked&&'Notification'in window){const permission=await Notification.requestPermission();if(permission!=='granted')alert('Autorize as notificações para ativar os lembretes de água.');}};

$('#emergencyList').innerHTML=[['Polícia Militar','190'],['SAMU','192'],['Bombeiros','193'],['Defesa Civil','199'],['Polícia Civil','197'],['Central da Mulher','180'],['Direitos Humanos','100']].map(([name,number])=>`<div class="phone-item"><span><strong>${name}</strong><small>${number}</small></span><a class="call-button" href="tel:${number}" aria-label="Ligar para ${name}, número ${number}">📞 Ligar</a></div>`).join('');
const professions=[['🩺','Médico','Avalia sinais, doenças e orienta exames e tratamentos gerais.'],['💉','Enfermeiro','Cuida de procedimentos, prevenção, vacinação e acompanhamento.'],['🫶','Psicólogo','Apoia questões emocionais e comportamentais por meio da psicoterapia.'],['🧠','Psiquiatra','Médico especializado em saúde mental e avaliação de tratamentos.'],['💊','Farmacêutico','Orienta sobre medicamentos, uso seguro e possíveis interações.'],['🌿','Fisioterapeuta','Ajuda na recuperação do movimento e da função física.'],['🥗','Nutricionista','Orienta alimentação conforme necessidades e objetivos de saúde.'],['🦷','Dentista','Cuida da saúde oral, prevenção e tratamento dos dentes e gengivas.'],['🗣️','Fonoaudiólogo','Atua na comunicação, fala, linguagem, voz e deglutição.'],['🧩','Terapeuta ocupacional','Favorece autonomia nas atividades cotidianas e participação social.'],['🤝','Assistente social','Orienta sobre direitos, serviços públicos e inclusão social.']];
$('#professionList').innerHTML=professions.map(([icon,name,description])=>`<article class="card profession-card"><span class="profession-icon" aria-hidden="true">${icon}</span><h3>${name}</h3><p>${description}</p></article>`).join('');

// ================================================================
// CHAT INTELIGENTE — ESSÊNCIA BALI
// O navegador envia mensagens ao servidor. A chave Gemini permanece
// protegida em process.env.GEMINI_API_KEY e nunca aparece no site.
// ================================================================
const chatHistory = JSON.parse(localStorage.getItem(`aurora_${session.id}_chat`) || '[]');

function renderStoredChat() {
  const container = $('#chatMessages');
  container.innerHTML = '';
  if (!chatHistory.length) {
    container.innerHTML = '<article class="assistant"><p>🌿 Olá! Posso ajudar com organização, estudos, bem-estar e dúvidas gerais. Como posso acolher seu dia?</p></article>';
    return;
  }
  chatHistory.slice(-30).forEach(item => {
    container.insertAdjacentHTML('beforeend', `<article class="${item.role === 'model' ? 'assistant' : 'user'}"><p>${escapeChatText(item.text)}</p></article>`);
  });
  container.scrollTop = container.scrollHeight;
}

function escapeChatText(text) {
  const element = document.createElement('div');
  element.textContent = text;
  return element.innerHTML;
}

renderStoredChat();
$('#chatForm').onsubmit = async (event) => {
  event.preventDefault();
  const input = $('#chatText');
  const text = input.value.trim();
  if (!text) return;

  chatHistory.push({ role: 'user', text });
  $('#chatMessages').insertAdjacentHTML('beforeend', `<article class="user"><p>${escapeChatText(text)}</p></article>`);
  input.value = '';

  const waitingId = `waiting-${Date.now()}`;
  $('#chatMessages').insertAdjacentHTML('beforeend', `<article class="assistant" id="${waitingId}"><p>🌸 Pensando com carinho...</p></article>`);
  $('#chatMessages').scrollTop = $('#chatMessages').scrollHeight;

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, history: chatHistory.slice(-12, -1) })
    });
    const data = await response.json();
    const answer = response.ok ? data.answer : `⚠️ ${data.error || 'Não consegui conversar agora.'}`;
    document.getElementById(waitingId)?.remove();
    chatHistory.push({ role: 'model', text: answer });
    localStorage.setItem(`aurora_${session.id}_chat`, JSON.stringify(chatHistory.slice(-60)));
    $('#chatMessages').insertAdjacentHTML('beforeend', `<article class="assistant"><p>${escapeChatText(answer).replace(/\n/g, '<br>')}</p></article>`);
  } catch (error) {
    document.getElementById(waitingId)?.remove();
    $('#chatMessages').insertAdjacentHTML('beforeend', '<article class="assistant"><p>🌙 Não consegui conectar ao assistente. Verifique o servidor e tente novamente.</p></article>');
  }
  $('#chatMessages').scrollTop = $('#chatMessages').scrollHeight;
};

$('#profileForm').addEventListener('submit',async event=>{event.preventDefault();const users=JSON.parse(localStorage.getItem('aurora_users')||'[]');const user=users.find(item=>item.id===session.id);if(!user)return;user.name=$('#editName').value.trim()||user.name;user.email=$('#editEmail').value.trim()||user.email;if($('#editPassword').value){const encoder=new TextEncoder();const salt=crypto.randomUUID?crypto.randomUUID():String(Date.now());const key=await crypto.subtle.importKey('raw',encoder.encode($('#editPassword').value),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:encoder.encode(salt),iterations:100000,hash:'SHA-256'},key,256);user.passwordSalt=salt;user.passwordHash=Array.from(new Uint8Array(bits),byte=>byte.toString(16).padStart(2,'0')).join('');}localStorage.setItem('aurora_users',JSON.stringify(users));session.name=user.name;session.email=user.email;localStorage.setItem('aurora_session',JSON.stringify(session));$('#profileName').textContent=session.name;$('#avatar').textContent=session.name[0].toUpperCase();$('#greeting').textContent=`Olá, ${session.name.split(' ')[0]}`;alert('Perfil atualizado.');});
const savedUser=(JSON.parse(localStorage.getItem('aurora_users')||'[]').find(item=>item.id===session.id)||{});$('#editName').value=savedUser.name||session.name;$('#editEmail').value=savedUser.email||session.email;
$('#deleteAccount').onclick=()=>{if(confirm('Excluir sua conta e todos os dados do Aurora neste dispositivo?')){let users=JSON.parse(localStorage.getItem('aurora_users')||'[]');users=users.filter(item=>item.id!==session.id);localStorage.setItem('aurora_users',JSON.stringify(users));Object.keys(localStorage).filter(key=>key.startsWith(`aurora_${session.id}_`)).forEach(key=>localStorage.removeItem(key));localStorage.removeItem('aurora_session');location.href='login.html';}};

$('#globalSearch').addEventListener('input',event=>{const value=event.target.value.toLowerCase();$$('.view.active button,.view.active article').forEach(el=>{el.style.display=!value||el.textContent.toLowerCase().includes(value)?'':'none';});});

// BOTÃO VOLTAR AO LOGIN
// Encerra a sessão atual e leva o usuário diretamente para a tela de login.
$('#backToHome')?.addEventListener('click', () => {
  localStorage.removeItem('aurora_session');
  window.location.href = 'login.html';
});

$('#openInfinity').onclick = () => {
  showView('jogos');
  $('#gameArea').hidden = false;

  let rotations = Array.from({ length: 36 }, () => Math.floor(Math.random() * 4));
  const targets = Array.from({ length: 36 }, (_, index) => index % 4);

  function renderLoop() {
    const completed = rotations.filter((rotation, index) => rotation === targets[index]).length;
    $('#gameArea').innerHTML = `
      <h2>🌀 Infinity Loop</h2>
      <p>Gire as peças até deixar todas alinhadas. Não há tempo nem punição.</p>
      <div class="game-progress"><span>Peças alinhadas</span><strong>${completed} / 36</strong></div>
      <div class="dots-board" id="loopBoard"></div>
      <div class="game-actions"><button class="primary" id="restartLoop">🌸 Embaralhar novamente</button></div>`;

    const board = $('#loopBoard');
    rotations.forEach((rotation, index) => {
      const piece = document.createElement('button');
      piece.type = 'button';
      piece.className = `loop-piece ${rotation === targets[index] ? 'correct' : ''}`;
      piece.textContent = ['⌜','⌝','⌟','⌞'][rotation];
      piece.setAttribute('aria-label', `Peça ${index + 1}`);
      piece.onclick = () => {
        rotations[index] = (rotations[index] + 1) % 4;
        renderLoop();
        if (rotations.every((value, pieceIndex) => value === targets[pieceIndex])) {
          setTimeout(() => alert('🌈 Caminhos alinhados! Você fez uma linda pausa.'), 80);
        }
      };
      board.appendChild(piece);
    });

    $('#restartLoop').onclick = () => {
      rotations = Array.from({ length: 36 }, () => Math.floor(Math.random() * 4));
      renderLoop();
    };
  }

  renderLoop();
};

$('#openDots').onclick = () => {
  showView('jogos');
  $('#gameArea').hidden = false;

  const colors = ['#bddaf0', '#f4c2d1', '#f5dfa4', '#bcdccb', '#cbc0df'];
  let dots = Array.from({ length: 36 }, () => colors[Math.floor(Math.random() * colors.length)]);
  let removed = 0;
  const goal = 18;

  function findCluster(startIndex) {
    const color = dots[startIndex];
    if (!color) return [];
    const found = new Set();
    const stack = [startIndex];

    while (stack.length) {
      const index = stack.pop();
      if (found.has(index) || dots[index] !== color) continue;
      found.add(index);
      const row = Math.floor(index / 6);
      const column = index % 6;
      if (row > 0) stack.push(index - 6);
      if (row < 5) stack.push(index + 6);
      if (column > 0) stack.push(index - 1);
      if (column < 5) stack.push(index + 1);
    }
    return [...found];
  }

  function renderDots() {
    $('#gameArea').innerHTML = `
      <h2>✨ Two Dots</h2>
      <p>Toque em um grupo de pontos iguais. Remova pontos delicadamente até alcançar a meta.</p>
      <div class="game-progress"><span>Pontos reunidos</span><strong>${removed} / ${goal}</strong></div>
      <div class="dots-board" id="dotsBoard"></div>
      <div class="game-actions"><button class="primary" id="restartDots">🌼 Novo tabuleiro</button></div>`;

    const board = $('#dotsBoard');
    dots.forEach((color, index) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'two-dot';
      dot.style.background = color || 'transparent';
      dot.style.opacity = color ? '1' : '0';
      dot.setAttribute('aria-label', `Ponto ${index + 1}`);

      dot.onclick = () => {
        if (!dots[index]) return;
        const cluster = findCluster(index);
        if (cluster.length < 2) {
          dot.classList.add('selected');
          setTimeout(() => dot.classList.remove('selected'), 180);
          return;
        }

        cluster.forEach(dotIndex => dots[dotIndex] = null);
        removed += cluster.length;
        renderDots();

        if (removed >= goal) {
          setTimeout(() => alert('🌻 Meta concluída! Seu momento foi leve e gentil.'), 80);
        }
      };
      board.appendChild(dot);
    });

    $('#restartDots').onclick = () => {
      dots = Array.from({ length: 36 }, () => colors[Math.floor(Math.random() * colors.length)]);
      removed = 0;
      renderDots();
    };
  }

  renderDots();
};

// 工心小屋主界面：课程切换、对话历史和随堂小测。
(function () {
  'use strict';

  const COURSES = window.COURSES || [];
  const KEYS = {
    selected: 'engpsy_house_selected_week_v1',
    conversations: 'engpsy_house_conversations_v1',
    current: 'engpsy_house_current_chat_v1',
    quizzes: 'engpsy_house_quizzes_v1'
  };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const storage = {
    get(key, fallback) {
      try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
      } catch (_) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* local storage may be disabled */ }
    }
  };

  let selectedId = storage.get(KEYS.selected, 'W01');
  if (!COURSES.some(c => c.id === selectedId)) selectedId = 'W01';
  let conversations = storage.get(KEYS.conversations, []);
  if (!Array.isArray(conversations)) conversations = [];
  let currentChatId = storage.get(KEYS.current, '');
  let quizProgress = storage.get(KEYS.quizzes, {});
  if (!quizProgress || typeof quizProgress !== 'object' || Array.isArray(quizProgress)) quizProgress = {};
  let waiting = false;

  function course(id = selectedId) {
    return COURSES.find(c => c.id === id) || COURSES[0];
  }

  function escapeText(value) {
    return String(value || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function selectCourse(id, render = true) {
    selectedId = course(id).id;
    storage.set(KEYS.selected, selectedId);
    if (render) renderCourse();
  }

  function showView(name) {
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
    $$('.main-nav [data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === name));
    if (name === 'courses') renderCourse();
    if (name === 'chat') {
      closeHistory();
      ensureConversation();
      renderChat();
      setTimeout(() => $('#chatInput')?.focus(), 40);
    }
    if (name === 'quiz') {
      $('#quizCourse').value = selectedId;
      renderQuiz();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderCourseMenus() {
    $('#homeWeeks').innerHTML = COURSES.map(c =>
      `<button type="button" class="week-tile" data-course="${c.id}"><span>${c.id}</span><b>${c.title}</b></button>`
    ).join('');
    $('#courseNav').innerHTML = COURSES.map(c =>
      `<button type="button" data-course="${c.id}"><span>${c.id}</span><b>${c.title}</b></button>`
    ).join('');
    const options = COURSES.map(c => `<option value="${c.id}">${c.id} · ${c.title}</option>`).join('');
    $('#chatCourse').insertAdjacentHTML('beforeend', options);
    $('#quizCourse').innerHTML = options;
  }

  function renderCourse() {
    const c = course();
    $('#courseId').textContent = c.id;
    $('#courseTitle').textContent = c.title;
    $('#courseSummary').textContent = c.summary;
    $('#courseGoals').innerHTML = c.objectives.map((goal, index) =>
      `<div class="goal"><i>${index + 1}</i><span>${goal}</span></div>`
    ).join('');
    $('#conceptGrid').innerHTML = c.concepts.map((item, index) =>
      `<article class="concept-card"><small>0${index + 1}</small><h3>${item.n}</h3><p>${item.d}</p><blockquote>${item.e}</blockquote></article>`
    ).join('');
    $('#coursePrompts').innerHTML = c.prompts.map(p => `<button type="button" data-prompt="${encodeURIComponent(p)}">${p}</button>`).join('');
    $$('#courseNav [data-course]').forEach(b => b.classList.toggle('active', b.dataset.course === c.id));
    const index = COURSES.findIndex(item => item.id === c.id);
    $('#prevWeek').disabled = index === 0;
    $('#nextWeek').disabled = index === COURSES.length - 1;
  }

  function moveCourse(step) {
    const index = COURSES.findIndex(c => c.id === selectedId);
    const next = COURSES[index + step];
    if (next) selectCourse(next.id);
  }

  function openChatWithPrompt(prompt, weekId = selectedId) {
    selectCourse(weekId, false);
    $('#chatCourse').value = weekId;
    renderQuickPrompts();
    showView('chat');
    $('#chatInput').value = prompt || '';
    $('#chatInput').focus();
  }

  function saveConversations() {
    conversations = conversations
      .filter(c => c && c.id && Array.isArray(c.messages))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .slice(0, 25);
    storage.set(KEYS.conversations, conversations);
    storage.set(KEYS.current, currentChatId);
  }

  function currentConversation() {
    return conversations.find(c => c.id === currentChatId);
  }

  function createConversation(force = false) {
    const current = currentConversation();
    if (!force && current) return current;
    if (force && current && current.messages.length === 0) return current;
    const now = Date.now();
    const conversation = {
      id: 'c' + now.toString(36) + Math.random().toString(36).slice(2, 6),
      session: window.newSession(), title: '新对话', createdAt: now, updatedAt: now, messages: []
    };
    conversations.unshift(conversation);
    currentChatId = conversation.id;
    saveConversations();
    return conversation;
  }

  function ensureConversation() {
    if (!currentConversation()) createConversation();
  }

  function formatTime(timestamp) {
    if (!timestamp) return '';
    const d = new Date(timestamp);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
  }

  function renderHistory() {
    const nonEmpty = conversations.filter(c => c.messages.length > 0);
    $('#historyEmpty').hidden = nonEmpty.length > 0;
    $('#historyList').innerHTML = nonEmpty.map(c =>
      `<div class="history-item${c.id === currentChatId ? ' active' : ''}" data-chat="${c.id}" role="button" tabindex="0">
        <b>${escapeText(c.title || '新对话')}</b><small>${formatTime(c.updatedAt)}</small>
        <button class="delete-chat" type="button" data-delete="${c.id}" aria-label="删除这段对话">×</button>
      </div>`
    ).join('');
  }

  function renderChat() {
    ensureConversation();
    renderHistory();
    const c = currentConversation();
    const log = $('#log');
    if (!c.messages.length) {
      log.innerHTML = '<div class="empty-chat">你好，我是小工。<br>你可以问一个概念，也可以把真实界面或学习困惑交给我一起分析。</div>';
    } else {
      log.innerHTML = c.messages.map(message => {
        const role = message.role === 'user' ? 'user' : 'bot';
        const meta = message.role === 'assistant' && message.latency ? `<div class="meta">回答耗时 ${(message.latency / 1000).toFixed(1)} 秒</div>` : '';
        return `<div class="msg ${role}">${window.renderReply(message.content)}${meta}</div>`;
      }).join('');
    }
    log.scrollTop = log.scrollHeight;
  }

  function renderQuickPrompts() {
    const value = $('#chatCourse').value;
    const prompts = value === 'ALL'
      ? ['工程心理学主要研究什么？', '帮我区分两个易混概念。', '请用工程心理学分析一个界面。']
      : course(value).prompts;
    $('#quickPrompts').innerHTML = prompts.map(p => `<button type="button" data-prompt="${encodeURIComponent(p)}">${p}</button>`).join('');
  }

  async function sendMessage(text) {
    const content = String(text || '').trim();
    if (!content || waiting) return;
    ensureConversation();
    const c = currentConversation();
    c.messages.push({ role: 'user', content });
    if (c.messages.filter(m => m.role === 'user').length === 1) c.title = content.replace(/\s+/g, ' ').slice(0, 18) || '新对话';
    c.updatedAt = Date.now();
    saveConversations();
    renderChat();
    $('#chatInput').value = '';
    waiting = true;
    $('#sendBtn').disabled = true;
    const log = $('#log');
    const thinking = document.createElement('div');
    thinking.className = 'msg bot';
    thinking.innerHTML = '<span class="thinking">小工正在想 <i></i><i></i><i></i></span>';
    log.appendChild(thinking);
    log.scrollTop = log.scrollHeight;

    try {
      const payload = c.messages.map(({ role, content: messageContent }) => ({ role, content: messageContent }));
      const result = await window.askAgent(payload, { session: c.session || (c.session = window.newSession()) });
      c.messages.push({ role: 'assistant', content: result.reply, logId: result.log_id || '', latency: result.latency_ms || 0 });
      c.updatedAt = Date.now();
      saveConversations();
      renderChat();
    } catch (error) {
      thinking.remove();
      const err = document.createElement('div');
      err.className = 'msg err';
      err.textContent = '这次没有发送成功：' + (error.message || '未知错误') + '。你的问题已经保留，可以稍后重试。';
      log.appendChild(err);
      log.scrollTop = log.scrollHeight;
    } finally {
      waiting = false;
      $('#sendBtn').disabled = false;
      $('#chatInput').focus();
    }
  }

  function deleteConversation(id) {
    conversations = conversations.filter(c => c.id !== id);
    if (currentChatId === id) currentChatId = conversations[0]?.id || '';
    if (!currentChatId) createConversation();
    saveConversations();
    renderChat();
  }

  function closeHistory() {
    $('#historyPanel').classList.remove('open');
    $('#historyToggle').setAttribute('aria-expanded', 'false');
  }

  function renderQuiz() {
    const id = $('#quizCourse').value || selectedId;
    selectCourse(id, false);
    const c = course(id);
    const done = quizProgress[id];
    $('#quizWeekLabel').textContent = `${c.id} · ${c.title}`;
    $('#quizDone').textContent = done ? (done.correct ? '已答对' : '已作答') : '未作答';
    $('#quizQuestion').textContent = c.quiz.q;
    $('#quizFeedback').hidden = true;
    $('#quizFeedback').textContent = '';
    $('#quizOptions').innerHTML = c.quiz.options.map((option, index) =>
      `<button type="button" data-option="${index}">${String.fromCharCode(65 + index)}. ${option}</button>`
    ).join('');
    renderProgress();
  }

  function answerQuiz(index) {
    const c = course($('#quizCourse').value);
    const correct = index === c.quiz.answer;
    quizProgress[c.id] = { correct, answer: index, at: Date.now() };
    storage.set(KEYS.quizzes, quizProgress);
    $$('#quizOptions button').forEach((button, i) => {
      button.disabled = true;
      if (i === c.quiz.answer) button.classList.add('correct');
      if (i === index && !correct) button.classList.add('wrong');
    });
    const feedback = $('#quizFeedback');
    feedback.hidden = false;
    feedback.innerHTML = `<b>${correct ? '答对了。' : '再辨析一下。'}</b> ${escapeText(c.quiz.explain)}`;
    $('#quizDone').textContent = correct ? '已答对' : '已作答';
    renderProgress();
  }

  function renderProgress() {
    $('#progressDots').innerHTML = COURSES.map(c =>
      `<span class="progress-dot${quizProgress[c.id] ? ' done' : ''}" title="${c.title}">${c.id.replace('W0', 'W')}</span>`
    ).join('');
  }

  function bindEvents() {
    document.addEventListener('click', event => {
      const viewButton = event.target.closest('[data-view]');
      if (viewButton) showView(viewButton.dataset.view);
      const weekButton = event.target.closest('#homeWeeks [data-course], #courseNav [data-course]');
      if (weekButton) { selectCourse(weekButton.dataset.course); showView('courses'); }
      const promptButton = event.target.closest('[data-prompt]');
      if (promptButton) {
        const focus = $('#chatCourse').value === 'ALL' ? selectedId : $('#chatCourse').value;
        openChatWithPrompt(decodeURIComponent(promptButton.dataset.prompt), focus);
      }
    });

    $('#prevWeek').addEventListener('click', () => moveCourse(-1));
    $('#nextWeek').addEventListener('click', () => moveCourse(1));
    $('#askWeek').addEventListener('click', () => openChatWithPrompt('', selectedId));
    $('#quizWeek').addEventListener('click', () => { $('#quizCourse').value = selectedId; showView('quiz'); });
    $('#chatCourse').addEventListener('change', renderQuickPrompts);
    $('#quizCourse').addEventListener('change', renderQuiz);
    $('#quizOptions').addEventListener('click', event => {
      const button = event.target.closest('[data-option]');
      if (button) answerQuiz(Number(button.dataset.option));
    });
    $('#quizAsk').addEventListener('click', () => {
      const c = course($('#quizCourse').value);
      openChatWithPrompt(`我还没理解这道题：“${c.quiz.q}” 请不要直接重复答案，换一个例子解释。`, c.id);
    });

    $('#chatForm').addEventListener('submit', event => { event.preventDefault(); sendMessage($('#chatInput').value); });
    $('#chatInput').addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); $('#chatForm').requestSubmit(); }
    });
    $('#newChat').addEventListener('click', () => { createConversation(true); renderChat(); closeHistory(); $('#chatInput').focus(); });
    $('#historyList').addEventListener('click', event => {
      const remove = event.target.closest('[data-delete]');
      if (remove) { event.stopPropagation(); deleteConversation(remove.dataset.delete); return; }
      const item = event.target.closest('[data-chat]');
      if (item) { currentChatId = item.dataset.chat; saveConversations(); renderChat(); closeHistory(); }
    });
    $('#historyList').addEventListener('keydown', event => {
      if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-chat]')) {
        event.preventDefault(); currentChatId = event.target.dataset.chat; saveConversations(); renderChat(); closeHistory();
      }
    });
    $('#historyToggle').addEventListener('click', () => {
      const open = $('#historyPanel').classList.toggle('open');
      $('#historyToggle').setAttribute('aria-expanded', String(open));
    });

    const modal = $('#privacyModal');
    const closeModal = () => { modal.hidden = true; };
    $('#privacyBtn').addEventListener('click', () => { modal.hidden = false; });
    $('#privacyClose').addEventListener('click', closeModal);
    $('#privacyOk').addEventListener('click', closeModal);
    modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') { closeModal(); closeHistory(); } });
  }

  function init() {
    renderCourseMenus();
    renderCourse();
    $('#chatCourse').value = 'ALL';
    $('#quizCourse').value = selectedId;
    renderQuickPrompts();
    renderQuiz();
    ensureConversation();
    renderChat();
    $('#versionText').textContent = window.CONFIG?.VERSION || 'dev';
    bindEvents();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

'use strict';

/* ========================
   STATE
======================== */
const state = {
  currentIndex: -1,
  isPlaying: false,
  audio: new Audio(),
  playlist: [],
  isDraggingProgress: false,
  isShuffle: false,
  isRepeat: false,
};

const ARM_REST  = 30;
const ARM_START = 15;
const ARM_END   =  2;

/* ========================
   DOM REFS
======================== */
const $ = id => document.getElementById(id);

const vinyl          = $('vinyl-record');
const tonearm        = $('tonearm-assembly');
const tonearmNeedle  = $('tonearm-needle');
const btnPlay        = $('btn-play');
const btnPrev        = $('btn-prev');
const btnNext        = $('btn-next');
const btnShuffle     = $('btn-shuffle');
const btnRepeat      = $('btn-repeat');
const btnClear       = $('btn-clear');
const progContainer  = $('progress-container');
const progFill       = $('progress-fill');
const progThumb      = $('progress-thumb');
const timeCurrent    = $('time-current');
const timeTotal      = $('time-total');
const timeBarCurrent = $('time-bar-current');
const timeBarTotal   = $('time-bar-total');
const volSlider      = $('volume-slider');
const playlistEl     = $('playlist');
const songTitle      = $('song-title');
const songDot        = $('song-dot');
const labelTitle     = $('label-title');
const labelSubtitle  = $('label-subtitle');
const playlistCount  = $('playlist-count');
const fileInput      = $('file-input');
const dropzone       = $('upload-btn');

/* ========================
   DEMO TRACKS
======================== */
const DEMO_TRACKS = [
  {
    title:  'Maple Leaf Rag',
    artist: 'Scott Joplin',
    album:  'Classic Ragtime',
    src:    'https://ia800501.us.archive.org/8/items/MapleLeafRag/MapleLeafRag.mp3',
  },
  {
    title:  'In the Hall of the Mountain King',
    artist: 'Edvard Grieg',
    album:  'Peer Gynt Suite',
    src:    'https://archive.org/download/16EdvardGriegPeerGyntInTheHallOfTheMountainKing1875/16%20Edvard%20Grieg%20-%20Peer%20Gynt%20In%20The%20Hall%20Of%20The%20Mountain%20King%2C1875.mp3',
  },
  {
    title:  'Für Elise',
    artist: 'Ludwig van Beethoven',
    album:  'Piano Works',
    src:    'https://archive.org/download/FurEliseLudwigVanBeethoven/fur%20elise%20%28Ludwig%20van%20Beethoven%29.mp3',
  },
];

/* ========================
   AUDIO ENGINE
======================== */
function loadTrack(index) {
  if (index < 0 || index >= state.playlist.length) return;
  const track = state.playlist[index];
  state.currentIndex = index;

  state.audio.src = track.src;
  state.audio.load();

  songTitle.textContent     = track.title  || 'Sin título';
  labelTitle.textContent    = track.title  || 'VINYL';
  labelSubtitle.textContent = track.artist || '';

  setProgress(0);
  setAllTimes('0:00', '0:00');
  setActiveTrack(index);
}

function play() {
  if (state.currentIndex < 0 && state.playlist.length > 0) loadTrack(0);
  if (state.currentIndex < 0) return;

  state.audio.play().then(() => {
    state.isPlaying = true;
    vinyl.classList.add('playing');
    tonearm.classList.add('playing');
    if (songDot) songDot.classList.add('playing');
    btnPlay.querySelector('.icon-play').style.display  = 'none';
    btnPlay.querySelector('.icon-pause').style.display = '';
    armToPlayPosition(state.audio.currentTime / (state.audio.duration || 1));
    updatePlaylistPlayingState();
  }).catch(err => console.warn('Audio play failed:', err));
}

function pause() {
  state.audio.pause();
  state.isPlaying = false;
  vinyl.classList.remove('playing');
  tonearm.classList.remove('playing');
  if (songDot) songDot.classList.remove('playing');
  btnPlay.querySelector('.icon-play').style.display  = '';
  btnPlay.querySelector('.icon-pause').style.display = 'none';
  updatePlaylistPlayingState();
}

function togglePlayPause() {
  if (state.isPlaying) pause(); else play();
}

function nextTrack() {
  if (state.playlist.length === 0) return;
  let next;
  if (state.isShuffle) {
    do { next = Math.floor(Math.random() * state.playlist.length); }
    while (state.playlist.length > 1 && next === state.currentIndex);
  } else {
    next = (state.currentIndex + 1) % state.playlist.length;
  }
  loadTrack(next);
  play();
}

function prevTrack() {
  if (state.playlist.length === 0) return;
  if (state.audio.currentTime > 3) {
    state.audio.currentTime = 0;
    if (!state.isPlaying) play();
    return;
  }
  const prev = (state.currentIndex - 1 + state.playlist.length) % state.playlist.length;
  loadTrack(prev);
  play();
}

/* ========================
   TONEARM
======================== */
function setTonearmAngle(deg, withTransition = false) {
  if (withTransition) {
    tonearm.style.transition = 'transform 0.8s cubic-bezier(0.4, 0, 0.2, 1)';
    setTimeout(() => { tonearm.style.transition = ''; }, 850);
  } else {
    tonearm.style.transition = '';
  }
  tonearm.style.transform = `rotate(${deg}deg)`;
}

const calcArmAngle = p => ARM_START + (ARM_END - ARM_START) * p;

function armToRestPosition() {
  tonearm.style.transition = 'transform 1.2s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
  tonearm.style.transform  = `rotate(${ARM_REST}deg)`;
  setTimeout(() => { tonearm.style.transition = ''; }, 1250);
}

function armToPlayPosition(progress = 0) {
  setTonearmAngle(calcArmAngle(progress), true);
}

function updateTonearm(progress) {
  tonearm.style.transition = '';
  tonearm.style.transform  = `rotate(${calcArmAngle(progress)}deg)`;
}

/* ========================
   PROGRESS BAR
======================== */
function setProgress(fraction) {
  const pct = Math.max(0, Math.min(1, fraction)) * 100;
  progFill.style.width = pct + '%';
  progThumb.style.left = pct + '%';
}

function setAllTimes(current, total) {
  timeCurrent.textContent    = current;
  timeTotal.textContent      = total;
  if (timeBarCurrent) timeBarCurrent.textContent = current;
  if (timeBarTotal)   timeBarTotal.textContent   = total;
}

function updateProgress() {
  const { currentTime, duration } = state.audio;
  if (!duration || isNaN(duration)) return;
  const progress = currentTime / duration;
  setProgress(progress);
  const cur = formatTime(currentTime);
  timeCurrent.textContent = cur;
  if (timeBarCurrent) timeBarCurrent.textContent = cur;
  if (!state.isDraggingProgress) updateTonearm(progress);
}

function seekTo(fraction) {
  const { duration } = state.audio;
  if (!duration || isNaN(duration)) return;
  state.audio.currentTime = fraction * duration;
  setProgress(fraction);
  setTonearmAngle(calcArmAngle(fraction), true);
}

function formatTime(secs) {
  if (!secs || isNaN(secs)) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function initProgressBar() {
  let dragging = false;

  const getFraction = e => {
    const rect = progContainer.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  progContainer.addEventListener('mousedown', e => {
    dragging = true;
    state.isDraggingProgress = true;
    setProgress(getFraction(e));
  });

  document.addEventListener('mousemove', e => {
    if (!dragging) return;
    const f = getFraction(e);
    setProgress(f);
    const t = formatTime(f * (state.audio.duration || 0));
    timeCurrent.textContent = t;
    if (timeBarCurrent) timeBarCurrent.textContent = t;
  });

  document.addEventListener('mouseup', e => {
    if (!dragging) return;
    dragging = false;
    state.isDraggingProgress = false;
    seekTo(getFraction(e));
  });

  progContainer.addEventListener('touchstart', e => {
    dragging = true;
    state.isDraggingProgress = true;
    setProgress(getFraction(e));
  }, { passive: true });

  document.addEventListener('touchmove', e => {
    if (!dragging) return;
    setProgress(getFraction(e));
  }, { passive: true });

  document.addEventListener('touchend', e => {
    if (!dragging) return;
    dragging = false;
    state.isDraggingProgress = false;
    seekTo(getFraction(e));
  });
}

/* ========================
   VOLUME
======================== */
function setVolume(val) {
  state.audio.volume = Math.max(0, Math.min(1, val));
}

/* ========================
   PLAYLIST
======================== */
function renderPlaylist() {
  playlistEl.innerHTML = '';

  if (state.playlist.length === 0) {
    playlistEl.innerHTML = '<li class="playlist-empty">Carga archivos de música o usa los demos</li>';
    playlistCount.textContent = '';
    return;
  }

  playlistCount.textContent = `(${state.playlist.length})`;

  state.playlist.forEach((track, i) => {
    const li = document.createElement('li');
    li.className = 'playlist-item' + (i === state.currentIndex ? ' active' : '');
    li.dataset.index = i;
    li.innerHTML = `
      <span class="playing-bars"><span></span><span></span><span></span></span>
      <div class="track-info">
        <div class="track-title">${escapeHtml(track.title || 'Sin título')}</div>
      </div>
    `;
    li.addEventListener('click', () => { loadTrack(i); play(); });
    playlistEl.appendChild(li);
  });

  updatePlaylistPlayingState();
}

function setActiveTrack(index) {
  document.querySelectorAll('.playlist-item').forEach((li, i) => {
    li.classList.toggle('active', i === index);
  });
}

function updatePlaylistPlayingState() {
  document.querySelectorAll('.playlist-item').forEach((li, i) => {
    const bars = li.querySelector('.playing-bars');
    if (!bars) return;
    if (i === state.currentIndex && state.isPlaying) {
      bars.style.visibility = 'visible';
      li.classList.remove('paused-state');
    } else if (i === state.currentIndex && !state.isPlaying) {
      bars.style.visibility = 'visible';
      li.classList.add('paused-state');
    } else {
      bars.style.visibility = 'hidden';
    }
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ========================
   FILE UPLOAD & DRAG-DROP
======================== */
function processFiles(files) {
  const newTracks = files.map(file => ({
    title:    sanitizeFilename(file.name),
    artist:   'Archivo local',
    album:    'Mis canciones',
    src:      URL.createObjectURL(file),
    _blobUrl: true,
  }));
  state.playlist.push(...newTracks);
  renderPlaylist();
  if (!state.isPlaying && state.currentIndex < 0) {
    loadTrack(state.playlist.length - newTracks.length);
  }
}

function initFileUpload() {
  fileInput.addEventListener('change', e => {
    const files = Array.from(e.target.files);
    if (files.length) processFiles(files);
    fileInput.value = '';
  });
}

function initDragDrop() {
  dropzone.addEventListener('dragover', e => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });

  dropzone.addEventListener('dragleave', e => {
    if (!dropzone.contains(e.relatedTarget)) dropzone.classList.remove('dragover');
  });

  dropzone.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('audio/'));
    if (files.length) processFiles(files);
  });
}

function sanitizeFilename(name) {
  return name
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

/* ========================
   CLEAR PLAYLIST
======================== */
function clearPlaylist() {
  state.playlist.forEach(track => {
    if (track._blobUrl) URL.revokeObjectURL(track.src);
  });
  if (state.isPlaying) pause();
  state.audio.src = '';
  state.currentIndex = -1;
  state.playlist = [];

  armToRestPosition();
  vinyl.classList.remove('playing');
  tonearm.classList.remove('playing');
  if (songDot) songDot.classList.remove('playing');

  setProgress(0);
  songTitle.textContent     = 'Selecciona una canción';
  labelTitle.textContent    = 'VINYL';
  labelSubtitle.textContent = 'PLAYER';
  setAllTimes('0:00', '0:00');
  renderPlaylist();
}

/* ========================
   AUDIO EVENTS
======================== */
function initAudioEvents() {
  const { audio } = state;

  audio.addEventListener('timeupdate', updateProgress);

  audio.addEventListener('loadedmetadata', () => {
    const tot = formatTime(audio.duration);
    timeTotal.textContent = tot;
    if (timeBarTotal) timeBarTotal.textContent = tot;
  });

  audio.addEventListener('ended', () => {
    armToRestPosition();
    vinyl.classList.remove('playing');
    tonearm.classList.remove('playing');
    if (songDot) songDot.classList.remove('playing');
    setTimeout(() => {
      if (state.isRepeat) { state.audio.currentTime = 0; play(); }
      else nextTrack();
    }, 800);
  });

  audio.addEventListener('error', () => {
    console.warn('Error loading audio.');
    songTitle.textContent = 'Error al cargar';
    pause();
    armToRestPosition();
  });

  audio.addEventListener('waiting', () => {
    vinyl.classList.remove('playing');
    tonearm.classList.remove('playing');
  });

  audio.addEventListener('playing', () => {
    if (state.isPlaying) {
      vinyl.classList.add('playing');
      tonearm.classList.add('playing');
    }
  });
}

/* ========================
   SHUFFLE & REPEAT
======================== */
function toggleShuffle() {
  state.isShuffle = !state.isShuffle;
  btnShuffle.classList.toggle('active', state.isShuffle);
}

function toggleRepeat() {
  state.isRepeat = !state.isRepeat;
  btnRepeat.classList.toggle('active', state.isRepeat);
}

/* ========================
   KEYBOARD
======================== */
function initKeyboard() {
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    switch (e.code) {
      case 'Space':      e.preventDefault(); togglePlayPause(); break;
      case 'ArrowRight': e.preventDefault(); seekTo(Math.min(1, (state.audio.currentTime + 10) / (state.audio.duration || 1))); break;
      case 'ArrowLeft':  e.preventDefault(); seekTo(Math.max(0, (state.audio.currentTime - 10) / (state.audio.duration || 1))); break;
      case 'ArrowUp':    e.preventDefault(); volSlider.value = Math.min(1, parseFloat(volSlider.value) + 0.05); setVolume(volSlider.value); break;
      case 'ArrowDown':  e.preventDefault(); volSlider.value = Math.max(0, parseFloat(volSlider.value) - 0.05); setVolume(volSlider.value); break;
      case 'KeyN':       nextTrack(); break;
      case 'KeyP':       prevTrack(); break;
    }
  });
}

/* ========================
   INIT
======================== */
function init() {
  state.playlist = [...DEMO_TRACKS];
  renderPlaylist();

  btnPlay.addEventListener('click', togglePlayPause);
  btnPrev.addEventListener('click', prevTrack);
  btnNext.addEventListener('click', nextTrack);
  btnShuffle.addEventListener('click', toggleShuffle);
  btnRepeat.addEventListener('click', toggleRepeat);
  btnClear.addEventListener('click', clearPlaylist);

  setVolume(parseFloat(volSlider.value));
  volSlider.addEventListener('input', () => setVolume(volSlider.value));

  initProgressBar();
  initFileUpload();
  initDragDrop();
  initAudioEvents();
  initKeyboard();

  loadTrack(0);
}

document.addEventListener('DOMContentLoaded', init);

/* ============================================================
 * 圣诞照片树 · Christmas Photo Tree
 * 核心逻辑：图片管理 + 圣诞树拼贴算法 + 交互
 * ============================================================ */

/* ---------- 主题配置 ---------- */
const THEMES = [
  {
    id: 'classic', name: '经典绿',
    bg: ['#0f5138', '#071f18'],
    tree: ['#2e9e6b', '#0f5e3f'],
    trunk: '#7b4b2a', ring: 'rgba(255,255,255,0.9)',
    star: '#ffd54f',
    lights: ['#ef5350', '#ffca28', '#42a5f5', '#ec407a', '#66bb6a'],
    snow: 'rgba(255,255,255,0.9)',
    gifts: [['#c62828', '#ffe082'], ['#1565c0', '#fff'], ['#2e7d32', '#ffcc80']]
  },
  {
    id: 'midnight', name: '午夜蓝',
    bg: ['#1a2a6c', '#080d2b'],
    tree: ['#26a69a', '#00695c'],
    trunk: '#5d4037', ring: 'rgba(225,245,254,0.92)',
    star: '#fff59d',
    lights: ['#80deea', '#ffffff', '#ffab91', '#ce93d8', '#a5d6a7'],
    snow: 'rgba(225,245,254,0.95)',
    gifts: [['#3949ab', '#fff'], ['#c62828', '#ffe082'], ['#00897b', '#fff']]
  },
  {
    id: 'red', name: '圣诞红',
    bg: ['#b71c1c', '#5d0000'],
    tree: ['#2e9e6b', '#0b5e3d'],
    trunk: '#6d4c41', ring: 'rgba(255,255,255,0.92)',
    star: '#ffd700',
    lights: ['#ffffff', '#ffd54f', '#4fc3f7', '#f8bbd0', '#a5d6a7'],
    snow: 'rgba(255,255,255,0.95)',
    gifts: [['#1565c0', '#fff'], ['#2e7d32', '#ffe082'], ['#6a1b9a', '#fff']]
  },
  {
    id: 'snow', name: '雪白',
    bg: ['#eaf4ec', '#c3ddcc'],
    tree: ['#43a047', '#1b5e20'],
    trunk: '#795548', ring: 'rgba(255,255,255,0.95)',
    star: '#fbc02d',
    lights: ['#e53935', '#fb8c00', '#1e88e5', '#8e24aa', '#00897b'],
    snow: 'rgba(255,255,255,0.95)',
    gifts: [['#c62828', '#ffe082'], ['#1976d2', '#fff'], ['#388e3c', '#fff']]
  },
  {
    id: 'aurora', name: '极光夜',
    bg: ['#4a148c', '#0d1b4c'],
    tree: ['#00897b', '#004d40'],
    trunk: '#4e342e', ring: 'rgba(248,187,208,0.9)',
    star: '#ffd54f',
    lights: ['#f48fb1', '#ffd54f', '#81d4fa', '#ce93d8', '#a5d6a7'],
    snow: 'rgba(248,187,208,0.85)',
    gifts: [['#ad1457', '#ffe082'], ['#4527a0', '#fff'], ['#00695c', '#fff']]
  },
  {
    id: 'candy', name: '糖果粉',
    bg: ['#f8bbd0', '#f06292'],
    tree: ['#ec407a', '#ad1457'],
    trunk: '#8d5524', ring: 'rgba(255,255,255,0.95)',
    star: '#fff59d',
    lights: ['#ffffff', '#ffd54f', '#4fc3f7', '#f8bbd0', '#a5d6a7'],
    snow: 'rgba(255,255,255,0.95)',
    gifts: [['#7e57c2', '#fff'], ['#26a69a', '#ffe082'], ['#ef5350', '#fff']]
  },
  {
    id: 'gold', name: '鎏金夜',
    bg: ['#3e2723', '#1a0f0a'],
    tree: ['#c9a227', '#8d6e12'],
    trunk: '#5d4037', ring: 'rgba(255,224,130,0.9)',
    star: '#ffe082',
    lights: ['#ffd54f', '#ffecb3', '#ffb74d', '#fff59d', '#ffe082'],
    snow: 'rgba(255,224,130,0.8)',
    gifts: [['#b8860b', '#fff'], ['#8d6e63', '#ffd54f'], ['#6d4c41', '#fff']]
  },
  {
    id: 'mint', name: '薄荷绿',
    bg: ['#b2dfdb', '#4db6ac'],
    tree: ['#26a69a', '#00796b'],
    trunk: '#795548', ring: 'rgba(255,255,255,0.95)',
    star: '#ffd54f',
    lights: ['#ffffff', '#ff7043', '#ffca28', '#ec407a', '#42a5f5'],
    snow: 'rgba(255,255,255,0.95)',
    gifts: [['#00897b', '#fff'], ['#e53935', '#ffe082'], ['#5e35b1', '#fff']]
  }
];

/* ---------- 应用状态 ---------- */
const state = {
  photos: [],          // { id, img(HTMLImageElement), url }
  theme: THEMES[0],
  shape: 'circle',     // circle | rounded | heart
  options: { star: true, lights: true, snow: true, gifts: true },
  size: 1,             // 照片大小倍率
  sticker: null,       // 当前贴纸
  stickerPos: { x: 0.83, y: 0.16 }, // 贴纸相对位置(0~1)
  blessing: '',        // 自定义祝福语
  blessingColor: '#ffffff',
  blessingStyle: 'classic', // 艺术字样式
  anim: {
    playing: true,     // 是否播放旋转动画
    phase: 0,          // 动画时间相位
    speed: 1,          // 速度倍率
    swing: 0.85        // 摇摆幅度（弧度）
  },
  resultUrl: ''
};

const MAX_PHOTOS = 20;
const CANVAS_W = 720;
const CANVAS_H = 900;

/* ---------- DOM 引用 ---------- */
const $ = (id) => document.getElementById(id);
const fileInput = $('fileInput');
const cameraInput = $('cameraInput');
const canvas = $('treeCanvas');
const RENDER_SCALE = 2; // 高清渲染倍率:内部 1440x1800,导出高清图
canvas.width = CANVAS_W * RENDER_SCALE;
canvas.height = CANVAS_H * RENDER_SCALE;
const ctx = canvas.getContext('2d');

/* ============================================================
 * 初始化
 * ============================================================ */
function init() {
  buildSnowfall();
  buildThemeOptions();
  buildStickerOptions();
  buildBlessingColors();
  buildBlessingStyles();
  bindCanvasDrag();
  bindEvents();
  showScreen('welcomeScreen');
  startAnimation();
}

/* ---------- 旋转动画循环 ---------- */
let lastFrameTime = 0;
function startAnimation() {
  const loop = (ts) => {
    if (!lastFrameTime) lastFrameTime = ts;
    const dt = Math.min((ts - lastFrameTime) / 1000, 0.05); // 限制单帧步长，防止切后台跳变
    lastFrameTime = ts;
    if (state.anim.playing) {
      state.anim.phase += dt * state.anim.speed;
      // 仅编辑页可见时重绘，节省性能
      if ($('editorScreen').classList.contains('active') && state.photos.length) {
        renderTree();
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ---------- 贴纸选项 ---------- */
const STICKERS = [
  { id: null, emoji: '🚫', label: '无' },
  { id: 'snowman', emoji: '⛄', label: '雪人' },
  { id: 'deer', emoji: '🦌', label: '驯鹿' },
  { id: 'bell', emoji: '🔔', label: '铃铛' },
  { id: 'santa', emoji: '🎅', label: '老人' },
  { id: 'candy', emoji: '🍭', label: '拐杖糖' },
  { id: 'stocking', emoji: '🧦', label: '袜子' },
  { id: 'gift', emoji: '🎁', label: '礼物' },
  { id: 'snowflake', emoji: '❄️', label: '雪花' }
];
const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

function buildStickerOptions() {
  const box = $('stickerOptions');
  box.innerHTML = '';
  STICKERS.forEach(s => {
    const item = document.createElement('div');
    item.className = 'sticker-item' + (s.id === null ? ' none active' : '');
    item.innerHTML = `<span class="emoji">${s.emoji}</span><span class="label">${s.label}</span>`;
    item.addEventListener('click', () => {
      state.sticker = s.id;
      state.stickerPos = { x: 0.83, y: 0.16 };
      document.querySelectorAll('.sticker-item').forEach(el => el.classList.remove('active'));
      item.classList.add('active');
      renderTree();
    });
    box.appendChild(item);
  });
}

/* ---------- 祝福语颜色 ---------- */
const BLESSING_COLORS = ['#ffffff', '#ffd54f', '#ff8a80', '#a5d6a7', '#81d4fa'];
function buildBlessingColors() {
  const box = $('blessingColors');
  box.innerHTML = '';
  BLESSING_COLORS.forEach((c, i) => {
    const dot = document.createElement('div');
    dot.className = 'color-dot' + (i === 0 ? ' active' : '');
    dot.style.background = c;
    dot.dataset.color = c;
    dot.addEventListener('click', () => {
      state.blessingColor = c;
      document.querySelectorAll('.color-dot').forEach(el => el.classList.remove('active'));
      dot.classList.add('active');
      renderTree();
    });
    box.appendChild(dot);
  });
}

/* ---------- 艺术字样式 ---------- */
const BLESSING_STYLES = [
  { id: 'classic', label: '经典', cls: 'fs-classic' },
  { id: 'elegant', label: '优雅', cls: 'fs-elegant' },
  { id: 'bold', label: '醒目', cls: 'fs-bold' },
  { id: 'retro', label: '复古', cls: 'fs-retro' }
];
function buildBlessingStyles() {
  const box = $('blessingStyles');
  box.innerHTML = '';
  BLESSING_STYLES.forEach((s, i) => {
    const chip = document.createElement('button');
    chip.className = 'font-chip ' + s.cls + (i === 0 ? ' active' : '');
    chip.textContent = s.label;
    chip.dataset.style = s.id;
    chip.addEventListener('click', () => {
      state.blessingStyle = s.id;
      document.querySelectorAll('.font-chip').forEach(el => el.classList.remove('active'));
      chip.classList.add('active');
      renderTree();
    });
    box.appendChild(chip);
  });
}

/* ---------- 画布贴纸拖拽 ---------- */
function bindCanvasDrag() {
  const cv = canvas;
  let dragging = false;

  const updatePos = (clientX, clientY) => {
    const rect = cv.getBoundingClientRect();
    let x = (clientX - rect.left) / rect.width;
    let y = (clientY - rect.top) / rect.height;
    state.stickerPos = { x: Math.min(0.92, Math.max(0.08, x)), y: Math.min(0.92, Math.max(0.08, y)) };
    renderTree();
  };

  cv.addEventListener('pointerdown', (e) => {
    if (!state.sticker) return;
    dragging = true;
    updatePos(e.clientX, e.clientY);
  });
  // 在 window 上追踪，手指移出画布也能继续拖动
  window.addEventListener('pointermove', (e) => {
    if (dragging && state.sticker) updatePos(e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', () => { dragging = false; });
  window.addEventListener('pointercancel', () => { dragging = false; });
}

/* ---------- 背景飘雪 ---------- */
function buildSnowfall() {
  const box = $('snowfall');
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 40; i++) {
    const s = document.createElement('span');
    s.className = 'snowflake';
    const size = 2 + Math.random() * 5;
    s.style.fontSize = size + 'px';
    s.style.left = Math.random() * 100 + 'vw';
    s.style.animationDuration = (6 + Math.random() * 8) + 's';
    s.style.animationDelay = (-Math.random() * 10) + 's';
    s.textContent = '❄';
    frag.appendChild(s);
  }
  box.appendChild(frag);
}

/* ---------- 主题选项 ---------- */
function buildThemeOptions() {
  const box = $('themeOptions');
  box.innerHTML = '';
  THEMES.forEach((t, i) => {
    const item = document.createElement('div');
    item.className = 'theme-item' + (i === 0 ? ' active' : '');
    item.innerHTML = `
      <div class="theme-swatch" style="background:linear-gradient(160deg,${t.bg[0]},${t.bg[1]})"></div>
      <span>${t.name}</span>`;
    item.addEventListener('click', () => {
      state.theme = t;
      document.querySelectorAll('.theme-item').forEach(el => el.classList.remove('active'));
      item.classList.add('active');
      renderTree();
    });
    box.appendChild(item);
  });
}

/* ---------- 事件绑定 ---------- */
function bindEvents() {
  $('btnChoosePhotos').addEventListener('click', () => fileInput.click());
  $('btnAddMore').addEventListener('click', () => {
    // 移动端优先调用相机，同时允许相册多选
    if (window.matchMedia('(pointer: coarse)').matches) {
      showChooseSheet();
    } else {
      fileInput.click();
    }
  });
  $('btnBack').addEventListener('click', () => showScreen('welcomeScreen'));
  $('btnReset').addEventListener('click', resetDesign);
  $('btnResultBack').addEventListener('click', () => showScreen('editorScreen'));
  $('btnMakeAnother').addEventListener('click', () => showScreen('editorScreen'));

  fileInput.addEventListener('change', (e) => handleFiles(e.target.files));
  cameraInput.addEventListener('change', (e) => handleFiles(e.target.files));

  $('btnGenerate').addEventListener('click', generateResult);
  $('btnDownload').addEventListener('click', downloadImage);
  $('btnShare').addEventListener('click', shareImage);

  // 形状
  document.querySelectorAll('.shape-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.shape-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.shape = btn.dataset.shape;
      renderTree();
    });
  });

  // 装饰开关
  const optMap = { optStar: 'star', optLights: 'lights', optSnow: 'snow', optGifts: 'gifts' };
  Object.entries(optMap).forEach(([id, key]) => {
    $(id).addEventListener('change', (e) => {
      state.options[key] = e.target.checked;
      renderTree();
    });
  });

  // 大小滑块
  $('photoSize').addEventListener('input', (e) => {
    state.size = e.target.value / 100;
    $('sizeValue').textContent = e.target.value + '%';
    renderTree();
  });

  // 祝福语输入
  $('blessingInput').addEventListener('input', (e) => {
    state.blessing = e.target.value.trim();
    renderTree();
  });

  // 导出 GIF 动图
  $('btnExportGif').addEventListener('click', exportGif);

  // 动画播放/暂停
  $('btnAnimToggle').addEventListener('click', toggleAnimation);

  // 动画速度
  $('animSpeed').addEventListener('input', (e) => {
    const v = parseInt(e.target.value, 10);
    state.anim.speed = v / 100;
    $('speedValue').textContent = (v / 100).toFixed(1) + '×';
  });
}

/* ---------- 动画播放/暂停切换 ---------- */
function toggleAnimation() {
  state.anim.playing = !state.anim.playing;
  const pauseIcon = document.querySelector('#btnAnimToggle .icon-pause');
  const playIcon = document.querySelector('#btnAnimToggle .icon-play');
  const badge = $('animBadge');
  if (state.anim.playing) {
    pauseIcon.style.display = '';
    playIcon.style.display = 'none';
    badge.textContent = '✨ 动画播放中';
    badge.style.opacity = '1';
  } else {
    pauseIcon.style.display = 'none';
    playIcon.style.display = '';
    badge.textContent = '⏸ 已暂停';
    badge.style.opacity = '0.7';
    renderTree(true); // 暂停时显示正面端正的树
  }
}

/* ---------- 选择方式（移动端） ---------- */
function showChooseSheet() {
  // 简单实现：直接打开相册多选；如需相机可长按“添加”
  if (confirm('选择「确定」打开相册多选照片\n选择「取消」调用相机拍照')) {
    fileInput.click();
  } else {
    cameraInput.click();
  }
}

/* ---------- 页面切换 ---------- */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
  $('appScreen').scrollTop = 0;
}

/* ============================================================
 * 图片处理
 * ============================================================ */
function handleFiles(fileList) {
  const files = Array.from(fileList).filter(f => f.type.startsWith('image/'));
  let added = 0;
  let remaining = MAX_PHOTOS - state.photos.length;

  files.forEach(file => {
    if (remaining <= 0) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        state.photos.push({ id: Date.now() + Math.random(), img, url: e.target.result });
        added++;
        remaining--;
        updatePhotoUI();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });

  if (files.length > remaining) {
    toast(`最多添加 ${MAX_PHOTOS} 张照片`);
  }
  fileInput.value = '';
  cameraInput.value = '';
}

function updatePhotoUI() {
  renderThumbnails();
  $('photoCount').textContent = state.photos.length + '/' + MAX_PHOTOS;
  $('canvasEmpty').style.display = state.photos.length ? 'none' : 'flex';
  renderTree();
}

/* ---------- 缩略图列表（支持拖拽排序） ---------- */
function renderThumbnails() {
  const list = $('thumbnailList');
  list.innerHTML = '';

  state.photos.forEach((p, i) => {
    const thumb = document.createElement('div');
    thumb.className = 'thumb';
    thumb.dataset.index = i;
    thumb.innerHTML = `
      <img src="${p.url}" alt="照片${i + 1}" />
      <div class="thumb-del" data-index="${i}">×</div>
      <span class="thumb-order">${i + 1}</span>`;
    list.appendChild(thumb);
  });

  if (state.photos.length < MAX_PHOTOS) {
    const add = document.createElement('div');
    add.className = 'thumb-add';
    add.textContent = '+';
    add.addEventListener('click', () => fileInput.click());
    list.appendChild(add);
  }

  // 删除按钮
  list.querySelectorAll('.thumb-del').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index);
      state.photos.splice(idx, 1);
      updatePhotoUI();
    });
  });

  enableDragSort(list);
}

/* 触摸拖拽排序：移动 DOM 元素，松手后按 DOM 顺序重排数组 */
function enableDragSort(list) {
  let dragEl = null;
  let longPressTimer = null;
  let active = false;

  list.querySelectorAll('.thumb').forEach(thumb => {
    thumb.addEventListener('touchstart', (e) => {
      if (e.target.classList.contains('thumb-del')) return;
      dragEl = thumb;
      active = false;
      longPressTimer = setTimeout(() => {
        active = true;
        dragEl.classList.add('dragging');
        if (navigator.vibrate) navigator.vibrate(25);
      }, 220);
    }, { passive: true });

    thumb.addEventListener('touchmove', (e) => {
      if (!dragEl) return;
      if (!active) {
        clearTimeout(longPressTimer);
        return;
      }
      e.preventDefault();
      const touch = e.touches[0];
      const target = document.elementFromPoint(touch.clientX, touch.clientY);
      const overThumb = target && target.closest('.thumb');
      if (overThumb && overThumb !== dragEl) {
        // 根据手指位置决定插入到前面还是后面
        const rect = overThumb.getBoundingClientRect();
        const insertBefore = touch.clientX < rect.left + rect.width / 2;
        list.insertBefore(dragEl, insertBefore ? overThumb : overThumb.nextSibling);
      }
    }, { passive: false });
  });

  const endDrag = () => {
    clearTimeout(longPressTimer);
    if (active && dragEl) {
      dragEl.classList.remove('dragging');
      // 按 DOM 顺序重建 photos 数组
      const order = Array.from(list.querySelectorAll('.thumb')).map(el => parseInt(el.dataset.index));
      const old = state.photos.slice();
      state.photos = order.map(i => old[i]);
      dragEl = null;
      active = false;
      renderThumbnails();
      renderTree();
    } else {
      dragEl = null;
    }
  };
  list.addEventListener('touchend', endDrag);
  list.addEventListener('touchcancel', endDrag);
}

/* ---------- 重置设计 ---------- */
function resetDesign() {
  state.theme = THEMES[0];
  state.shape = 'circle';
  state.options = { star: true, lights: true, snow: true, gifts: true };
  state.size = 1;
  state.sticker = null;
  state.stickerPos = { x: 0.83, y: 0.16 };
  state.blessing = '';
  state.blessingColor = '#ffffff';
  state.blessingStyle = 'classic';
  state.anim.speed = 1;
  if (!state.anim.playing) toggleAnimation(); // 恢复播放
  document.querySelectorAll('.theme-item').forEach((el, i) => el.classList.toggle('active', i === 0));
  document.querySelectorAll('.shape-btn').forEach(el => el.classList.toggle('active', el.dataset.shape === 'circle'));
  document.querySelectorAll('.sticker-item').forEach((el, i) => el.classList.toggle('active', i === 0));
  document.querySelectorAll('.color-dot').forEach((el, i) => el.classList.toggle('active', i === 0));
  document.querySelectorAll('.font-chip').forEach((el, i) => el.classList.toggle('active', i === 0));
  ['optStar', 'optLights', 'optSnow', 'optGifts'].forEach(id => $(id).checked = true);
  $('photoSize').value = 100;
  $('sizeValue').textContent = '100%';
  $('animSpeed').value = 100;
  $('speedValue').textContent = '1.0×';
  $('blessingInput').value = '';
  renderTree();
  toast('已重置样式');
}

/* ============================================================
 * 圣诞树拼贴算法（核心）
 * ============================================================ */
/* ============================================================
 * 3D 立体圣诞树渲染
 * 照片分布在圆锥面上，绕 Y 轴 360° 旋转，带透视与深度遮挡
 * ============================================================ */
const FOCAL = 1150; // 透视焦距，越大透视越柔和

function renderTree(forExport = false) {
  const t = state.theme;
  const W = CANVAS_W, H = CANVAS_H;
  const phase = state.anim.phase;

  ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);

  // 背景渐变
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, t.bg[0]);
  bg.addColorStop(1, t.bg[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  if (state.options.snow) drawBackgroundSnow(W, H, t.snow, phase);
  drawGlow(W, H, t.star);

  if (!state.photos.length) return;

  // 导出时固定一个正面角度，保证图片端正；运行时用 phase 持续旋转
  const rotAngle = forExport ? 0 : phase;
  const scene = compute3DScene(rotAngle, forExport ? 0 : phase);
  const { photos: photoItems, lights: lightItems, topY, baseY, baseR } = scene;

  // 按深度分层：z<0 背面（被树体遮挡），z>=0 正面（覆盖树体）
  const backPhotos = photoItems.filter(p => p.z < 0).sort((a, b) => a.z - b.z);
  const frontPhotos = photoItems.filter(p => p.z >= 0).sort((a, b) => a.z - b.z);
  const backLights = lightItems.filter(l => l.z < 0);
  const frontLights = lightItems.filter(l => l.z >= 0);

  // 1) 背面照片 + 背面彩灯
  drawPhotoGroup(backPhotos, t);
  if (state.options.lights) drawLightGroup(backLights, t);

  // 2) 3D 圆锥树体（不透明，遮住背面）
  drawConeBody(topY, baseY, baseR, t);

  // 3) 正面彩灯 + 正面照片
  if (state.options.lights) drawLightGroup(frontLights, t);
  drawPhotoGroup(frontPhotos, t);

  // 4) 树干 + 顶部星星
  drawTrunk(baseY, baseR, t);
  if (state.options.star) {
    const starPulse = 1 + (forExport ? 0 : Math.sin(phase * 2) * 0.06);
    const starY = topY - baseR * 0.4;
    drawStar(ctx, W / 2, starY, baseR * 0.4 * starPulse, baseR * 0.17 * starPulse, t.star);
  }

  // 5) 前景（不随树旋转）：贴纸、礼物、祝福语
  if (state.sticker) drawSticker(ctx, W, H, state.sticker, state.stickerPos.x, state.stickerPos.y);
  if (state.options.gifts) drawGifts(ctx, W, H, t.gifts);
  drawCaption(ctx, W, H);
}

/* ---------- 计算 3D 圆锥场景 ---------- */
function compute3DScene(rotAngle, phase) {
  const count = state.photos.length;
  const rows = count > 15 ? 6 : 5;
  const topY = 172;
  const baseY = 756;
  const maxR = 214 * state.size;      // 圆锥底面半径
  const baseSize = 120 * state.size;  // 照片基准直径
  const cx = CANVAS_W / 2;

  const photos = [];
  const lights = [];
  let photoIdx = 0;

  // 照片分层绕圆锥均匀分布；每层照片数按圆周长度计算，确保茂密覆盖
  const layerCount = 7; // 垂直层数
  for (let r = 0; r < layerCount; r++) {
    const f = r / (layerCount - 1);                 // 0 顶 → 1 底
    const layerY = topY + f * (baseY - topY);
    const layerR = maxR * (0.1 + 0.9 * f);          // 层半径随高度增大
    const photoSize = baseSize * (0.55 + 0.45 * f); // 该层照片直径
    // 按圆周长决定该层照片数量，让它们首尾相接围满一圈
    const n = Math.max(2, Math.round((2 * Math.PI * layerR) / (photoSize * 0.82)));
    for (let i = 0; i < n; i++) {
      const phi = (2 * Math.PI * i / n) + r * 0.5 + rotAngle; // 层间错开 + 旋转
      const x = layerR * Math.sin(phi);
      const z = layerR * Math.cos(phi);             // z>0 朝相机（正面）
      const persp = FOCAL / (FOCAL - z);            // 透视缩放（近大远小）
      photos.push({
        img: state.photos[photoIdx % count].img,
        x: cx + x * persp,
        y: layerY,
        size: photoSize * persp,
        squash: Math.max(0.28, Math.abs(Math.cos(phi))), // 侧面照片压窄（保留最小宽度）
        z, persp, f
      });
      photoIdx++;
    }
  }

  // 彩灯沿圆锥螺旋缠绕
  const lampCount = 66;
  for (let i = 0; i < lampCount; i++) {
    const f = i / (lampCount - 1);
    const y = topY + f * (baseY - topY);
    const rad = maxR * (0.16 + 0.84 * f) * 1.02;
    const phi = f * Math.PI * 6 + rotAngle;         // 绕 3 圈螺旋
    const x = rad * Math.sin(phi);
    const z = rad * Math.cos(phi);
    const persp = FOCAL / (FOCAL - z);
    lights.push({ x: cx + x * persp, y, z, persp, idx: i });
  }

  return { photos, lights, topY, baseY, baseR: maxR };
}

/* ---------- 绘制一组照片（带水平压缩） ---------- */
function drawPhotoGroup(items, t) {
  items.forEach(p => drawPhoto(ctx, p.img, p.x, p.y, p.size, state.shape, t.ring, p.squash));
}

/* ---------- 绘制一组彩灯 ---------- */
function drawLightGroup(items, t) {
  ctx.save();
  items.forEach(l => {
    const color = t.lights[l.idx % t.lights.length];
    ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin((l.idx % 7) + 0.4));
    ctx.shadowColor = color;
    ctx.shadowBlur = 11 * l.persp;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(l.x, l.y, 3.6 * l.persp, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

/* ---------- 背景雪花 ---------- */
function drawBackgroundSnow(W, H, color, phase = 0) {
  ctx.save();
  let seed = 12345;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let i = 0; i < 70; i++) {
    // 雪花水平漂移也用周期函数，保证 phase 走 2π 后回到原位（GIF 无缝循环）
    const driftSeed = rand();
    const x = driftSeed * W + Math.sin(phase + i) * 14;
    const baseY = rand() * H;
    const speedLevel = 1 + Math.floor(rand() * 3);          // 3 档速度
    const speed = speedLevel * (H / (2 * Math.PI));         // phase 走 2π 恰好下落整数倍 H
    const y = (baseY + phase * speed) % H;
    const r = 1 + rand() * 3;
    ctx.globalAlpha = 0.3 + rand() * 0.5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ---------- 背景光晕 ---------- */
function drawGlow(W, H, color) {
  ctx.save();
  const g = ctx.createRadialGradient(W / 2, 170, 10, W / 2, 170, 320);
  g.addColorStop(0, hexToRgba(color, 0.25));
  g.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/* ---------- 3D 圆锥树体（横向明暗渐变营造立体感） ---------- */
function drawConeBody(topY, baseY, baseR, t) {
  ctx.save();
  const cx = CANVAS_W / 2;

  // 圆锥主体：横向渐变模拟圆柱受光（左亮→中→右暗）
  const grad = ctx.createLinearGradient(cx - baseR, 0, cx + baseR, 0);
  grad.addColorStop(0, shadeColor(t.tree[1], -0.22));
  grad.addColorStop(0.28, t.tree[0]);
  grad.addColorStop(0.5, shadeColor(t.tree[0], 0.12));
  grad.addColorStop(0.72, t.tree[1]);
  grad.addColorStop(1, shadeColor(t.tree[1], -0.28));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx + baseR, baseY);
  ctx.lineTo(cx - baseR, baseY);
  ctx.closePath();
  ctx.fill();

  // 底部椭圆（透视底面，增强立体感）
  ctx.beginPath();
  ctx.ellipse(cx, baseY, baseR, baseR * 0.16, 0, 0, Math.PI * 2);
  ctx.fillStyle = shadeColor(t.tree[1], -0.15);
  ctx.fill();

  ctx.restore();
}

/* ---------- 树干（带立体渐变） ---------- */
function drawTrunk(baseY, baseR, t) {
  ctx.save();
  const cx = CANVAS_W / 2;
  const tw = baseR * 0.26;
  const trunkTop = baseY - 6;
  const trunkH = 70;
  const grad = ctx.createLinearGradient(cx - tw / 2, 0, cx + tw / 2, 0);
  grad.addColorStop(0, shadeColor(t.trunk, -0.2));
  grad.addColorStop(0.5, t.trunk);
  grad.addColorStop(1, shadeColor(t.trunk, -0.25));
  ctx.fillStyle = grad;
  ctx.fillRect(cx - tw / 2, trunkTop, tw, trunkH);
  ctx.restore();
}

/* ---------- 颜色明暗工具 ---------- */
function shadeColor(hex, amt) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const num = parseInt(h, 16);
  let r = (num >> 16) & 255, g = (num >> 8) & 255, b = num & 255;
  const adj = v => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
  return `rgb(${adj(r)},${adj(g)},${adj(b)})`;
}

/* ---------- 照片裁剪绘制（支持水平压缩模拟 3D 侧面） ---------- */
function drawPhoto(ctx, img, cx, cy, size, shape, ringColor, squash = 1) {
  ctx.save();
  // 以照片中心为轴做水平压缩（侧面照片变窄）
  ctx.translate(cx, cy);
  ctx.scale(squash, 1);
  ctx.translate(-cx, -cy);

  const drawSize = size;
  buildClipPath(ctx, cx, cy, drawSize, shape);
  ctx.clip();

  // cover 裁剪居中
  const ir = img.width / img.height;
  let sx, sy, sw, sh;
  if (ir > 1) {
    sh = img.height; sw = sh; sx = (img.width - sw) / 2; sy = 0;
  } else {
    sw = img.width; sh = sw; sx = 0; sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, cx - drawSize / 2, cy - drawSize / 2, drawSize, drawSize);
  ctx.restore();

  // 描边
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(squash, 1);
  ctx.translate(-cx, -cy);
  buildClipPath(ctx, cx, cy, drawSize, shape);
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = Math.max(3, drawSize * 0.035);
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 8;
  ctx.stroke();
  ctx.restore();
}

function buildClipPath(ctx, cx, cy, size, shape) {
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
  } else if (shape === 'rounded') {
    roundRect(ctx, cx - size / 2, cy - size / 2, size, size, size * 0.22);
  } else if (shape === 'heart') {
    const s = size;
    const px = (x) => cx - s / 2 + x * s;
    const py = (y) => cy - s / 2 + y * s;
    ctx.moveTo(px(0.5), py(0.92));
    ctx.bezierCurveTo(px(0.05), py(0.58), px(0.0), py(0.27), px(0.22), py(0.14));
    ctx.bezierCurveTo(px(0.37), py(0.05), px(0.5), py(0.22), px(0.5), py(0.32));
    ctx.bezierCurveTo(px(0.5), py(0.22), px(0.63), py(0.05), px(0.78), py(0.14));
    ctx.bezierCurveTo(px(1.0), py(0.27), px(0.95), py(0.58), px(0.5), py(0.92));
  }
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
}

/* ---------- 五角星 ---------- */
function drawStar(ctx, cx, cy, outer, inner, color) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 26;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/* ---------- 礼物盒 ---------- */
function drawGifts(ctx, W, H, gifts) {
  const baseY = 812;
  const specs = [
    { x: W / 2 - 130, w: 66, h: 58, c: 0 },
    { x: W / 2 - 40, w: 80, h: 72, c: 1 },
    { x: W / 2 + 58, w: 62, h: 54, c: 2 }
  ];
  ctx.save();
  specs.forEach(s => {
    const [box, ribbon] = gifts[s.c];
    ctx.fillStyle = box;
    ctx.fillRect(s.x, baseY - s.h, s.w, s.h);
    ctx.fillStyle = ribbon;
    ctx.fillRect(s.x + s.w / 2 - 4, baseY - s.h, 8, s.h);
    ctx.fillRect(s.x, baseY - s.h * 0.45, s.w, 8);
    // 蝴蝶结
    ctx.beginPath();
    ctx.ellipse(s.x + s.w / 2 - 10, baseY - s.h - 4, 11, 7, -0.5, 0, Math.PI * 2);
    ctx.ellipse(s.x + s.w / 2 + 10, baseY - s.h - 4, 11, 7, 0.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

/* ---------- 底部文字 ---------- */
const FONT_STYLE_MAP = {
  classic: (n) => `700 ${n}px -apple-system, "PingFang SC", sans-serif`,
  elegant: (n) => `italic 600 ${n}px Georgia, "Times New Roman", serif`,
  bold: (n) => `900 ${n}px -apple-system, "PingFang SC", sans-serif`,
  retro: (n) => `700 ${n}px "Courier New", monospace`
};
function drawCaption(ctx, W, H) {
  ctx.save();
  const text = state.blessing || 'Merry Christmas';
  const fontFn = FONT_STYLE_MAP[state.blessingStyle] || FONT_STYLE_MAP.classic;
  // 根据字数自动缩放字号
  let fontSize = 27;
  ctx.font = fontFn(fontSize);
  const maxWidth = W - 100;
  const measured = ctx.measureText(text).width;
  if (measured > maxWidth) fontSize = Math.max(15, Math.floor(fontSize * maxWidth / measured));
  ctx.font = fontFn(fontSize);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const x = W / 2, y = H - 28;

  // 醒目/复古样式增加描边增强艺术感
  if (state.blessingStyle === 'bold' || state.blessingStyle === 'retro') {
    ctx.lineWidth = fontSize * 0.22;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.strokeText(text, x, y);
  }
  if (state.blessingStyle === 'elegant') {
    ctx.lineWidth = fontSize * 0.1;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.strokeText(text, x, y);
  }

  ctx.fillStyle = state.blessingColor;
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 8;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/* ---------- 趣味贴纸 ---------- */
function drawSticker(ctx, W, H, type, nx, ny) {
  const cx = nx * W;
  const cy = ny * H;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  if (type === 'snowman') drawSnowman(ctx);
  else if (type === 'deer') drawDeer(ctx);
  else if (type === 'bell') drawBell(ctx);
  else if (type === 'santa') drawSanta(ctx);
  else if (type === 'candy') drawCandy(ctx);
  else if (type === 'stocking') drawStocking(ctx);
  else if (type === 'gift') drawGiftSticker(ctx);
  else if (type === 'snowflake') drawSnowflakeSticker(ctx);
  ctx.restore();
}

/* 拐杖糖 */
function drawCandy(ctx) {
  ctx.shadowColor = 'transparent';
  ctx.lineCap = 'round';
  // 糖杆：红白相间
  ctx.lineWidth = 15;
  ctx.strokeStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(-6, 44); ctx.lineTo(-6, -10);
  ctx.arc(8, -10, 14, Math.PI, 0);
  ctx.lineTo(22, 30);
  ctx.stroke();
  // 红色条纹
  ctx.strokeStyle = '#e53935';
  ctx.lineWidth = 15;
  const stripes = [
    [[-6, 40], [-6, 32]], [[-6, 22], [-6, 14]], [[-6, 4], [-6, -4]],
    [[-2, -18], [6, -22]], [[16, -20], [22, -12]], [[22, 0], [22, 8]], [[22, 18], [22, 26]]
  ];
  stripes.forEach(([a, b]) => {
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  });
}

/* 圣诞袜 */
function drawStocking(ctx) {
  ctx.shadowColor = 'transparent';
  // 袜筒
  ctx.fillStyle = '#e53935';
  ctx.beginPath();
  ctx.moveTo(-26, -34); ctx.lineTo(24, -34); ctx.lineTo(24, 12);
  ctx.quadraticCurveTo(24, 30, 6, 34);
  ctx.quadraticCurveTo(-14, 38, -18, 22);
  ctx.lineTo(-28, 6); ctx.closePath(); ctx.fill();
  // 袜口白边
  ctx.fillStyle = '#fff';
  ctx.fillRect(-28, -42, 54, 12);
  // 脚跟白色
  ctx.beginPath(); ctx.ellipse(-14, 28, 12, 9, 0.3, 0, Math.PI * 2); ctx.fill();
  // 脚尖白色
  ctx.beginPath(); ctx.ellipse(14, 32, 11, 8, -0.2, 0, Math.PI * 2); ctx.fill();
}

/* 礼物盒贴纸 */
function drawGiftSticker(ctx) {
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#7e57c2';
  ctx.fillRect(-32, -10, 64, 52);
  ctx.fillStyle = '#5e35b1';
  ctx.fillRect(-32, -10, 64, 12);
  // 丝带
  ctx.fillStyle = '#ffd54f';
  ctx.fillRect(-5, -10, 10, 52);
  ctx.fillRect(-32, 8, 64, 10);
  // 蝴蝶结
  ctx.beginPath();
  ctx.ellipse(-14, -20, 13, 9, -0.4, 0, Math.PI * 2);
  ctx.ellipse(14, -20, 13, 9, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath(); ctx.arc(0, -18, 6, 0, Math.PI * 2); ctx.fill();
}

/* 雪花结晶贴纸 */
function drawSnowflakeSticker(ctx) {
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#81d4fa';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate(i * Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, -38);
    // 分叉
    ctx.moveTo(0, -24); ctx.lineTo(-10, -32);
    ctx.moveTo(0, -24); ctx.lineTo(10, -32);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#b3e5fc';
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
}

/* 雪人 */
function drawSnowman(ctx) {
  const w = 80;
  // 身体
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 18, w * 0.42, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -18, w * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = 'transparent';
  // 眼睛
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(-9, -22, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(9, -22, 3.2, 0, Math.PI * 2); ctx.fill();
  // 胡萝卜鼻子
  ctx.fillStyle = '#f57c00';
  ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(20, -14); ctx.lineTo(0, -11); ctx.closePath(); ctx.fill();
  // 纽扣
  ctx.fillStyle = '#333';
  [12, 24].forEach(y => { ctx.beginPath(); ctx.arc(0, y, 3, 0, Math.PI * 2); ctx.fill(); });
  // 围巾
  ctx.fillStyle = '#e53935';
  ctx.fillRect(-22, -6, 44, 9);
  ctx.fillRect(10, 0, 10, 22);
  // 帽子
  ctx.fillStyle = '#333';
  ctx.fillRect(-22, -50, 44, 8);
  ctx.fillRect(-14, -68, 28, 20);
  ctx.fillStyle = '#e53935';
  ctx.fillRect(-14, -56, 28, 6);
}

/* 驯鹿 */
function drawDeer(ctx) {
  ctx.fillStyle = '#8d5524';
  // 脸
  ctx.beginPath(); ctx.ellipse(0, 6, 26, 30, 0, 0, Math.PI * 2); ctx.fill();
  // 耳朵
  ctx.beginPath(); ctx.ellipse(-26, -14, 13, 8, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(26, -14, 13, 8, 0.5, 0, Math.PI * 2); ctx.fill();
  // 鹿角
  ctx.strokeStyle = '#a1662a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.shadowColor = 'transparent';
  [-1, 1].forEach(s => {
    ctx.beginPath(); ctx.moveTo(s * 12, -20); ctx.lineTo(s * 20, -46); ctx.lineTo(s * 30, -58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 18, -38); ctx.lineTo(s * 6, -50); ctx.stroke();
  });
  // 口鼻
  ctx.fillStyle = '#c68642';
  ctx.beginPath(); ctx.ellipse(0, 22, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
  // 鼻子（红）
  ctx.fillStyle = '#e53935';
  ctx.beginPath(); ctx.arc(0, 20, 7, 0, Math.PI * 2); ctx.fill();
  // 眼睛
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-11, 2, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(11, 2, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(-10, 2, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(12, 2, 3, 0, Math.PI * 2); ctx.fill();
}

/* 铃铛 */
function drawBell(ctx) {
  const grad = ctx.createLinearGradient(-30, 0, 30, 40);
  grad.addColorStop(0, '#ffe082'); grad.addColorStop(0.5, '#ffca28'); grad.addColorStop(1, '#f9a825');
  ctx.fillStyle = grad;
  // 钟体
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.bezierCurveTo(-30, -20, -34, 16, -34, 24);
  ctx.lineTo(34, 24);
  ctx.bezierCurveTo(34, 16, 30, -20, 0, -26);
  ctx.closePath(); ctx.fill();
  ctx.shadowColor = 'transparent';
  // 底部边
  ctx.fillStyle = '#f57f17';
  ctx.fillRect(-36, 22, 72, 8);
  // 挂环
  ctx.strokeStyle = '#f9a825'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(0, -30, 8, 0, Math.PI * 2); ctx.stroke();
  // 铃舌
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath(); ctx.arc(0, 36, 7, 0, Math.PI * 2); ctx.fill();
  // 高光
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(-14, 0, 5, 12, -0.3, 0, Math.PI * 2); ctx.fill();
}

/* 圣诞老人 */
function drawSanta(ctx) {
  // 帽子
  ctx.fillStyle = '#e53935';
  ctx.beginPath(); ctx.arc(0, -18, 30, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(-31, -20, 62, 9);
  ctx.beginPath(); ctx.arc(-2, -46, 10, 0, Math.PI * 2); ctx.fill();
  // 脸
  ctx.fillStyle = '#ffe0b2';
  ctx.beginPath(); ctx.arc(0, 6, 25, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = 'transparent';
  // 白胡子
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(0, 24, 24, 18, 0, 0, Math.PI); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 8, 22, 0.35 * Math.PI, 0.65 * Math.PI); ctx.fill();
  // 眼睛
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(-9, 2, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(9, 2, 3, 0, Math.PI * 2); ctx.fill();
  // 红鼻子
  ctx.fillStyle = '#ef5350';
  ctx.beginPath(); ctx.arc(0, 10, 5, 0, Math.PI * 2); ctx.fill();
}

/* ---------- 颜色工具 ---------- */
function hexToRgba(hex, alpha) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const num = parseInt(h, 16);
  const r = (num >> 16) & 255, g = (num >> 8) & 255, b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

/* ============================================================
 * 生成 / 导出 / 分享
 * ============================================================ */
function generateResult() {
  if (!state.photos.length) {
    toast('请先添加照片');
    return;
  }
  // 导出正面端正的静态高清图（不带有旋转角度）
  renderTree(true);
  state.resultUrl = canvas.toDataURL('image/png');
  $('resultImage').src = state.resultUrl;
  showScreen('resultScreen');
}

function downloadImage() {
  if (!state.resultUrl) return;
  const a = document.createElement('a');
  a.href = state.resultUrl;
  a.download = '圣诞照片树.png';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  toast('图片已保存 🎉');
}

async function shareImage() {
  if (!state.resultUrl) return;
  try {
    const blob = await (await fetch(state.resultUrl)).blob();
    const file = new File([blob], '圣诞照片树.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: '我的圣诞照片树 🎄' });
    } else {
      toast('当前设备不支持直接分享，请保存到相册');
    }
  } catch (err) {
    if (err.name !== 'AbortError') toast('分享失败，请保存到相册');
  }
}

/* ============================================================
 * GIF 动图导出
 * ============================================================ */
async function exportGif() {
  if (!state.photos.length) {
    toast('请先添加照片');
    return;
  }
  if (typeof gifenc === 'undefined') {
    toast('GIF 组件未加载，请刷新页面重试');
    return;
  }

  const btn = $('btnExportGif');
  const overlay = $('exportOverlay');
  const barFill = $('exBarFill');
  const exSub = $('exSub');
  btn.disabled = true;
  overlay.classList.add('show');
  $('exTitle').textContent = '正在生成 GIF 动图…';
  exSub.textContent = '准备动画帧…';
  barFill.style.width = '0%';

  const wasPlaying = state.anim.playing;
  state.anim.playing = false; // 暂停实时循环，避免与逐帧渲染冲突
  const savedPhase = state.anim.phase;

  try {
    const { GIFEncoder, quantize, applyPalette } = gifenc;

    // GIF 尺寸（保持 4:5 比例，控制文件体积）
    const GW = 400, GH = 500;
    const off = document.createElement('canvas');
    off.width = GW; off.height = GH;
    const octx = off.getContext('2d', { willReadFrequently: true });

    const FRAMES = 28;                    // 一个完整摇摆周期的帧数
    const DELAY = 70;                     // 每帧 70ms ≈ 14fps
    const frames = [];

    // 逐帧渲染：phase 走一个完整 2π 周期，保证循环无缝
    for (let i = 0; i < FRAMES; i++) {
      state.anim.phase = (i / FRAMES) * Math.PI * 2;
      renderTree(); // 带旋转的动态帧（forExport=false）
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.clearRect(0, 0, GW, GH);
      octx.drawImage(canvas, 0, 0, GW, GH);
      frames.push(octx.getImageData(0, 0, GW, GH).data);
      exSub.textContent = `正在采集动画帧 ${i + 1} / ${FRAMES}`;
      barFill.style.width = Math.round((i + 1) / FRAMES * 60) + '%';
      // 让出主线程，刷新进度条
      await new Promise(r => setTimeout(r, 0));
    }

    // 用第一帧生成全局调色板，所有帧共享，避免帧间颜色闪烁
    exSub.textContent = '正在编码 GIF…';
    barFill.style.width = '65%';
    await new Promise(r => setTimeout(r, 0));

    const palette = quantize(frames[0], 256);
    const gif = GIFEncoder();
    for (let i = 0; i < FRAMES; i++) {
      const indexed = applyPalette(frames[i], palette);
      gif.writeFrame(indexed, GW, GH, {
        palette,
        delay: DELAY,
        dispose: 2 // 每帧清除，避免残影
      });
      if (i % 5 === 0) {
        barFill.style.width = Math.round(65 + (i + 1) / FRAMES * 33) + '%';
        await new Promise(r => setTimeout(r, 0));
      }
    }
    gif.finish();

    const bytes = gif.bytes();
    const blob = new Blob([bytes], { type: 'image/gif' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '圣诞照片树-动图.gif';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);

    barFill.style.width = '100%';
    exSub.textContent = `完成！约 ${(bytes.length / 1024 / 1024).toFixed(1)} MB`;
    toast('GIF 动图已保存 🎞️');
    await new Promise(r => setTimeout(r, 700));
  } catch (err) {
    console.error('GIF 导出失败:', err);
    toast('GIF 生成失败，请重试');
  } finally {
    state.anim.phase = savedPhase;
    state.anim.playing = wasPlaying;
    btn.disabled = false;
    overlay.classList.remove('show');
  }
}

/* ---------- Toast ---------- */
let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------- 启动 ---------- */
init();

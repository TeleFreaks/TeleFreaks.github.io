document.addEventListener("DOMContentLoaded", () => {

  /* =============================
     曲ごとの設定
  ============================= */
  const mvId = "###"; // ← 曲ごとに変更
  const INSTANT_KEY = `mvInstant_${mvId}`;

  /* =============================
     手動キュレーションコメント
  ============================= */
  const curatedComments = [
    "イントロが神",
    "夜に聴くと沁みる",
    "ギターが泣いてる",
    "サビ前の溜めが好き",
    "歌詞が急に刺さる"
  ];

  /* =============================
     表示パラメータ
  ============================= */
  const DISPLAY_DURATION = 24 * 60 * 60 * 1000; // 24時間
  const baseRadius = 180;
  const angleGap = 0.4;
  const radiusGap = 15;
  const rotationInterval = 5000;
  let startAngle = Math.random() * Math.PI * 2;

  /* =============================
     DOM取得
  ============================= */
  const bubbles = document.querySelectorAll(".comment-bubble");
  const wrapper = document.querySelector(".album-wrapper");

    /* 即時コメント入力UI */
    const input = document.getElementById("instantCommentInput");
    const button = document.getElementById("sendInstantComment");
    const thanks = document.getElementById("commentThanks");

    button.addEventListener("click", () => {
        const text = input.value;

        if (!text.trim()) return;

        saveInstantComment(text);

        input.value = "";
        thanks.classList.add("show");

        setTimeout(() => {
          thanks.classList.remove("show");
        }, 2000);
      });




  /* =============================
     即時コメント保存
     （フォーム送信後に呼ぶ）
  ============================= */
    const GAS_ENDPOINT =
  "https://script.google.com/macros/s/AKfycbxoUm4mfQicR82g40g5qfoVBhr_CRTtTP7JaYvWqwVOGDV8cRaq97vhRTh0lkeohjU8/exec";

window.saveInstantComment = function (text) {
  if (!text) return;

  const trimmed = text.trim();

  /* ① 即時表示用（localStorage） */
  const list = JSON.parse(localStorage.getItem(INSTANT_KEY)) || [];
  list.push({
    text: trimmed,
    time: Date.now()
  });
  localStorage.setItem(INSTANT_KEY, JSON.stringify(list));

  /* ② 記録用（GASへ送信） */
  fetch(GAS_ENDPOINT, {
    method: "POST",
    body: JSON.stringify({
      mvId: mvId,
      comment: trimmed,
      ua: navigator.userAgent
    })
  }).catch(err => {
    console.warn("GAS送信失敗", err);
  });
};



  /* =============================
     24時間以内の即時コメント取得
  ============================= */
  function getInstantComments() {
    const list = JSON.parse(localStorage.getItem(INSTANT_KEY)) || [];
    const now = Date.now();

    return list
      .filter(c => now - c.time < DISPLAY_DURATION)
      .map(c => c.text);
  }

  /* =============================
     表示用コメント統合
  ============================= */
  function getDisplayComments() {
    const instant = getInstantComments();
    if (instant.length > 0) {
      return [...instant, ...curatedComments];
    }
    return curatedComments;
  }

  /* =============================
     ユーティリティ
  ============================= */
  function pickRandom(array, count) {
    return [...array]
      .sort(() => 0.5 - Math.random())
      .slice(0, count);
  }

  /* =============================
     バブル描画
  ============================= */
  function renderBubbles(texts, instantList) {
    // スマホ・タブレットではCSSで縦並びにするので位置計算しない（CSSと同じ768px）
    const isMobile = window.matchMedia("(max-width: 768px)").matches;

    // スライドショー（横長）の周りを楕円状に回す
    const slideshow = document.getElementById("mvSlideshow");
    const centerX = wrapper.offsetWidth / 2;
    const centerY = wrapper.offsetHeight / 2;
    const radiusX = slideshow ? slideshow.offsetWidth / 2 : baseRadius;
    const radiusY = slideshow ? slideshow.offsetHeight / 2 : baseRadius;

    bubbles.forEach((bubble, index) => {
      const text = texts[index];
      if (!text) return;

      bubble.textContent = "🎧 " + text;

      if (isMobile) {
        bubble.style.left = "";
        bubble.style.top = "";
      } else {
        const angle = startAngle + index * angleGap;
        const x = centerX + Math.cos(angle) * (radiusX + index * radiusGap);
        const y = centerY + Math.sin(angle) * (radiusY + index * radiusGap);
        bubble.style.left = `${x}px`;
        bubble.style.top = `${y}px`;
      }
      bubble.style.zIndex = bubbles.length - index + 1;

      // 即時コメント判定
      bubble.dataset.instant = instantList.includes(text);

      bubble.classList.remove("show");
      setTimeout(() => bubble.classList.add("show"), index * 300);
    });
  }

  /* =============================
     コメント回転
  ============================= */
  function rotateComments() {
    const instant = getInstantComments();
    const allComments = getDisplayComments();
    if (allComments.length === 0) return;

    startAngle = Math.random() * Math.PI * 2;
    const nextSet = pickRandom(allComments, bubbles.length);

    bubbles.forEach(b => b.classList.remove("show"));
    setTimeout(() => renderBubbles(nextSet, instant), 300);
  }

  /* =============================
     初期表示 & 自動ローテ
  ============================= */
  rotateComments();
  setInterval(rotateComments, rotationInterval);
});



// document.addEventListener("DOMContentLoaded", () => {
//   const toggle = document.getElementById('lyricsToggle');
//   const container = document.getElementById('lyrics');

//   if (toggle && container) {
//     toggle.addEventListener('click', () => {
//       container.classList.toggle('open');
//     });
//   }
// });



/* =============================
   MV切り抜きスライドショー
   - HTMLの #mvSlideshow の data-dir / data-prefix / data-ext を見て
     prefix1, prefix2, ... を順に読み込む（見つからない番号で終了）
   - 枚数は固定しない。5秒ごとにフェードで切り替え
============================= */
document.addEventListener("DOMContentLoaded", () => {
  const box = document.getElementById("mvSlideshow");
  if (!box) return;

  const dir = box.dataset.dir || "";
  const prefix = box.dataset.prefix || "";
  const exts = (box.dataset.ext || "jpg").split(",").map(e => e.trim()).filter(Boolean);
  const INTERVAL = 5000; // 1枚5秒
  const MAX_IMAGES = 100; // 念のための上限

  const placeholder = box.querySelector(".is-placeholder");
  const slides = [];
  let current = 0;
  let timer = null;

  // n番目の画像を拡張子を順に試して読み込む（見つからなければ null）
  function loadImage(n, extIndex = 0) {
    return new Promise(resolve => {
      if (extIndex >= exts.length) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(loadImage(n, extIndex + 1));
      img.src = `${dir}${prefix}${n}.${exts[extIndex]}`;
    });
  }

  function show(index) {
    slides.forEach((s, i) => s.classList.toggle("is-active", i === index));
    current = index;
  }

  function start() {
    if (timer || slides.length < 2) return;
    timer = setInterval(() => show((current + 1) % slides.length), INTERVAL);
  }

  async function init() {
    for (let n = 1; n <= MAX_IMAGES; n++) {
      const img = await loadImage(n);
      if (!img) break;

      img.className = "mv-slide";
      img.alt = `MVの切り抜き ${n}`;
      box.appendChild(img);
      slides.push(img);

      if (slides.length === 1) {
        // 1枚目が読めたら仮画像と入れ替え
        if (placeholder) placeholder.remove();
        show(0);
      }
      if (slides.length === 2) start();
    }
  }

  init();
});

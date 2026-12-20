/* ===== Lightbox 灯箱：点击图片放大，左右按钮切换（以项目为单位） ===== */
(function () {
  'use strict';

  // 哪些容器内的图片构成一个“项目灯箱组”
  var GROUP_SELECTORS = ['.detail-gallery', '.masonry-wrap'];

  var overlay, stage, imgEl, prevBtn, nextBtn, closeBtn, capEl;
  var current = null; // { imgs: [HTMLImageElement], index: int }

  function build() {
    overlay = document.createElement('div');
    overlay.className = 'lb-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML =
      '<button class="lb-close" aria-label="关闭">&times;</button>' +
      '<div class="lb-stage">' +
        '<img class="lb-img" alt="">' +
        '<button class="lb-nav lb-prev" aria-label="上一张">&#10094;</button>' +
        '<button class="lb-nav lb-next" aria-label="下一张">&#10095;</button>' +
      '</div>' +
      '<div class="lb-caption"></div>';
    document.body.appendChild(overlay);

    stage = overlay.querySelector('.lb-stage');
    imgEl = overlay.querySelector('.lb-img');
    prevBtn = overlay.querySelector('.lb-prev');
    nextBtn = overlay.querySelector('.lb-next');
    closeBtn = overlay.querySelector('.lb-close');
    capEl = overlay.querySelector('.lb-caption');

    prevBtn.addEventListener('click', function (e) { e.stopPropagation(); step(-1); });
    nextBtn.addEventListener('click', function (e) { e.stopPropagation(); step(1); });
    closeBtn.addEventListener('click', function (e) { e.stopPropagation(); close(); });
    overlay.addEventListener('click', function (e) {
      // 灯箱内：除左右切换/关闭按钮外，任意点击（图片或背景）都关闭并返回详情页
      if (e.target === prevBtn || e.target === nextBtn || e.target === closeBtn) return;
      close();
    });
    document.addEventListener('keydown', function (e) {
      if (!current) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
    });

    // 触摸滑动切换
    var startX = null;
    overlay.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) startX = e.touches[0].clientX;
    }, { passive: true });
    overlay.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) { e.preventDefault(); step(dx < 0 ? 1 : -1); }
      startX = null;
    });
  }

  function registerGroups() {
    GROUP_SELECTORS.forEach(function (sel) {
      var containers = document.querySelectorAll(sel);
      Array.prototype.forEach.call(containers, function (container) {
        var imgs = Array.prototype.slice.call(container.querySelectorAll('img'));
        if (!imgs.length) return;
        imgs.forEach(function (im) {
          im.style.cursor = 'zoom-in';
          im.addEventListener('click', function () {
            open(imgs, imgs.indexOf(im));
          });
        });
      });
    });
  }

  function open(imgs, index) {
    current = { imgs: imgs, index: index };
    show();
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function show() {
    var g = current;
    var im = g.imgs[g.index];
    imgEl.src = im.currentSrc || im.src;
    imgEl.alt = im.alt || '';
    capEl.textContent = (g.index + 1) + ' / ' + g.imgs.length;
    // 重新触发切换动画
    imgEl.style.animation = 'none';
    void imgEl.offsetWidth;
    imgEl.style.animation = '';
  }

  function step(dir) {
    if (!current) return;
    var g = current;
    g.index = (g.index + dir + g.imgs.length) % g.imgs.length;
    show();
  }

  function close() {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
    current = null;
  }

  function init() {
    build();
    registerGroups();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

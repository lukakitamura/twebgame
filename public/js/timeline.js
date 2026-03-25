(async () => {
  const overlay = document.getElementById('overlay');
  requestAnimationFrame(() => requestAnimationFrame(() => overlay.classList.add('visible')));

  const track = document.getElementById('timeline-track');

  let items = [];
  try {
    const res = await fetch('/data/timeline.json');
    items = await res.json();
  } catch (e) {
    console.error('Failed to load timeline.json', e);
    return;
  }

  items.forEach((entry, i) => {
    const item = document.createElement('div');
    item.className = 'timeline-item';
    if (i === 0) item.dataset.pos = 'first';
    if (i === items.length - 1) item.dataset.pos = 'last';

    // Photo or placeholder
    const photoWrap = document.createElement('div');
    photoWrap.className = 'photo-wrap';
    if (entry.image) {
      const img = document.createElement('img');
      img.src = entry.image;
      img.alt = entry.alt || '';
      img.loading = 'lazy';
      photoWrap.appendChild(img);
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'photo-placeholder';
      photoWrap.appendChild(placeholder);
    }

    // Connector line + dot
    const connector = document.createElement('div');
    connector.className = 'timeline-connector';
    const dot = document.createElement('div');
    dot.className = 'timeline-dot';
    connector.appendChild(dot);

    // Date + caption
    const meta = document.createElement('div');
    meta.className = 'timeline-meta';
    const date = document.createElement('div');
    date.className = 'timeline-date';
    date.textContent = entry.date || '';
    const caption = document.createElement('div');
    caption.className = 'timeline-caption';
    caption.textContent = entry.caption || '';
    meta.appendChild(date);
    meta.appendChild(caption);

    item.appendChild(photoWrap);
    item.appendChild(connector);
    item.appendChild(meta);
    track.appendChild(item);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') track.scrollBy({ left: 400, behavior: 'smooth' });
    if (e.key === 'ArrowLeft')  track.scrollBy({ left: -400, behavior: 'smooth' });
  });

  track.addEventListener('wheel', (e) => {
    e.preventDefault();
    track.scrollBy({ left: e.deltaY + e.deltaX, behavior: 'auto' });
  }, { passive: false });
})();

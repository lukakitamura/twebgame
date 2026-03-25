// public/js/map.js
// Leaflet map centered on Manhattan, populated from /data/locations.json.
// Initialises lazily on first open to avoid loading tiles while playing.

(function () {
  let _map = null;
  let _initialized = false;

  function buildPopup(loc) {
    const wrapper = document.createElement('div');
    wrapper.className = 'map-popup';

    if (loc.image) {
      const img = document.createElement('img');
      img.className = 'map-popup-img';
      img.src = loc.image;
      img.alt = loc.name || '';
      wrapper.appendChild(img);
    }

    const body = document.createElement('div');
    body.className = 'map-popup-body';

    const title = document.createElement('div');
    title.className = 'map-popup-title';
    title.textContent = loc.name || '';
    body.appendChild(title);

    if (loc.description) {
      const desc = document.createElement('div');
      desc.className = 'map-popup-desc';
      desc.textContent = loc.description;
      body.appendChild(desc);
    }

    wrapper.appendChild(body);
    return wrapper;
  }

  function initMap() {
    if (_initialized) return;
    _initialized = true;

    _map = L.map('map-canvas', {
      center: [40.758, -73.975],
      zoom: 13,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      subdomains: 'abc',
      maxZoom: 19,
    }).addTo(_map);

    fetch('/data/locations.json')
      .then(r => r.json())
      .then(locations => {
        locations.forEach(loc => {
          const icon = L.divIcon({
            className: '',
            html: `<div class="map-marker-dot"></div>`,
            iconSize: [14, 14],
            iconAnchor: [7, 7],
            popupAnchor: [0, -12],
          });

          const marker = L.marker([loc.lat, loc.lng], { icon }).addTo(_map);

          marker.bindPopup(buildPopup(loc), {
            className: 'custom-popup',
            maxWidth: 260,
            minWidth: 180,
          });
        });
      })
      .catch(err => console.error('Failed to load locations:', err));
  }

  // Watch for the overlay becoming visible and init/invalidate on first open
  window.addEventListener('load', () => {
    const overlay = document.getElementById('map-overlay');
    if (!overlay) return;

    const observer = new MutationObserver(() => {
      if (overlay.classList.contains('visible')) {
        if (!_initialized) {
          // Small delay lets the panel finish its CSS transition / layout
          setTimeout(() => {
            initMap();
            if (_map) _map.invalidateSize();
          }, 60);
        } else {
          if (_map) _map.invalidateSize();
        }
      }
    });

    observer.observe(overlay, { attributes: true, attributeFilter: ['class'] });
  });
})();

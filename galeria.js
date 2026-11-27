(() => {
  const input = document.querySelector('#galleryInput');
  const windowEl = document.querySelector('#ribbonWindow');
  const track = document.querySelector('#galleryTrack');
  const empty = document.querySelector('#ribbonEmpty');
  const toggle = document.querySelector('#galleryToggle');
  const clear = document.querySelector('#galleryClear');
  const note = document.querySelector('#galleryNote');
  if (!input || !track) return;

  const databaseName = 'cas-portafolio-galeria';
  const storeName = 'fotos';
  let database = null;
  let photos = [];
  let objectUrls = [];
  let persistent = false;

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('Almacenamiento local no disponible'));
      const request = window.indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(storeName)) db.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('No se pudo abrir la galería'));
    });
  }

  function loadSavedPhotos() {
    return new Promise((resolve, reject) => {
      const request = database.transaction(storeName, 'readonly').objectStore(storeName).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error || new Error('No se pudieron cargar las fotos'));
    });
  }

  function clearUrls() {
    objectUrls.forEach((url) => URL.revokeObjectURL(url));
    objectUrls = [];
  }

  function render() {
    track.replaceChildren();
    clearUrls();
    if (!photos.length) {
      empty.hidden = false;
      windowEl.hidden = true;
      toggle.hidden = true;
      clear.hidden = true;
      return;
    }

    empty.hidden = true;
    windowEl.hidden = false;
    toggle.hidden = false;
    clear.hidden = false;
    const group = document.createElement('div');
    group.className = 'ribbon-group';
    const duplicate = document.createElement('div');
    duplicate.className = 'ribbon-group';
    for (const photo of photos) {
      const src = URL.createObjectURL(photo.blob);
      objectUrls.push(src);
      for (const target of [group, duplicate]) {
        const frame = document.createElement('div');
        frame.className = 'ribbon-photo';
        const image = document.createElement('img');
        image.src = src;
        image.alt = '';
        frame.append(image);
        target.append(frame);
      }
    }
    track.append(group, duplicate);
    track.style.setProperty('--ribbon-duration', Math.max(22, photos.length * 5) + 's');
  }

  function addInMemory(files) {
    photos.push(...files.map((file) => ({ name: file.name, blob: file })));
    render();
    note.textContent = 'Estas fotos se muestran mientras la página permanezca abierta en este navegador.';
  }

  async function initialize() {
    try {
      database = await openDatabase();
      persistent = true;
      photos = await loadSavedPhotos();
      note.textContent = 'Las fotos se guardan en este navegador. Para mostrarlas a todos en una página publicada, habrá que subirlas junto con el sitio.';
      render();
    } catch (error) {
      persistent = false;
      note.textContent = 'Agrega fotos para verlas aquí. En este navegador no se pueden guardar entre visitas.';
      render();
    }
  }

  input.addEventListener('change', () => {
    const files = Array.from(input.files || []).filter((file) => file.type.startsWith('image/'));
    if (!files.length) return;
    if (!persistent || !database) {
      addInMemory(files);
      input.value = '';
      return;
    }
    const transaction = database.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    files.forEach((file) => store.add({ name: file.name, blob: file }));
    transaction.oncomplete = async () => {
      photos = await loadSavedPhotos();
      render();
    };
    transaction.onerror = () => {
      addInMemory(files);
      note.textContent = 'No se pudieron guardar las fotos; se muestran solo mientras esta página permanezca abierta.';
    };
    input.value = '';
  });

  toggle.addEventListener('click', () => {
    const paused = track.closest('.photo-carousel').classList.toggle('is-paused');
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.textContent = paused ? 'Reanudar cinta' : 'Pausar cinta';
  });

  clear.addEventListener('click', () => {
    if (!window.confirm('¿Quitar todas las fotos de esta galería en este navegador?')) return;
    if (persistent && database) {
      const transaction = database.transaction(storeName, 'readwrite');
      transaction.objectStore(storeName).clear();
      transaction.oncomplete = () => { photos = []; render(); };
    } else {
      photos = [];
      render();
    }
  });

  window.addEventListener('beforeunload', clearUrls);
  initialize();
})();


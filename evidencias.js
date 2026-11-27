const input = document.querySelector('#evidenceInput');
const list = document.querySelector('#evidenceList');
if (input && list) {
  let objectUrls = [];
  input.addEventListener('change', () => {
    list.replaceChildren();
    objectUrls.forEach((url) => URL.revokeObjectURL(url));
    objectUrls = [];
    for (const file of input.files) {
      const item = document.createElement('article');
      item.className = 'evidence-item';
      if (file.type.startsWith('image/')) {
        const image = document.createElement('img');
        image.src = URL.createObjectURL(file);
        image.alt = 'Vista previa: ' + file.name;
        objectUrls.push(image.src);
        item.append(image);
      }
      const name = document.createElement('div');
      name.className = 'file-name';
      name.textContent = file.name;
      item.append(name);
      list.append(item);
    }
  });
}

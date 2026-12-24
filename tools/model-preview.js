const classSelect = document.querySelector('#lab-class');
const genderSelect = document.querySelector('#lab-gender');
const labView = document.querySelector('#lab-view');
function showModel() {
  const model = CharacterModels.get(classSelect.value, genderSelect.value);
  labView.innerHTML = `<character-viewer model="${model}"><span class="lab-loading">Ładowanie modelu 3D…</span></character-view>`;
}
classSelect.onchange = showModel;
genderSelect.onchange = showModel;
showModel();

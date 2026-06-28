const API = '/api';
const TOKEN_KEY = 'bike_fit_admin_token';
let token = localStorage.getItem(TOKEN_KEY) || '';
let cachedBrands = [];
let cachedTypes = [];
let cachedModels = [];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function setMessage(target, message, type = 'error') {
  target.innerHTML = message ? `<div class="alert ${type}">${message}</div>` : '';
}

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function apiFetch(url, options = {}) {
  const response = await fetch(url, {
    headers: options.auth ? authHeaders() : { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json();
  if (!response.ok || data.success === false) throw new Error(data.message || 'Request failed.');
  return data;
}

function syncAuthUI() {
  const isLoggedIn = Boolean(token);
  $('#loginSection').classList.toggle('hidden', isLoggedIn);
  $('#adminSection').classList.toggle('hidden', !isLoggedIn);
  $('#logoutBtn').classList.toggle('hidden', !isLoggedIn);
  if (isLoggedIn) bootstrapAdmin();
}

async function login(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target).entries());
  try {
    const response = await apiFetch(`${API}/auth/login`, { method: 'POST', body: JSON.stringify(data) });
    token = response.data.token;
    localStorage.setItem(TOKEN_KEY, token);
    setMessage($('#loginMessage'), 'Login successful.', 'success');
    syncAuthUI();
  } catch (error) {
    setMessage($('#loginMessage'), error.message);
  }
}

function logout() {
  token = '';
  localStorage.removeItem(TOKEN_KEY);
  syncAuthUI();
}

function activateTab(name) {
  $$('.tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.tab === name));
  $$('.tab-panel').forEach((panel) => panel.classList.add('hidden'));
  $(`#tab-${name}`).classList.remove('hidden');
}

async function loadStats() {
  try {
    const response = await apiFetch(`${API}/dashboard/stats`, { auth: true });
    const counts = response.data.counts || {};
    $('#statsGrid').innerHTML = Object.entries(counts).map(([key, value]) => `
      <div class="stat"><span class="small">${key}</span><strong>${value}</strong></div>
    `).join('');
  } catch (error) {
    $('#statsGrid').innerHTML = `<div class="alert error">${error.message}</div>`;
  }
}

function renderTable(headers, rows) {
  return `
    <table>
      <thead><tr>${headers.map((header) => `<th>${header}</th>`).join('')}</tr></thead>
      <tbody>${rows.join('') || `<tr><td colspan="${headers.length}">No data found.</td></tr>`}</tbody>
    </table>
  `;
}

function objectFromForm(form) {
  const data = Object.fromEntries(new FormData(form).entries());
  Object.keys(data).forEach((key) => {
    if (data[key] === '') delete data[key];
    if (data[key] === 'true') data[key] = true;
    if (data[key] === 'false') data[key] = false;
  });
  return data;
}

async function loadBrands() {
  try {
    const response = await apiFetch(`${API}/brands?isActive=false`);
    const activeResponse = await apiFetch(`${API}/brands`);
    cachedBrands = [...(response.data || []), ...(activeResponse.data || [])]
      .filter((brand, index, array) => array.findIndex((item) => item._id === brand._id) === index)
      .sort((a, b) => a.name.localeCompare(b.name));

    $('#brandsTable').innerHTML = renderTable(['Name', 'Slug', 'Country', 'Status', 'ID', 'Actions'], cachedBrands.map((brand) => `
      <tr>
        <td><strong>${brand.name}</strong></td>
        <td>${brand.slug}</td>
        <td>${brand.country || '-'}</td>
        <td><span class="badge ${brand.isActive ? 'green' : 'red'}">${brand.isActive ? 'Active' : 'Inactive'}</span></td>
        <td class="small">${brand._id}</td>
        <td class="actions">
          <button class="btn btn-soft" onclick='editBrand(${JSON.stringify(brand)})'>Edit</button>
          <button class="btn btn-danger" onclick='deactivateBrand("${brand._id}")'>Deactivate</button>
        </td>
      </tr>
    `));
  } catch (error) {
    setMessage($('#brandMessage'), error.message);
  }
}

window.editBrand = (brand) => {
  const form = $('#brandForm');
  form.elements.id.value = brand._id;
  form.name.value = brand.name || '';
  form.country.value = brand.country || '';
  form.website.value = brand.website || '';
  form.logoUrl.value = brand.logoUrl || '';
  form.isActive.value = String(Boolean(brand.isActive));
};

window.deactivateBrand = async (id) => {
  if (!confirm('Deactivate this brand?')) return;
  try {
    await apiFetch(`${API}/brands/${id}`, { method: 'DELETE', auth: true });
    setMessage($('#brandMessage'), 'Brand deactivated.', 'success');
    loadBrands();
    loadStats();
  } catch (error) {
    setMessage($('#brandMessage'), error.message);
  }
};

async function saveBrand(event) {
  event.preventDefault();
  const data = objectFromForm(event.target);
  const id = data.id;
  delete data.id;
  try {
    await apiFetch(`${API}/brands${id ? `/${id}` : ''}`, {
      method: id ? 'PUT' : 'POST',
      auth: true,
      body: JSON.stringify(data),
    });
    event.target.reset();
    setMessage($('#brandMessage'), 'Brand saved successfully.', 'success');
    loadBrands();
    loadStats();
  } catch (error) {
    setMessage($('#brandMessage'), error.message);
  }
}

async function loadTypes() {
  try {
    const families = ['road', 'gravel', 'mountain', 'hybrid', 'city', 'e-bike', 'kids', 'other'];
    const responses = await Promise.all(families.map((family) => apiFetch(`${API}/bike-types?family=${encodeURIComponent(family)}`)));
    cachedTypes = responses.flatMap((res) => res.data || [])
      .filter((type, index, array) => array.findIndex((item) => item._id === type._id) === index)
      .sort((a, b) => a.family.localeCompare(b.family) || a.name.localeCompare(b.name));
    $('#typesTable').innerHTML = renderTable(['Name', 'Slug', 'Family', 'Status', 'ID', 'Actions'], cachedTypes.map((type) => `
      <tr>
        <td><strong>${type.name}</strong></td>
        <td>${type.slug}</td>
        <td>${type.family}</td>
        <td><span class="badge ${type.isActive ? 'green' : 'red'}">${type.isActive ? 'Active' : 'Inactive'}</span></td>
        <td class="small">${type._id}</td>
        <td class="actions"><button class="btn btn-soft" onclick='editType(${JSON.stringify(type)})'>Edit</button><button class="btn btn-danger" onclick='deactivateType("${type._id}")'>Deactivate</button></td>
      </tr>
    `));
  } catch (error) {
    setMessage($('#typeMessage'), error.message);
  }
}

window.editType = (type) => {
  const form = $('#typeForm');
  form.elements.id.value = type._id;
  form.name.value = type.name || '';
  form.family.value = type.family || 'road';
  form.description.value = type.description || '';
  form.isActive.value = String(Boolean(type.isActive));
};

window.deactivateType = async (id) => {
  if (!confirm('Deactivate this bike type?')) return;
  try {
    await apiFetch(`${API}/bike-types/${id}`, { method: 'DELETE', auth: true });
    setMessage($('#typeMessage'), 'Bike type deactivated.', 'success');
    loadTypes();
    loadStats();
  } catch (error) {
    setMessage($('#typeMessage'), error.message);
  }
};

async function saveType(event) {
  event.preventDefault();
  const data = objectFromForm(event.target);
  const id = data.id;
  delete data.id;
  try {
    await apiFetch(`${API}/bike-types${id ? `/${id}` : ''}`, {
      method: id ? 'PUT' : 'POST',
      auth: true,
      body: JSON.stringify(data),
    });
    event.target.reset();
    setMessage($('#typeMessage'), 'Bike type saved successfully.', 'success');
    loadTypes();
    loadStats();
  } catch (error) {
    setMessage($('#typeMessage'), error.message);
  }
}

async function loadModels() {
  try {
    const response = await apiFetch(`${API}/bike-models?limit=100`);
    cachedModels = response.data || [];
    $('#modelsTable').innerHTML = renderTable(['Model', 'Brand', 'Family', 'Discipline', 'Sizes', 'ID', 'Actions'], cachedModels.map((model) => `
      <tr>
        <td><strong>${model.name}</strong><br><span class="small">${model.year}</span></td>
        <td>${model.brand?.name || '-'}</td>
        <td>${model.bikeFamily}</td>
        <td>${model.discipline}</td>
        <td>${(model.sizes || []).map((size) => size.label).join(', ')}</td>
        <td class="small">${model._id}</td>
        <td class="actions"><button class="btn btn-soft" onclick='editModel("${model._id}")'>Edit JSON</button><button class="btn btn-danger" onclick='deactivateModel("${model._id}")'>Deactivate</button></td>
      </tr>
    `));
  } catch (error) {
    setMessage($('#modelMessage'), error.message);
  }
}

window.editModel = (id) => {
  const model = cachedModels.find((item) => item._id === id);
  if (!model) return;
  const editable = {
    brand: model.brand?._id || model.brand,
    type: model.type?._id || model.type,
    name: model.name,
    year: model.year,
    bikeFamily: model.bikeFamily,
    discipline: model.discipline,
    material: model.material || 'unknown',
    gender: model.gender || 'unisex',
    priceRange: model.priceRange || undefined,
    sizes: model.sizes || [],
    isActive: model.isActive,
  };
  $('#modelForm').elements.id.value = model._id;
  $('#modelJson').value = JSON.stringify(editable, null, 2);
  $('#modelPreview').textContent = JSON.stringify(model, null, 2);
};

window.deactivateModel = async (id) => {
  if (!confirm('Deactivate this bike model?')) return;
  try {
    await apiFetch(`${API}/bike-models/${id}`, { method: 'DELETE', auth: true });
    setMessage($('#modelMessage'), 'Bike model deactivated.', 'success');
    loadModels();
    loadStats();
  } catch (error) {
    setMessage($('#modelMessage'), error.message);
  }
};

function insertSampleModel() {
  const brandId = cachedBrands[0]?._id || 'PASTE_BRAND_ID_HERE';
  const typeId = cachedTypes.find((type) => type.family === 'gravel')?._id || cachedTypes[0]?._id || 'PASTE_TYPE_ID_HERE';
  const sample = {
    brand: brandId,
    type: typeId,
    name: 'Demo Gravel Pro',
    year: new Date().getFullYear(),
    bikeFamily: 'gravel',
    discipline: 'gravel',
    material: 'carbon',
    gender: 'unisex',
    priceRange: { min: 1800, max: 2600, currency: 'USD' },
    sizes: [
      {
        label: 'M',
        frameSizeCm: 54,
        recommendedHeightMinCm: 170,
        recommendedHeightMaxCm: 180,
        wheelSize: '700c',
        geometry: {
          stackMm: 585,
          reachMm: 386,
          effectiveTopTubeMm: 555,
          seatTubeLengthMm: 540,
          seatTubeAngleDeg: 73.5,
          headTubeAngleDeg: 71.5,
          headTubeLengthMm: 165,
          chainstayLengthMm: 425,
          wheelbaseMm: 1045,
          standoverHeightMm: 775,
          bottomBracketDropMm: 75,
          forkOffsetMm: 50
        },
        defaultSetup: { stemLengthMm: 90, handlebarWidthMm: 440, crankLengthMm: 172.5, tireWidth: '42 mm' }
      }
    ],
    isActive: true
  };
  $('#modelJson').value = JSON.stringify(sample, null, 2);
  $('#modelPreview').textContent = 'Sample JSON inserted. Replace IDs if needed.';
}

async function saveModel(event) {
  event.preventDefault();
  let data;
  try {
    data = JSON.parse($('#modelJson').value);
  } catch (error) {
    setMessage($('#modelMessage'), 'Invalid JSON.');
    return;
  }
  const id = event.target.elements.id.value;
  try {
    await apiFetch(`${API}/bike-models${id ? `/${id}` : ''}`, {
      method: id ? 'PUT' : 'POST',
      auth: true,
      body: JSON.stringify(data),
    });
    event.target.reset();
    $('#modelJson').value = '';
    $('#modelPreview').textContent = 'Saved successfully.';
    setMessage($('#modelMessage'), 'Bike model saved successfully.', 'success');
    loadModels();
    loadStats();
  } catch (error) {
    setMessage($('#modelMessage'), error.message);
  }
}

async function loadHistory() {
  try {
    const response = await apiFetch(`${API}/recommendations?limit=50`, { auth: true });
    const rows = (response.data || []).map((item) => {
      const top = item.results?.[0];
      return `
        <tr>
          <td>${new Date(item.createdAt).toLocaleString()}</td>
          <td>${item.rider?.heightCm || '-'}cm<br><span class="small">${item.rider?.ridingStyle || ''}</span></td>
          <td>${item.filters?.bikeFamily || '-'} / ${item.filters?.discipline || '-'}</td>
          <td><strong>${top ? `${top.brandName} ${top.modelName}` : '-'}</strong><br><span class="small">Size ${top?.sizeLabel || '-'}</span></td>
          <td>${top?.scores?.overallFitScore || '-'}%</td>
          <td class="small">${item._id}</td>
        </tr>
      `;
    });
    $('#historyTable').innerHTML = renderTable(['Date', 'Rider', 'Filter', 'Top Match', 'Score', 'ID'], rows);
  } catch (error) {
    setMessage($('#historyMessage'), error.message);
  }
}

function resetForm(formSelector) {
  const form = $(formSelector);
  form.reset();
  if (form.elements.id) form.elements.id.value = '';
}

async function bootstrapAdmin() {
  await Promise.all([loadStats(), loadBrands(), loadTypes(), loadModels(), loadHistory()]);
}

document.addEventListener('DOMContentLoaded', () => {
  $('#loginForm').addEventListener('submit', login);
  $('#logoutBtn').addEventListener('click', logout);
  $('#refreshStatsBtn').addEventListener('click', loadStats);
  $('#brandForm').addEventListener('submit', saveBrand);
  $('#typeForm').addEventListener('submit', saveType);
  $('#modelForm').addEventListener('submit', saveModel);
  $('#resetBrandBtn').addEventListener('click', () => resetForm('#brandForm'));
  $('#resetTypeBtn').addEventListener('click', () => resetForm('#typeForm'));
  $('#resetModelBtn').addEventListener('click', () => { resetForm('#modelForm'); $('#modelJson').value = ''; $('#modelPreview').textContent = 'Select a row or insert sample JSON.'; });
  $('#sampleModelBtn').addEventListener('click', insertSampleModel);
  $('#loadBrandsAdminBtn').addEventListener('click', loadBrands);
  $('#loadTypesAdminBtn').addEventListener('click', loadTypes);
  $('#loadModelsAdminBtn').addEventListener('click', loadModels);
  $('#loadHistoryBtn').addEventListener('click', loadHistory);
  $$('.tab').forEach((tab) => tab.addEventListener('click', () => activateTab(tab.dataset.tab)));

  syncAuthUI();
});

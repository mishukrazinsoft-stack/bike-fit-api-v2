const API = '/api';

const disciplines = {
  road: ['road', 'race-road', 'endurance-road', 'aero-road', 'time-trial', 'touring'],
  gravel: ['gravel', 'adventure-gravel', 'cyclocross'],
  mountain: ['xc', 'trail', 'enduro', 'downhill', 'all-mountain', 'fat-bike'],
  hybrid: ['hybrid'],
  city: ['city', 'commuter'],
  'e-bike': ['commuter', 'city', 'trail'],
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function showMessage(target, message, type = 'error') {
  target.innerHTML = message ? `<div class="alert ${type}">${message}</div>` : '';
}

function formToPayload() {
  const formData = new FormData($('#recommendationForm'));
  const payload = {};

  for (const [key, value] of formData.entries()) {
    if (value === '') continue;
    if (['height', 'inseam', 'armLength', 'torsoLength', 'shoulderWidth', 'weight', 'limit'].includes(key) && !Number.isNaN(Number(value))) {
      payload[key] = Number(value);
    } else {
      payload[key] = value;
    }
  }

  return payload;
}

function updatePreview() {
  $('#requestPreview').textContent = JSON.stringify(formToPayload(), null, 2);
}

function renderDisciplineOptions() {
  const family = $('#familySelect').value;
  const options = disciplines[family] || ['other'];
  $('#disciplineSelect').innerHTML = options.map((item) => `<option value="${item}">${item}</option>`).join('');
  updatePreview();
}

function scoreBadgeClass(score) {
  if (score >= 85) return 'green';
  if (score >= 70) return 'yellow';
  return 'red';
}

function renderResultCard(item) {
  const score = item.scores?.overallFitScore || 0;
  const warnings = (item.warnings || []).map((warning) => `<li>${warning}</li>`).join('');
  const reasons = (item.reasons || []).map((reason) => `<li>${reason}</li>`).join('');
  const setup = item.recommendedSetup || {};

  return `
    <article class="result-card">
      <div class="score-ring" style="--score:${score}"><span>${score}</span></div>
      <h3>${item.brandName} ${item.modelName}</h3>
      <p class="small">${item.year || ''} • ${item.bikeFamily} • ${item.discipline}</p>
      <div class="actions" style="margin: 12px 0;">
        <span class="badge ${scoreBadgeClass(score)}">${item.fitStatus}</span>
        <span class="badge">Size ${item.sizeLabel}</span>
        ${item.isBetweenSizes ? '<span class="badge yellow">Between sizes</span>' : ''}
      </div>
      <div class="grid grid-2">
        <p class="small"><strong>Comfort:</strong> ${item.scores?.comfortScore ?? '-'}%</p>
        <p class="small"><strong>Performance:</strong> ${item.scores?.performanceScore ?? '-'}%</p>
        <p class="small"><strong>Control:</strong> ${item.scores?.controlScore ?? '-'}%</p>
        <p class="small"><strong>Safety:</strong> ${item.scores?.safetyScore ?? '-'}%</p>
      </div>
      <p class="small"><strong>Setup:</strong> Saddle ${setup.saddleHeightCm || '-'}cm, stem ${setup.stemLengthMm || '-'}mm, handlebar ${setup.handlebarWidthMm || '-'}mm, crank ${setup.crankLengthMm || '-'}mm, tire ${setup.tireWidth || '-'}</p>
      ${warnings ? `<h4>Warnings</h4><ul class="list">${warnings}</ul>` : ''}
      ${reasons ? `<h4>Why</h4><ul class="list">${reasons}</ul>` : ''}
    </article>
  `;
}

async function apiFetch(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json();
  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'Request failed.');
  }
  return data;
}

async function loadBrands() {
  try {
    const response = await apiFetch(`${API}/brands?isActive=true`);
    const brands = response.data || [];
    $('#brandSelect').innerHTML = '<option value="">Any brand</option>' + brands.map((brand) => `<option value="${brand.slug}">${brand.name}</option>`).join('');
  } catch (error) {
    showMessage($('#formMessage'), error.message);
  }
}

async function calculateRecommendation(event) {
  event.preventDefault();
  showMessage($('#formMessage'), 'Calculating...', 'success');
  $('#results').innerHTML = '';
  $('#resultCount').textContent = 'Loading';

  try {
    const response = await apiFetch(`${API}/recommendations/calculate`, {
      method: 'POST',
      body: JSON.stringify(formToPayload()),
    });
    const recommendations = response.data?.recommendations || [];
    $('#resultCount').textContent = `${recommendations.length} result(s)`;
    $('#results').innerHTML = recommendations.map(renderResultCard).join('') || '<p class="small">No result found.</p>';
    showMessage($('#formMessage'), `Done. Recommendation ID: ${response.data.recommendationId}`, 'success');
  } catch (error) {
    $('#resultCount').textContent = 'Error';
    showMessage($('#formMessage'), error.message);
  }
}

async function loadModels() {
  const payload = formToPayload();
  const params = new URLSearchParams();
  if (payload.brandSlug) params.set('brandSlug', payload.brandSlug);
  if (payload.bikeFamily) params.set('bikeFamily', payload.bikeFamily);
  if (payload.discipline) params.set('discipline', payload.discipline);
  params.set('limit', '50');

  try {
    const response = await apiFetch(`${API}/bike-models?${params.toString()}`);
    const models = response.data || [];
    $('#modelCheckboxes').innerHTML = models.map((model) => `
      <label style="display:flex; gap:10px; align-items:flex-start; font-weight:700;">
        <input type="checkbox" value="${model._id}" style="width:auto; margin-top:3px;">
        <span>${model.brand?.name || ''} ${model.name} <small class="small">${model.year} • ${model.discipline}</small></span>
      </label>
    `).join('') || '<p class="small">No models found for selected filters.</p>';
    showMessage($('#formMessage'), `${models.length} model(s) loaded for comparison.`, 'success');
  } catch (error) {
    showMessage($('#formMessage'), error.message);
  }
}

async function compareModels() {
  const modelIds = $$('#modelCheckboxes input:checked').map((input) => input.value);
  if (modelIds.length < 2) {
    showMessage($('#compareMessage'), 'Select at least two bike models.');
    return;
  }

  const payload = { ...formToPayload(), modelIds, limit: 20 };
  delete payload.brandSlug;

  try {
    showMessage($('#compareMessage'), 'Comparing selected models...', 'success');
    const response = await apiFetch(`${API}/recommendations/compare`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const comparison = response.data?.comparison || [];
    $('#compareResults').innerHTML = comparison.map(renderResultCard).join('') || '<p class="small">No comparison result.</p>';
    showMessage($('#compareMessage'), `Done. Best match: ${response.data.bestMatch?.brandName || ''} ${response.data.bestMatch?.modelName || ''}`, 'success');
  } catch (error) {
    showMessage($('#compareMessage'), error.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  renderDisciplineOptions();
  loadBrands();
  updatePreview();

  $('#recommendationForm').addEventListener('input', updatePreview);
  $('#familySelect').addEventListener('change', renderDisciplineOptions);
  $('#recommendationForm').addEventListener('submit', calculateRecommendation);
  $('#loadModelsBtn').addEventListener('click', loadModels);
  $('#compareBtn').addEventListener('click', compareModels);
});

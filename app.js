// Adjust if serving from a different host/port:
const BACKEND_URL = 'http://localhost:8000';

const i18n = {
  en: {
    studentProfile: "Student Profile",
    cutoff: "Cutoff",
    category: "Category",
    district: "District",
    budget: "Annual Budget (₹)",
    preferredBranches: "Preferred Branches",
    multiSelectHint: "Hold Ctrl/Cmd to select multiple",
    needHostel: "Need Hostel",
    firstGen: "First-generation learner",
    ruralBackground: "Rural background",
    weights: "Weights (Advanced)",
    getRecommendations: "Get Recommendations",
    recommendations: "Recommendations",
  },
  ta: {
    studentProfile: "மாணவர் விவரம்",
    cutoff: "மொத்த மதிப்பெண் (Cutoff)",
    category: "வகுப்பு",
    district: "மாவட்டம்",
    budget: "ஆண்டு செலவு (₹)",
    preferredBranches: "விருப்பப் பிரிவுகள்",
    multiSelectHint: "பலவற்றை தேர்வுசெய்ய Ctrl/Cmd அழுத்தி வைக்கவும்",
    needHostel: "விடுதி தேவை",
    firstGen: "முதல் தலைமுறை கற்றவர்",
    ruralBackground: "ஊரக பின்னணி",
    weights: "எடை அமைப்புகள் (மேம்பட்டது)",
    getRecommendations: "பரிந்துரைகளை காண்க",
    recommendations: "பரிந்துரைகள்",
  }
};

const t = (key) => (currentLang === 'ta' ? i18n.ta[key] ?? i18n.en[key] : i18n.en[key]);
let currentLang = 'en';

function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
}

document.getElementById('langToggle').addEventListener('change', (e) => {
  currentLang = e.target.checked ? 'ta' : 'en';
  applyI18n();
});

async function fetchOptions() {
  const res = await fetch(`${BACKEND_URL}/api/options`);
  const data = await res.json();
  const catSel = document.getElementById('category');
  data.categories.forEach(c => {
    const o = document.createElement('option'); o.value = o.textContent = c; catSel.appendChild(o);
  });
  const distSel = document.getElementById('district');
  data.districts.forEach(d => {
    const o = document.createElement('option'); o.value = o.textContent = d; distSel.appendChild(o);
  });
  const branchesSel = document.getElementById('branches');
  data.branches.forEach(b => {
    const o = document.createElement('option'); o.value = o.textContent = b; branchesSel.appendChild(o);
  });
  // weights
  renderWeights(data.default_weights);
}

function renderWeights(w) {
  const wrap = document.getElementById('weights');
  wrap.innerHTML = '';
  Object.entries(w).forEach(([k,v]) => {
    const label = document.createElement('label');
    label.innerHTML = `<span>${k}</span><input type="number" step="0.01" min="0" max="1" value="${v}" data-weight="${k}">`;
    wrap.appendChild(label);
  });
}

function collectWeights() {
  const obj = {};
  document.querySelectorAll('[data-weight]').forEach(inp => {
    obj[inp.getAttribute('data-weight')] = Number(inp.value || 0);
  });
  return obj;
}

function collectProfile(form) {
  const fd = new FormData(form);
  const preferred = Array.from(document.getElementById('branches').selectedOptions).map(o => o.value);
  return {
    name: null,
    cutoff: Number(fd.get('cutoff')),
    category: fd.get('category'),
    preferred_branches: preferred,
    district: fd.get('district'),
    budget: Number(fd.get('budget')),
    first_gen: !!fd.get('first_gen'),
    rural_background: !!fd.get('rural_background'),
    need_hostel: !!fd.get('need_hostel'),
  };
}

function renderTable(items) {
  const container = document.getElementById('tableContainer');
  if (!items.length) {
    container.innerHTML = `<p>No eligible options based on the current inputs. Try lowering cutoffs or adjusting weights.</p>`;
    return;
  }
  const rows = items.map(r => {
    const notes = (r.explanation.notes || []).map(n => `<div>• ${n}</div>`).join('');
    const comps = r.explanation.components;
    const compList = Object.entries(comps).map(([k,v])=>`<div>${k}: ${v.toFixed(2)}</div>`).join('');
    return `
      <tr>
        <td><span class="badge">#${r.rank}</span></td>
        <td><strong>${r.college_name}</strong><br><small>${r.college_code} • ${r.ownership} • ${r.district}</small></td>
        <td>${r.program}</td>
        <td>₹${r.annual_fee.toLocaleString('en-IN')}</td>
        <td>${(r.placement_rate*100).toFixed(0)}%</td>
        <td>${r.quality_score.toFixed(2)}</td>
        <td>${r.distance_km.toFixed(1)} km</td>
        <td>${r.eligibility_margin.toFixed(1)}</td>
        <td>${r.total_score.toFixed(3)}</td>
        <td class="explain">${compList}${notes?`<hr>${notes}`:''}</td>
      </tr>
    `;
  }).join('');
  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>#</th><th>College</th><th>Branch</th><th>Annual Fee</th><th>Placements</th><th>Quality</th><th>Distance</th><th>Elig. Margin</th><th>Total</th><th>Why</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

document.getElementById('profileForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const profile = collectProfile(e.target);
  const weights = collectWeights();
  const body = JSON.stringify({ profile, weights, top_k: 20 });
  const res = await fetch(`${BACKEND_URL}/api/recommendations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body
  });
  const items = await res.json();
  renderTable(items);
});

// init
applyI18n();
fetchOptions();

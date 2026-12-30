(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SAMPLE_PROFILES = [
    { id: 'bm-1', name: 'Ananya Verma', age: 26, gender: 'Bride', community: 'Hindu', city: 'New Delhi, India', role: 'Product Designer' },
    { id: 'bm-2', name: 'Kabir Malhotra', age: 29, gender: 'Groom', community: 'Hindu', city: 'Mumbai, India', role: 'Senior Software Engineer' },
    { id: 'bm-3', name: 'Harpreet Kaur', age: 25, gender: 'Bride', community: 'Sikh', city: 'Chandigarh, India', role: 'Chartered Accountant' },
    { id: 'bm-4', name: 'Rohan Gill', age: 30, gender: 'Groom', community: 'Sikh', city: 'Toronto, Canada', role: 'Civil Engineer' },
    { id: 'bm-5', name: 'Zoya Khan', age: 27, gender: 'Bride', community: 'Muslim', city: 'Bengaluru, India', role: 'Data Analyst' },
    { id: 'bm-6', name: 'Meera Nair', age: 28, gender: 'Bride', community: 'Christian', city: 'London, UK', role: 'Healthcare Consultant' },
  ];

  const STORAGE_KEY = 'bandhan_profiles_v1';
  let userProfiles = [];
  try {
    userProfiles = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(userProfiles)) userProfiles = [];
  } catch {
    userProfiles = [];
  }
  let agentProfiles = [];
  const interests = new Set();
  let serverHealth = { razorpayConfigured: false, upiId: 'takkar.puneet123-2@okicici' };

  function toast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 2800);
  }

  function renderMatches() {
    const gender = $('f-gender').value;
    const comm = $('f-community').value;
    const q = $('f-search').value.trim().toLowerCase();
    const all = [...agentProfiles, ...userProfiles, ...SAMPLE_PROFILES].filter((p) => {
      if (gender !== 'All' && p.gender !== gender) return false;
      if (comm !== 'All' && p.community !== comm) return false;
      if (q && !`${p.name} ${p.city} ${p.role} ${p.community} ${p.education || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const grid = $('matches-grid');
    if (!all.length) {
      grid.innerHTML = '<div class="card muted">No matching profiles found. Try clearing filters or create your 18+ profile below.</div>';
      return;
    }

    grid.innerHTML = all.map((p) => {
      const sent = interests.has(p.id);
      const photoHtml = p.photoDataUrl
        ? `<img src="${esc(p.photoDataUrl)}" alt="${esc(p.name)}" style="width:100%;height:210px;object-fit:cover;border-radius:10px;margin-bottom:10px;border:1px solid var(--border)" />`
        : '';
      return `
        <article class="card">
          ${photoHtml}
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="pill">${esc(p.gender)} • ${esc(p.age)} yrs</span>
            <span class="pill ok">${esc(p.community)}</span>
          </div>
          <h3 style="margin:10px 0 4px">${esc(p.name)}</h3>
          <div class="muted">${esc(p.role)}${p.education ? ` · ${esc(p.education)}` : ''}</div>
          <div class="muted" style="font-size:0.84rem;margin-bottom:8px">${esc(p.city)}</div>
          ${p.about ? `<div class="muted" style="font-size:0.82rem;margin-bottom:10px">${esc(p.about)}</div>` : ''}
          ${p.agentCode ? `<div style="margin-bottom:10px"><span class="pill" style="background:#ffe4e6;color:#9f1239">Agent Verified (${esc(p.agentCode)})</span></div>` : ''}
          <button class="btn ${sent ? '' : 'btn-primary'}" type="button" data-interest="${esc(p.id)}">
            ${sent ? '✓ Interest Sent' : 'Send Interest'}
          </button>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-interest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.interest;
        interests.add(id);
        renderMatches();
        toast('Interest sent! Upgrade to Gold/Platinum to unlock direct contact.');
      });
    });
  }

  ['f-gender', 'f-community', 'f-search'].forEach((id) => {
    $(id).addEventListener('input', renderMatches);
    $(id).addEventListener('change', renderMatches);
  });

  $('profile-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const age = Number($('p-age').value);
    if (age < 18) {
      toast('Strictly 18+ only.');
      return;
    }
    const profile = {
      id: `user-${Date.now()}`,
      name: $('p-name').value.trim(),
      age,
      gender: $('p-gender').value,
      community: $('p-community').value,
      city: $('p-city').value.trim(),
      role: $('p-role').value.trim(),
    };
    userProfiles.unshift(profile);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(userProfiles.slice(0, 20))); } catch {}
    $('profile-form').reset();
    $('p-age').value = '26';
    $('p-18').checked = true;
    renderMatches();
    toast(`18+ Profile published for ${profile.name}!`);
  });

  function openUpiModal(planId, amount) {
    const upi = serverHealth.upiId || 'takkar.puneet123-2@okicici';
    const upiUri = `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent('Bandhan Matrimony')}&am=${amount}&cu=INR&tn=${encodeURIComponent(`Bandhan ${planId} Plan`)}`;
    $('pm-title').textContent = `Bandhan ${planId === 'platinum' ? 'Platinum' : 'Gold'} — ₹${amount.toLocaleString('en-IN')}`;
    $('pm-desc').textContent = serverHealth.razorpayConfigured
      ? 'Pay via UPI QR or Razorpay Checkout.'
      : 'Instant Direct UPI Payment (₹0 gateway fee). Scan QR or tap Open UPI App:';
    $('pm-upi').textContent = upi;
    $('pm-upi-link').href = upiUri;
    $('pm-qr').src = `https://api.qrserver.com/v1/create-qr-code/?size=170x170&data=${encodeURIComponent(upiUri)}`;
    $('pay-modal').hidden = false;
  }

  $('pm-close').addEventListener('click', () => { $('pay-modal').hidden = true; });
  $('pm-copy-upi').addEventListener('click', async () => {
    const upi = $('pm-upi').textContent;
    try {
      await navigator.clipboard.writeText(upi);
      toast(`UPI ID copied: ${upi}`);
    } catch {
      toast(`UPI ID: ${upi}`);
    }
  });

  document.querySelectorAll('[data-buy-plan]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const planId = btn.dataset.buyPlan;
      const amount = Number(btn.dataset.amount) || 1499;
      if (serverHealth.razorpayConfigured) {
        try {
        const res = await fetch('/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ planId, userId: 'web_member' }),
        });
        const data = await res.json();
        if (res.ok && data.orderId && data.keyId && window.Razorpay) {
          const rzp = new window.Razorpay({
            key: data.keyId,
            amount: data.amountPaise,
            currency: data.currency || 'INR',
            name: 'Bandhan Matrimony',
            description: `Bandhan ${planId} Membership`,
            order_id: data.orderId,
            handler: async (resp) => {
              const vRes = await fetch('/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...resp, planId, userId: 'web_member' }),
              });
              const vData = await vRes.json();
              toast(vData.verified ? 'Payment verified! Membership active.' : 'Verification pending.');
            },
          });
          rzp.open();
          return;
        }
        } catch {}
      }
      openUpiModal(planId, amount);
    });
  });

  async function loadHealth() {
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      serverHealth = { ...serverHealth, ...data };
      $('pay-status-bar').innerHTML = data.razorpayConfigured
        ? `<span class="pill ok">Razorpay ${esc(data.mode)} Active + Direct UPI (${esc(data.upiId)})</span>`
        : `<span class="pill ok">Live Payments Active: Razorpay.me (@puneet6573) + Direct UPI (${esc(data.upiId)})</span>`;
    } catch {
      $('pay-status-bar').innerHTML = `<span class="pill ok">Live Payments Active: Razorpay.me (@puneet6573) + Direct UPI (takkar.puneet123-2@okicici)</span>`;
    }
  }

  async function loadAgentProfiles() {
    try {
      const res = await fetch('/api/profiles');
      const data = await res.json();
      if (data.ok && Array.isArray(data.profiles)) {
        agentProfiles = data.profiles;
        renderMatches();
      }
    } catch {}
  }

  renderMatches();
  loadAgentProfiles();
  loadHealth();
})();

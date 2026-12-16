// Branded PilotOpsAI / Retentia slides rendered as a full-screen overlay inside the recorded browser page.
// Colours come from the sampled logo (navy) plus the fixed PilotOpsAI palette.
export const PALETTE = { navy: "#0F172A", sky: "#0EA5E9", white: "#FFFFFF", surface: "#F8FAFC", hairline: "#E2E8F0", glass: "#1E293B", slate: "#64748B" };

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function css(p) {
  return `
  #pilot-overlay{position:fixed;inset:0;pointer-events:none;z-index:2147483600;font-family:"Segoe UI",Inter,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;transition:opacity 1.2s ease;}
  :where(#pilot-overlay *){box-sizing:border-box;margin:0;padding:0}
  .ps{position:absolute;inset:0;display:flex;flex-direction:column;padding:72px 120px 96px;opacity:0;transition:opacity .9s ease}
  .ps.on{opacity:1}
  .light{background:${p.white};color:${p.navy}}
  .dark{background:radial-gradient(1200px 700px at 85% 10%, #13224a 0%, ${p.navy} 60%);color:${p.white}}
  .hdr{display:flex;align-items:center;gap:28px;height:64px}
  .hdr img{height:54px}
  .pill{display:inline-flex;align-items:center;height:40px;padding:0 20px;border-radius:999px;font-size:19px;font-weight:600;letter-spacing:.2px}
  .pill.sky{background:${p.sky};color:${p.white}}
  .pill.ghost{border:2px solid ${p.sky};color:${p.sky}}
  .kicker{margin-top:84px;font-size:22px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:${p.sky}}
  h1.hl{margin-top:16px;font-size:76px;line-height:1.05;font-weight:800;letter-spacing:-1.5px;max-width:1500px}
  .sub{margin-top:22px;font-size:28px;line-height:1.4;color:${p.slate};max-width:1400px}
  .dark .sub{color:#94A3B8}
  .grid3{margin-top:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:36px}
  .pc{background:${p.surface};border:1px solid ${p.hairline};border-radius:18px;overflow:hidden;box-shadow:0 18px 40px -24px rgba(15,23,42,.35)}
  .pc .bar{height:8px;background:${p.sky}}
  .pc .in{padding:34px 36px 38px}
  .pc .n{font-size:20px;font-weight:700;color:${p.sky};letter-spacing:2px}
  .pc h3{margin-top:10px;font-size:34px;font-weight:750;color:${p.navy}}
  .pc .stat{margin-top:18px;font-size:46px;font-weight:800;color:${p.navy};letter-spacing:-1px}
  .pc .stat small{font-size:22px;font-weight:600;color:${p.slate};letter-spacing:0;margin-left:8px}
  .pc p{margin-top:12px;font-size:24px;line-height:1.45;color:${p.slate}}
  .flow{margin-top:auto;display:flex;align-items:stretch;gap:0}
  .st{flex:1;background:${p.glass};border:1px solid rgba(148,163,184,.18);border-radius:18px;padding:34px 30px 36px;box-shadow:0 0 0 1px rgba(14,165,233,.0)}
  .st .num{width:52px;height:52px;border-radius:14px;background:${p.sky};color:${p.white};display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:800}
  .st h3{margin-top:22px;font-size:32px;font-weight:750}
  .st .tag{margin-top:10px;font-family:Consolas,"SFMono-Regular",monospace;font-size:19px;color:${p.sky}}
  .st p{margin-top:12px;font-size:22px;line-height:1.45;color:#94A3B8}
  .arrow{width:74px;display:flex;align-items:center;justify-content:center}
  .arrow svg{width:60px;height:24px}
  .anim{opacity:0;transform:translateY(28px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1)}
  .on .anim.go{opacity:1;transform:none}
  .arrow.anim{transform:translateX(-14px)}
  .on .arrow.anim.go{transform:none}
  .active{border-color:${p.sky}!important;box-shadow:0 0 0 2px ${p.sky},0 20px 50px -20px rgba(14,165,233,.55)!important}
  .close{align-items:center;text-align:center;justify-content:center;padding-bottom:150px}
  .close .logo{height:92px}
  .close .brand{margin-top:22px;font-size:24px;font-weight:600;color:${p.slate};letter-spacing:.5px}
  .close h1.hl{margin-top:56px;font-size:74px;max-width:1600px}
  .close .sub{margin-top:26px;max-width:1250px}
  .cta{margin-top:56px;display:flex;align-items:center;gap:28px;padding:26px 30px 26px 40px;border:2px solid ${p.sky};border-radius:20px;background:${p.surface}}
  .cta span{font-size:27px;color:${p.navy};font-weight:600}
  .cta .pill{height:58px;font-size:28px;padding:0 30px}
  .foot{position:absolute;left:0;right:0;bottom:0;height:12px;background:linear-gradient(90deg,${p.navy} 0 70%,${p.sky} 70% 100%)}
  `;
}

export function overlayHtml(p, logos) {
  const arrow = `<svg viewBox="0 0 60 24"><path d="M2 12h50" stroke="${p.sky}" stroke-width="4" stroke-linecap="round"/><path d="M44 4l12 8-12 8" fill="none" stroke="${p.sky}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const pillars = [
    ["01", "Bloated Legacy Suites", "&lt;25%", "feature adoption", "High annual contracts and 6-month implementations for tools teams barely use."],
    ["02", "Blind-Spot Churn", "Renewal week", "", "Customer health buried in disconnected spreadsheets until it is too late."],
    ["03", "Executive Time Drain", "Noise &gt; signal", "", "Founders &amp; VPs digging through dashboards instead of acting on what matters."],
  ];
  const steps = [
    ["Mirror Your Org", "CEO → VP → Director → CSM", "Role-based visibility that follows your real reporting chain."],
    ["Define Lean KPIs", "Quant + Qual metrics", "Track only the signals your business actually runs on."],
    ["Ingest in Seconds", "One-click Excel / CSV", "Map columns once. Zero heavy CRM setup."],
    ["Act on Signal", "IF / AND / OR rules", "Risk scores with transparent, line-by-line explainability."],
  ];
  return `<style>${css(p)}</style>
  <section class="ps light" id="card1">
    <div class="hdr anim" data-at="0"><img src="${logos.onLight}" alt="PilotOpsAI"><span class="pill sky">PilotOpsAI presents Retentia</span></div>
    <div class="kicker anim" data-at="0.06">The startup CS trap</div>
    <h1 class="hl anim" data-at="0.1">Stop Paying Enterprise Prices for Shelfware</h1>
    <div class="grid3">
      ${pillars.map(([n, h, stat, small, body], i) => `<div class="pc anim" data-at="${0.28 + i * 0.16}"><div class="bar"></div><div class="in"><div class="n">${n}</div><h3>${h}</h3><div class="stat">${stat}${small ? `<small>${small}</small>` : ""}</div><p>${body}</p></div></div>`).join("")}
    </div>
  </section>
  <section class="ps dark" id="card2">
    <div class="hdr anim" data-at="0"><img src="${logos.onDark}" alt="PilotOpsAI"><span class="pill ghost">Retentia — A PilotOpsAI Product</span></div>
    <div class="kicker anim" data-at="0.06">How Retentia works</div>
    <h1 class="hl anim" data-at="0.1">Precision Early-Warning for Customer Health</h1>
    <div class="flow">
      ${steps.map(([h, tag, body], i) => `${i ? `<div class="arrow anim" data-at="${0.25 + i * 0.14 - 0.05}">${arrow}</div>` : ""}<div class="st anim" data-at="${0.25 + i * 0.14}" data-step="${i}"><div class="num">${i + 1}</div><h3>${h}</h3><div class="tag">${esc(tag)}</div><p>${body}</p></div>`).join("")}
    </div>
  </section>
  <section class="ps light close" id="closing">
    <img class="logo anim" data-at="0" src="${logos.onLight}" alt="PilotOpsAI">
    <div class="brand anim" data-at="0.04">Retentia · A PilotOpsAI Product</div>
    <h1 class="hl anim" data-at="0.1">Spot Churn Early. Protect Net Revenue.<br>Lead With Clarity.</h1>
    <p class="sub anim" data-at="0.22">Built by PilotOpsAI for Founders, CEOs, and Customer Success Leaders who want signal without the bloat.</p>
    <div class="cta anim" data-at="0.4"><span>Book a personalized walkthrough or launch your workspace:</span><span class="pill sky">→ sales@pilotopsai.co</span></div>
    <div class="foot"></div>
  </section>`;
}

/** Browser-side controller, installed with addInitScript. Exposes window.__pilot.{show, hide}. */
export function overlayController(html, introOnFirstLogin) {
  return `(() => {
    const HTML = ${JSON.stringify(html)};
    const ensure = () => {
      let o = document.getElementById("pilot-overlay");
      if (!o) { o = document.createElement("div"); o.id = "pilot-overlay"; o.innerHTML = HTML; document.documentElement.appendChild(o); }
      return o;
    };
    // seconds: total on-screen time of the card; children animate at data-at * seconds
    const show = (id, seconds, { fadeIn = 0.9 } = {}) => {
      const o = ensure(); o.style.opacity = "1"; o.style.display = "block";
      const cur = document.getElementById("__demoCursor"); if (cur) cur.style.visibility = "hidden";
      o.querySelectorAll(".ps").forEach((s) => { if (s.id !== id) s.classList.remove("on"); });
      const s = o.querySelector("#" + id);
      s.style.transitionDuration = fadeIn + "s";
      requestAnimationFrame(() => s.classList.add("on"));
      s.querySelectorAll(".anim").forEach((el) => {
        const at = Number(el.dataset.at || 0) * seconds * 1000;
        setTimeout(() => el.classList.add("go"), at + 150);
        if (el.dataset.step) {
          setTimeout(() => { s.querySelectorAll(".st").forEach((x) => x.classList.remove("active")); el.classList.add("active"); }, at + 400);
        }
      });
    };
    const hide = (secs = 1.2) => { const cur = document.getElementById("__demoCursor"); if (cur) cur.style.visibility = "visible"; const o = document.getElementById("pilot-overlay"); if (!o) return; o.style.transition = "opacity " + secs + "s ease"; o.style.opacity = "0"; setTimeout(() => o.remove(), secs * 1000 + 50); };
    window.__pilot = { show, hide };
    ${introOnFirstLogin ? `
    if (location.pathname === "/login" && !sessionStorage.getItem("pilotIntroShown")) {
      sessionStorage.setItem("pilotIntroShown", "1");
      const start = () => { const o = ensure(); o.querySelector("#card1").classList.add("on"); o.querySelector("#card1").style.transition = "none"; };
      if (document.documentElement) start(); else document.addEventListener("readystatechange", start, { once: true });
    }` : ""}
  })();`;
}

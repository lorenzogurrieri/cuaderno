/* Cuaderno de Sala · cuentas (Supabase) e IA (función de Supabase «ia»).
   Ofrece a la página la misma interfaz que usa dentro de Claude: claude.use('db' | 'user' | 'sample' | 'downloads'). */
(function(){
  const C = window.CUADERNO_CONFIG || {};
  // PÁGINA DE PRUEBA: la cuenta se usa solo para la IA. La sala es ficticia y vive en este navegador, con claves «prueba:…».
  // No lee ni escribe la tabla de cuadernos de Supabase ni los datos que la web publicada guarda en este navegador.
  const LS = window.localStorage, P = Storage.prototype, og = P.getItem, os = P.setItem, orm = P.removeItem;
  P.getItem = function(k){ return og.call(this, this===LS ? 'prueba:'+k : k); };
  P.setItem = function(k,v){ return os.call(this, this===LS ? 'prueba:'+k : k, v); };
  P.removeItem = function(k){ return orm.call(this, this===LS ? 'prueba:'+k : k); };
  const docs = new Map(), KEY = 'docs';
  const guardar = () => { try{ LS.setItem(KEY, JSON.stringify(Object.fromEntries(docs))); }catch(e){} };
  const sala = (async () => {
    let o = null; try{ o = JSON.parse(LS.getItem(KEY) || 'null'); }catch(e){}
    if(!o) o = await (await fetch('prueba.json?v=' + Date.now())).json();
    for(const [k,v] of Object.entries(o)) docs.set(k, v);
  })();
  const aviso = () => { const d = document.createElement('div'); d.setAttribute('role','note');
    d.style.cssText = 'position:sticky;top:0;z-index:50;background:#F6E7C8;color:#3b2f1a;font:14px/1.4 system-ui,sans-serif;padding:8px 16px;text-align:center;border-bottom:1px solid #e2cfa6';
    d.innerHTML = '<b>Página de prueba.</b> Sala y niños ficticios, con el prompt nuevo. No toca tu cuaderno real: lo que cambies queda solo en este navegador. <button type="button" style="font:inherit;text-decoration:underline;background:none;border:0;color:inherit;cursor:pointer">Volver a empezar</button>';
    let seguro = false; const b = d.querySelector('button');
    b.onclick = () => { if(!seguro){ seguro = true; b.textContent = '¿Borrar lo que probaste? Tocá otra vez'; setTimeout(() => { seguro = false; b.textContent = 'Volver a empezar'; }, 4000); return; }
      ['docs','informes-sala-v2','informes2-ui','informes2-actual','cuaderno-pref'].forEach(k => LS.removeItem(k)); location.reload(); };
    document.body.prepend(d); };
  document.body ? aviso() : document.addEventListener('DOMContentLoaded', aviso, {once:true});
  const configurado = C.supabaseUrl && !/TU-PROYECTO/.test(C.supabaseUrl) && C.supabaseAnonKey && !/TU-ANON/.test(C.supabaseAnonKey);
  if(!configurado || !window.supabase){ console.warn('Cuaderno de Sala: falta completar config.js'); return; }
  window.__cuentaWeb = true;
  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, {auth:{storageKey:'prueba-auth'}});
  let sesion = null, avisar = null;
  const listo = new Promise(res => { avisar = res; });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const cuandoListo = fn => document.body ? fn() : document.addEventListener('DOMContentLoaded', fn, {once:true});
  function pantalla(modo, msg, err){ cuandoListo(() => pantallaYa(modo, msg, err)); }
  function pantallaYa(modo, msg, err){
    let el = document.getElementById('cuenta');
    if(!el){ el = document.createElement('div'); el.id = 'cuenta'; el.className = 'overlay'; document.body.appendChild(el); }
    el.hidden = false; document.body.style.overflow = 'hidden';
    if(modo==='olvido' && !C.mailRecuperacion){
      el.innerHTML = `<div class="ovcard cuentaf"><div class="ovfecha">Cuaderno de Sala</div><div class="ovhola">Recuperar la contraseña</div>
        <p class="small" style="margin:0">Por ahora la web no manda mails para recuperar la contraseña. Pedile ayuda a quien te compartió el Cuaderno: te la restablece y no perdés nada de lo que cargaste.</p>
        <button type="button" class="btn pri big" data-m="entrar" style="width:100%;justify-content:center">Volver</button></div>`;
      el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => pantalla(b.dataset.m)); return;
    }
    const titulo = {entrar:'Entrar a tu cuaderno', crear:'Crear tu cuenta', olvido:'Recuperar la contraseña', nueva:'Elegí una contraseña nueva'}[modo];
    el.innerHTML = `<form class="ovcard cuentaf" novalidate>
      <div class="ovfecha">Cuaderno de Sala</div><div class="ovhola">${titulo}</div>
      ${msg?`<p class="small" style="margin:0;color:${err?'var(--err)':'var(--ink)'}">${esc(msg)}</p>`:''}
      ${modo!=='nueva'?`<label class="field" style="width:100%;text-align:left">Email<input type="email" id="cEmail" autocomplete="email" required></label>`:''}
      ${modo!=='olvido'?`<label class="field" style="width:100%;text-align:left">${modo==='nueva'?'Contraseña nueva':'Contraseña'}<input type="password" id="cPass" autocomplete="${modo==='entrar'?'current-password':'new-password'}" minlength="6" required></label>`:''}
      ${modo==='crear'||modo==='nueva'?`<label class="field" style="width:100%;text-align:left">Repetí la contraseña<input type="password" id="cPass2" autocomplete="new-password" minlength="6" required></label><p class="small muted" style="margin:-4px 0 0;text-align:left">Elegí una que recuerdes: la vas a usar cada vez que entres.</p>`:''}
      <button class="btn pri big" type="submit" style="width:100%;justify-content:center">${{entrar:'Entrar', crear:'Crear cuenta', olvido:'Mandarme el link', nueva:'Guardar contraseña'}[modo]}</button>
      ${modo==='entrar'?`<div class="row" style="justify-content:space-between;width:100%"><span class="small muted">Entrá con tu cuenta de siempre</span><button type="button" class="linkish" data-m="olvido">Olvidé mi contraseña</button></div>`:''}
      ${modo==='crear'||modo==='olvido'?`<button type="button" class="linkish" data-m="entrar">Ya tengo cuenta</button>`:''}
      <p class="small muted" style="margin:0">Tus datos y los de tus alumnos son privados: solo vos los ves.</p></form>`;
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => pantalla(b.dataset.m));
    const f = el.querySelector('form');
    f.onsubmit = async ev => {
      ev.preventDefault();
      const email = (el.querySelector('#cEmail')?.value || '').trim(), pass = el.querySelector('#cPass')?.value || '';
      const btn = f.querySelector('[type=submit]'); btn.disabled = true;
      try{
        if(modo==='entrar'){ const {error} = await sb.auth.signInWithPassword({email, password:pass}); if(error) throw error; }
        else if(modo==='crear'){
          if(!/^\S+@\S+\.\S+$/.test(email)) throw {message:'Revisá el email: parece incompleto.'};
          if(pass.length<6) throw {message:'La contraseña tiene que tener al menos 6 caracteres.'};
          if(pass !== (el.querySelector('#cPass2')?.value||'')) throw {message:'Las dos contraseñas no coinciden.'};
          const {data, error} = await sb.auth.signUp({email, password:pass, options:{emailRedirectTo: location.origin}}); if(error) throw error;
          if(!data.session){ pantalla('entrar','Te mandamos un mail para confirmar la cuenta. Abrilo y después entrá acá.'); return; }
        }
        else if(modo==='olvido'){ const {error} = await sb.auth.resetPasswordForEmail(email, {redirectTo: location.origin}); if(error) throw error; pantalla('entrar','Si el email tiene cuenta, te llegó un link para elegir una contraseña nueva.'); return; }
        else if(modo==='nueva'){ if(pass.length<6) throw {message:'La contraseña tiene que tener al menos 6 caracteres.'}; if(pass !== (el.querySelector('#cPass2')?.value||'')) throw {message:'Las dos contraseñas no coinciden.'}; const {error} = await sb.auth.updateUser({password:pass}); if(error) throw error; }
      }catch(e){ btn.disabled = false; const m = String(e?.message||'');
        pantalla(modo, /invalid login/i.test(m)?'El email o la contraseña no coinciden.':/registered/i.test(m)?'Ese email ya tiene cuenta. Probá entrar.':/confirm/i.test(m)?'Falta confirmar la cuenta desde el mail que te mandamos.':/rate limit|too many/i.test(m)?'Hubo demasiados intentos seguidos. Esperá unos minutos y probá de nuevo.':/fetch|network/i.test(m)?'No hay conexión a internet. Revisala y probá de nuevo.':/invalid.*email|email.*invalid|validate email/i.test(m)?'Revisá el email: parece incompleto.':/not authorized/i.test(m)?'No pudimos mandar el mail a esa dirección.':/password/i.test(m)&&/char|length|short/i.test(m)?'La contraseña tiene que tener al menos 6 caracteres.':/[áéíóúñ¿]|^(La|Las|Revisá|Ese|El)\b/.test(m)?m:'No se pudo. Probá de nuevo.', true); }
    };
    setTimeout(() => el.querySelector('input')?.focus(), 30);
  }
  function cerrarPantalla(){ const el = document.getElementById('cuenta'); if(el){ el.hidden = true; el.innerHTML=''; } if(document.body) document.body.style.overflow=''; }

  sb.auth.onAuthStateChange((ev, ses) => {
    if(ev === 'PASSWORD_RECOVERY'){ sesion = ses; pantalla('nueva'); return; }
    if(ses){ sesion = ses; cerrarPantalla(); avisar && avisar(); }
  });
  sb.auth.getSession().then(({data}) => { if(data.session){ sesion = data.session; avisar(); } else if(!/type=recovery/.test(location.hash)) pantalla('entrar'); });

  const db = { collection(){ return {
    get: async () => { await sala; return {docs: [...docs].map(([id,d]) => ({id, data: () => JSON.parse(JSON.stringify(d))}))}; },
    doc: id => ({ set: async b => { docs.set(id, JSON.parse(JSON.stringify(b))); guardar(); }, delete: async () => { docs.delete(id); guardar(); } })
  }; } };
  const user = { id: async () => 'prueba', isOwner: () => true, canEdit: () => true };
  const aB64 = b => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok({type: b.type || 'image/jpeg', data: String(r.result).split(',')[1]}); r.onerror = mal; r.readAsDataURL(b); });
  async function ia(input, opts = {}, json){
    const body = {prompt: typeof input === 'string' ? input : (input.at(-1)?.content || ''), json: !!json, tier: opts.modelTier || 'default'};
    if(opts.images?.length) body.images = await Promise.all(opts.images.slice(0,4).map(aB64));
    const pedir = async tok => { try{ return await fetch(C.supabaseUrl+'/functions/v1/ia', {method:'POST', headers:{'content-type':'application/json', apikey: C.supabaseAnonKey, authorization:'Bearer '+(tok||'')}, body: JSON.stringify(body), signal: opts.signal}); }
      catch(e){ if(e?.name==='AbortError') throw {code:'cancelled'}; throw {code:'error'}; } };
    const {data} = await sb.auth.getSession();
    let r = await pedir(data.session?.access_token);
    if(r.status===401){ const x = await sb.auth.refreshSession().catch(() => ({})); if(x?.data?.session) r = await pedir(x.data.session.access_token); }
    if(r.status===502 && !opts.signal?.aborted){ await new Promise(ok => setTimeout(ok, 1500)); r = await pedir((await sb.auth.getSession()).data.session?.access_token); }
    const out = await r.json().catch(() => ({}));
    if(r.status===429) throw {code:'rate_limited'};
    if(r.status===401) throw {code:'session_expired'};
    if(!r.ok) throw {code: out.error==='invalid_json' ? 'invalid_json' : out.error==='config' ? 'config' : 'error'};
    return out;
  }
  const sample = async (input, opts) => { const o = await ia(input, opts, false); return {text: o.text || '', truncated: false}; };
  // Pedimos texto y leemos el JSON acá, tolerando saltos de línea y comillas sin escapar.
  function leerJSON(t){
    t = String(t||'').replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'');
    const i = t.indexOf('{'), j = t.lastIndexOf('}'); if(i<0 || j<=i) return null;
    t = t.slice(i, j+1);
    try{ return JSON.parse(t); }catch{}
    let o = '', dentro = false;
    for(let k=0; k<t.length; k++){
      const c = t[k];
      if(!dentro){ o += c; if(c==='"') dentro = true; continue; }
      if(c==='\\'){ o += c + (t[k+1]||''); k++; continue; }
      if(c==='"'){ const resto = t.slice(k+1).match(/^\s*(.)/); if(!resto || /[,}\]:]/.test(resto[1])){ o += c; dentro = false; } else o += '\\"'; continue; }
      if(c==='\n'){ o += '\\n'; continue; } if(c==='\r') continue; if(c==='\t'){ o += '\\t'; continue; }
      o += c;
    }
    try{ return JSON.parse(o); }catch{ return null; }
  }
  sample.json = async (input, opts) => { const o = await ia(input, opts, false); const j = leerJSON(o.text); if(!j) throw {code:'invalid_json'}; return j; };
  sample.limits = async () => ({images: true});
  // ¿Está activada la IA? (si falta la clave en el servidor, no mostramos los botones de IA)
  const iaActiva = fetch(C.supabaseUrl+'/functions/v1/ia', {method:'POST', headers:{'content-type':'application/json', apikey: C.supabaseAnonKey}, body:'{}'})
    .then(r => r.json().then(o => o.error !== 'config').catch(() => true)).catch(() => true);
  const downloads = { save: async ({filename, data}) => { const url = URL.createObjectURL(data), a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); } };
  window.claude = { use: async n => { await listo; if(n==='sample') return (await iaActiva) ? sample : null; return ({db, user, sample, downloads})[n] || null; } };
  window.cuadernoSalir = async () => { try{ localStorage.removeItem('informes-sala-v2'); }catch(e){} await sb.auth.signOut({scope:'local'}); location.reload(); };
})();

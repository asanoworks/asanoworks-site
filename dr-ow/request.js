(() => {
  const form = document.querySelector('#entry form');
  const plan = form.elements.plan;
  const confirm = document.querySelector('#review');
  const status = document.querySelector('#result');
  const send = confirm.querySelector('.send');
  const edit = confirm.querySelector('.edit');
  const details = confirm.querySelector('dl');
  const preview = form.hasAttribute('data-preview');
  let pending = false;
  let started = false;
  const sources = new Map([['/', 'home'], ['/index.html', 'home'],
    ['/price.html', 'price'], ['/works-dr-ow.html', 'works']]);
  const ref = document.referrer ? new URL(document.referrer) : null;
  const entry_source = ref?.origin === location.origin
    ? sources.get(ref.pathname) || 'internal' : 'other';

  // Only fixed labels. Never read field contents or server messages for analytics.
  function track(event, extra = {}) {
    if (preview) return;
    try {
      window.gtag?.('event', event, {
        entry_source, contact_route: 'dr_ow',
        diagnosis_plan: plan.selectedIndex === 1 ? 'precision' : 'free', ...extra
      });
    } catch { /* Analytics must not interrupt a request. */ }
  }
  form.addEventListener('input', () => {
    if (started) return;
    started = true;
    track('dr_ow_form_start');
  });

  function back() {
    if (pending) return;
    confirm.hidden = true;
    form.hidden = false;
    status.textContent = '';
  }
  document.querySelectorAll('a[href="#entry"]').forEach(link => {
    link.addEventListener('click', () => {
      if (pending) return;
      back();
      if (link.dataset.plan) plan.selectedIndex = Number(link.dataset.plan);
      track('dr_ow_apply_click', {
        cta_position: link.closest('#plans') ? 'plans' : link.closest('.hero') ? 'hero' : 'nav'
      });
    });
  });
  edit.onclick = () => { back(); plan.focus(); };
  form.oninput = e => e.target.setCustomValidity('');
  form.onsubmit = event => {
    event.preventDefault();
    if (pending || form.hidden) return;
    const site = form.elements.website;
    const name = form.elements.name;
    if (!name.value.trim()) name.setCustomValidity('お名前を入力してください。');
    try {
      const u = new URL(site.value);
      if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) throw Error();
    } catch {
      site.setCustomValidity('http:// または https:// で始まる公開URLを入力してください。');
    }
    if (!form.reportValidity()) return;
    details.replaceChildren();
    for (const field of form.querySelectorAll('[name]')) {
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = field.labels[0].firstChild.textContent;
      dd.textContent = field.value.trim() || '未記入';
      details.append(dt, dd);
    }
    form.hidden = true;
    confirm.hidden = false;
    track('dr_ow_review');
    send.textContent = plan.selectedIndex ? '精密診断の相談を送信する' : '無料診断を申し込む';
    confirm.querySelector('h3').focus();
  };
  send.onclick = async () => {
    if (pending || confirm.hidden) return;
    pending = send.disabled = edit.disabled = true;
    const data = new FormData(form);
    data.set('subject', '【Dr.Ow】' + plan.value);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    status.textContent = '送信中…';
    try {
      if (!preview) {
        const response = await fetch(form.action, {
          method:'POST', headers:{Accept:'application/json'}, body:data,
          signal:controller.signal, redirect:'error'
        });
        if (!response.ok) throw Error();
        const result = await response.json();
        if (result?.ok !== true || result.error || result.errors?.length) throw Error();
      }
      confirm.hidden = true;
      status.textContent = preview ? '送信完了のプレビューです。入力内容は送信されていません。'
        : plan.selectedIndex ? '精密診断のご相談を受け付けました。メールでご連絡します。'
        : '無料診断のお申し込みを受け付けました。診断書はメールでお届けします。';
      track('generate_lead');
      started = false;
      form.reset();
    } catch {
      track('dr_ow_submit_error');
      status.textContent = '送信を確認できませんでした。入力内容と通信状況をご確認ください。';
    } finally {
      clearTimeout(timeout);
      pending = send.disabled = edit.disabled = false;
      status.focus();
    }
  };
  form.querySelector('button').disabled = false;
})();
let flip=false;document.querySelectorAll('#faq details').forEach(el=>el.addEventListener('toggle',()=>{flip=!flip;document.querySelector('.perch').classList.toggle('left',flip)}));
const reports=Array.from({length:6},(_,i)=>"detail"+(i+1)+".png");
const view=document.querySelector('#paperView');view.onclick=()=>view.classList.toggle('zoom');
const pages=[["総評","予約前の迷いを減らす","トップ・メニュー・予約の3ページを確認。スマホでの読みやすさと写真の表示速度を優先して改善しましょう。"],["ページ別評価","スマホで差がつくのはメニュー","表示速度のスコア例（PC／スマホ）","トップ　96／91","メニュー　89／67","予約　98／96"],["表示速度","大きな写真を表示サイズに合わせる","メニューの先頭写真は幅3,600px。スマホでは幅360pxで表示されています。","表示幅と画面密度に合う画像を用意し、主要コンテンツの表示時間（LCP）を改善前の3.8秒と比較します。"],["読みやすさ","予約ボタンの白文字を見やすく","金色の背景と白文字のコントラスト比は2.68：1。通常文字の目安は4.5：1以上です。","背景を #B89A5E から #8B733D に変更すると、4.55：1になります。"],["スマホ・検索・導線","予約の入口をメニューの近くに","幅390pxと320pxで横はみ出しはありません。内部リンク切れは0件。各ページに固有のタイトルがあります。","メニューから予約するには一度トップへ戻る必要があります。料金の下に予約リンクを追加しましょう。"],["次の一歩","直す順番と確かめ方","優先度 高　予約ボタンの配色を直し、文字との明るさの差を再測定。","優先度 高　メニュー写真を軽量化し、同じ条件で表示時間を比較。","優先度 中　メニューから予約ページへ直接進めるかスマホで確認。"]];const $=s=>document.querySelector(s),dlg=$('#samples');let page=0,full;
function drawPage(){
let [label,title,...text]=pages[page];
view.classList.remove('zoom');const pic=new Image();pic.src=full?reports[page]:document.querySelector('.sheet img').src;pic.alt=full?[label,title,...text].join('。'):'喫茶こもれび。4項目良好。予約ボタンの配色に改善の余地。';view.replaceChildren(pic);view.scrollTop=view.scrollLeft=0;
$('.exampleNav').style.display=full?'flex':'none';$('#prev').disabled=page===0;$('#next').disabled=page===5;$('output').textContent=(page+1)+' / 6';dlg.scrollTop=0}
$('#next').onclick=()=>{page++;drawPage()};$('#prev').onclick=()=>{page--;drawPage()};
document.querySelectorAll('[data-example]').forEach(el=>el.onclick=()=>{page=0;full=el.dataset.example==='full';drawPage();dlg.showModal()});
document.querySelectorAll('.close').forEach(el=>el.onclick=()=>el.closest('dialog').close());

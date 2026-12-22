import React, { useEffect, useMemo, useState } from 'react';
import { toyMaster, TOY_SERIES, TOY_RELEASES, TOY_ITEMS } from './toyMaster';
import CategoryTabs from './components/CategoryTabs';

// おもちゃ専用キー。既存カードのIndexedDBやLocalStorageには触れません。
const KEY = 'precure-toy-ownership-v1';
const PAGE_SIZE = 50;
function readSaved() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('保存形式が不正です');
    return parsed;
  } catch (e) { throw new Error('おもちゃ所持データを読み込めません: ' + e.message); }
}
function saveFile(data) {
  const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), counts: data }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'precure-toy-backup.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
export default function ToyCollection({ onBack }) {
  const [counts, setCounts] = useState({});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [series, setSeries] = useState(TOY_SERIES[0]);
  const [release, setRelease] = useState('');
  const [query, setQuery] = useState('');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  useEffect(() => { try { setCounts(readSaved()); setReady(true); } catch (e) { setError(e.message); } }, []);
  const update = (id, value) => {
    if (!ready) return;
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 0 || n > 99999) return;
    const next = { ...counts };
    if (n === 0) delete next[id]; else next[id] = n;
    try { localStorage.setItem(KEY, JSON.stringify(next)); setCounts(next); setError(''); }
    catch (e) { setError('保存に失敗しました。空き容量やサイトデータを確認してください。'); }
  };
  const filtered = useMemo(() => toyMaster.filter(t =>
    (!series || t.series === series) && (!release || t.release === release) &&
    (!ownedOnly || (counts[t.id] || 0) > 0) &&
    (!query || [t.name, t.number, t.memo, t.item].some(s => s.toLowerCase().includes(query.toLowerCase())))
  ), [series, release, ownedOnly, query, counts]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const shown = filtered.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);
  const ownedKinds = toyMaster.filter(t => (counts[t.id] || 0) > 0).length;
  const total = toyMaster.filter(t=>t.series===series).reduce((a,t)=>a+(Number(counts[t.id])||0),0);
  const seriesToys=toyMaster.filter(t=>t.series===series);
  const seriesOwned=seriesToys.filter(t=>(counts[t.id]||0)>0).length;
  const percent=seriesToys.length?Math.round(seriesOwned/seriesToys.length*1000)/10:0;
  const selectedIndex=filtered.findIndex(t=>t.id===selectedId);
  const selected=selectedIndex>=0?filtered[selectedIndex]:null;
  const changeFilter = (setter, value) => { setter(value); setPage(1); setSelectedId(null); };
  const cardInfo=(t)=> <><div className="imageBox"><img src={t.image||''} alt={t.name} loading="lazy" style={{maxWidth:'100%',maxHeight:'100%',objectFit:'contain'}} onError={e=>{e.currentTarget.style.display='none'; const label=e.currentTarget.nextElementSibling; if(label) label.style.display='block';}} /><span className="toy-image-missing" style={{display:'none',color:'#40516a',padding:12}}>画像未登録</span></div><div className="body"><div className="badges"><span>{t.release}</span><span>{t.number}</span></div><h3>{t.name}</h3><small>{t.item}<br/>{t.series}</small><div className={(counts[t.id]||0)>0?'countDisplay ownedCount':'countDisplay'}><b>合計 {counts[t.id]||0}個</b><span>所持 {counts[t.id]||0}個</span></div></div></>;
  return <section className="toy-page">
    <style>{`
      .toy-page{color:#17263d;min-width:0}
      .toy-page .tabs button{color:#17263d;background:#e9eef8;border:1px solid #a4b6d2}
      .toy-page .tabs button.active{color:#fff;background:#244a88}
      .toy-page .tabs button.active *{color:#fff}
      .toy-page .toy-stats{display:flex;flex-wrap:wrap;gap:12px;margin:16px 0}
      .toy-page .toy-stat{flex:1 1 145px;background:#eef3ff;color:#17345c;border:1px solid #ccd9ee;border-radius:12px;padding:14px;font-weight:700}
      .toy-page .toy-stat strong{display:block;font-size:1.4rem;color:#17345c;margin-top:4px}
      .toy-page .toy-filters{display:flex;flex-wrap:wrap;align-items:end;gap:12px;background:#eef3f8;padding:14px;border-radius:12px;margin:16px 0;color:#17263d}
      .toy-page .toy-filters label{display:flex;flex-direction:column;gap:5px;font-weight:600;color:#17263d}
      .toy-page .toy-filters input:not([type=checkbox]),.toy-page .toy-filters select{background:white;color:#17263d;border:1px solid #7c8fa9;border-radius:7px;padding:9px;max-width:100%}
      .toy-page .toy-filters button,.toy-page .detailScreen button,.toy-page .toy-pager button{background:#e6ecfa;color:#17345c;border:1px solid #8ca5cb;border-radius:8px;padding:9px}
      .toy-page .grid{margin-top:12px}
      .toy-page .card{cursor:pointer;color:#17263d}
      .toy-page .card .body h3{color:#17263d}
      .toy-page .card .body small{color:#40516a}
      .toy-page .card .imageBox{background:#f2f5fa}
      .toy-page .toy-pager{display:flex;align-items:center;justify-content:center;gap:12px;margin:16px 0}
      .toy-page .toy-pager button:disabled{opacity:.45}
      .toy-page .detailInfo dt,.toy-page .detailInfo dd,.toy-page .detailScreen h2,.toy-page .detailScreen h3{color:#17263d}
      .toy-page .detailArtwork{display:flex;justify-content:center;align-items:center;min-height:180px;background:#f2f5fa}
      .toy-page .detailArtwork img{max-width:100%;max-height:320px;object-fit:contain}
      .toy-page .counterRow{color:#17263d}
      .toy-page .counterControls{display:flex;align-items:center;gap:12px}
      .toy-page .result{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
      .toy-page button:focus-visible,.toy-page input:focus-visible,.toy-page select:focus-visible{outline:3px solid #628ce1}
      @media(max-width:520px){.toy-page .toy-stat{flex-basis:90px;padding:10px}.toy-page .toy-filters{padding:10px}.toy-page .grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    `}</style>
    <CategoryTabs categories={TOY_ITEMS.map((name,i)=>({id:TOY_SERIES[i],short:name,name}))} value={series} onChange={v=>changeFilter(setSeries,v)}/>
    {error&&<p role="alert" style={{background:'#fff1f1',color:'#922',padding:12}}>{error}</p>}
    {selected ? <section className="detailScreen">
      <div className="detailHead"><button type="button" onClick={()=>setSelectedId(null)}>← 一覧へ戻る</button><h2>おもちゃ詳細</h2><span>{selectedIndex+1} / {filtered.length}</span></div>
      <div className="detailArtwork">
  {selected.image ? (
    <>
      <img
        src={selected.image}
        alt={selected.name}
        onError={(e) => {
          e.currentTarget.style.display = "none";
          const label = e.currentTarget.nextElementSibling;
          if (label) label.style.display = "block";
        }}
      />
      <span style={{ display: "none", color: "#40516a" }}>
        画像未登録
      </span>
    </>
  ) : (
    <span>画像未登録</span>
  )}
</div>
      <div className="detailInfo"><dl>{[['入手経路',selected.release],['番号',selected.number],['名前',selected.name],['シリーズ',selected.series],['項目',selected.item],['メモ',selected.memo]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v||'未登録'}</dd></div>)}</dl>
      <div className="quantityPanel"><h3>所持個数 <strong>合計 {counts[selected.id]||0}個</strong></h3><div className="counterRow"><span>所持個数</span><div className="counterControls"><button type="button" disabled={!ready} onClick={()=>update(selected.id,Math.max(0,(counts[selected.id]||0)-1))}>−</button><b>{counts[selected.id]||0}個</b><button type="button" disabled={!ready} onClick={()=>update(selected.id,(counts[selected.id]||0)+1)}>＋</button></div></div></div></div>
      <div className="detailPager"><button type="button" disabled={selectedIndex<=0} onClick={()=>setSelectedId(filtered[selectedIndex-1].id)}>← 前のおもちゃ</button><button type="button" disabled={selectedIndex>=filtered.length-1} onClick={()=>setSelectedId(filtered[selectedIndex+1].id)}>次のおもちゃ →</button></div>
    </section> : <>
      <div className="toy-stats"><div className="toy-stat">総種類数<strong>{seriesToys.length}</strong></div><div className="toy-stat">所持種類数<strong>{seriesOwned}</strong></div><div className="toy-stat">収集率<strong>{percent}%</strong></div><div className="toy-stat">所持個数<strong>{total}</strong></div></div>
      <div className="toy-filters"><label>入手経路<select value={release} onChange={e=>changeFilter(setRelease,e.target.value)}><option value="">すべて</option>{TOY_RELEASES.map(r=><option key={r} value={r}>{r}</option>)}</select></label><label>検索<input value={query} placeholder="名前・番号・メモ" onChange={e=>changeFilter(setQuery,e.target.value)}/></label><label><span>所持フィルター</span><span><input type="checkbox" checked={ownedOnly} onChange={e=>changeFilter(setOwnedOnly,e.target.checked)}/> 所持のみ</span></label><button type="button" disabled={!ready} onClick={()=>saveFile(counts)}>JSONバックアップ</button></div>
      <div className="result"><b>{TOY_ITEMS[TOY_SERIES.indexOf(series)]}</b><span>{filtered.length}件中 {filtered.length?(Math.min(page,pages)-1)*PAGE_SIZE+1:0}～{Math.min(Math.min(page,pages)*PAGE_SIZE,filtered.length)}件</span></div>
      <div className="toy-pager"><button type="button" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>前へ</button><span>{Math.min(page,pages)} / {pages}</span><button type="button" disabled={page>=pages} onClick={()=>setPage(p=>p+1)}>次へ</button></div>
      {shown.length?<div className="grid">{shown.map(t=><article className="card" key={t.id} role="button" tabIndex={0} onClick={()=>setSelectedId(t.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelectedId(t.id)}}}>{cardInfo(t)}</article>)}</div>:<p className="empty">条件に一致するおもちゃがありません</p>}
      <div className="toy-pager"><button type="button" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>前へ</button><span>{Math.min(page,pages)} / {pages}</span><button type="button" disabled={page>=pages} onClick={()=>setPage(p=>p+1)}>次へ</button></div>
      <p style={{color:'#40516a'}}>所持データは端末内に保存されます。定期的にJSONバックアップを保存してください。</p>
    </>}
  </section>;
}

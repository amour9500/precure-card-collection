import {useEffect,useMemo,useRef,useState} from 'react';
import {CATEGORIES} from './data/categories';
import {CARD_MASTER} from './data/cardMaster';
import {CATEGORY_OPTIONS, SERIES_OPTIONS} from './data/categoryOptions';
import {getAllCardStates,saveCardState,replaceAllCardStates} from './db/indexedDB';
import CategoryTabs from './components/CategoryTabs';
import Stats from './components/Stats';
import FilterPanel from './components/FilterPanel';
import CardGrid from './components/CardGrid';
import CardDetail from './components/CardDetail';
import Settings from './components/Settings';
import ReleaseProgress from './components/ReleaseProgress';
import ToyCollection from './ToyCollection';

const initialFilters={query:'',release:'',rarity:'',series:'',ownedOnly:false,unownedOnly:false,favoriteOnly:false,noUnopenedOnly:false};
const countFor=(card,state={})=>['gummy','sikishi','clearcard','kirakira'].includes(card.category)?Number(state.ownedCount??(state.owned?1:0)):Number(state.unopenedCount??0)+Number(state.openedCount??(state.owned?1:0));

function CardPager({page,pageCount,onChange,position}){
 if(pageCount<=1)return null;
 return <div className={`pager ${position==='top'?'pagerTop':'pagerBottom'}`} aria-label={`カード一覧${position==='top'?'上部':'下部'}のページ移動`}>
  <button type="button" disabled={page===0} onClick={()=>onChange(page-1)}>← 前の50枚</button>
  <span>{page+1} / {pageCount}</span>
  <button type="button" disabled={page>=pageCount-1} onClick={()=>onChange(page+1)}>次の50枚 →</button>
 </div>;
}

export default function App(){
 const[category,setCategory]=useState('wafer');
 const[states,setStates]=useState({});const[storageReady,setStorageReady]=useState(false);const[storageError,setStorageError]=useState('');
 const[filters,setFilters]=useState(initialFilters);
 const[screen,setScreen]=useState('list');
 const[selected,setSelected]=useState(null);
 const[cardPage,setCardPage]=useState(0);
 const[releasePage,setReleasePage]=useState(0);
 const listTopRef=useRef(null);

 useEffect(()=>{let active=true;getAllCardStates().then(rows=>{if(active){setStates(Object.fromEntries(rows.map(x=>[x.cardId,x])));setStorageReady(true)}}).catch(error=>{if(active)setStorageError('所持データを読み込めません: '+error.message)});return()=>{active=false}},[]);
 const categoryCards=useMemo(()=>CARD_MASTER.filter(c=>c.category===category),[category]);
 const options=useMemo(()=>({releases:CATEGORY_OPTIONS[category].releases,rarities:CATEGORY_OPTIONS[category].rarities,series:SERIES_OPTIONS}),[category]);
 const filteredCards=categoryCards.filter(c=>{const s=states[c.id]||{};const owned=countFor(c,s)>0;const q=filters.query.toLowerCase();return(!q||[c.name,c.cardNo,c.series].join(' ').toLowerCase().includes(q))&&(!filters.release||c.release===filters.release)&&(!filters.rarity||c.rarity===filters.rarity)&&(!filters.series||c.series===filters.series)&&(!filters.ownedOnly||owned)&&(!filters.unownedOnly||!owned)&&(!filters.noUnopenedOnly||Number(s.unopenedCount??0)===0)&&(!filters.favoriteOnly||s.favorite)});
 const cardPageCount=Math.max(1,Math.ceil(filteredCards.length/50));
 useEffect(()=>{setCardPage(0)},[category,filters]);
 useEffect(()=>{if(cardPage>=cardPageCount)setCardPage(Math.max(0,cardPageCount-1))},[cardPage,cardPageCount]);
 const cards=filteredCards.slice(cardPage*50,cardPage*50+50);
 const releaseGroups=options.releases.map(release=>{const list=categoryCards.filter(c=>c.release===release);const owned=list.filter(c=>countFor(c,states[c.id])>0).length;return {release,total:list.length,owned,rate:list.length?owned/list.length*100:0}});
 const releasePageCount=Math.max(1,Math.ceil(releaseGroups.length/6));
 const visibleReleaseGroups=releaseGroups.slice(releasePage*6,releasePage*6+6);

 function changeCardPage(nextPage){
  const safePage=Math.min(Math.max(0,nextPage),cardPageCount-1);
  if(safePage===cardPage)return;
  setCardPage(safePage);
  requestAnimationFrame(()=>{
   if(listTopRef.current)listTopRef.current.scrollIntoView({behavior:'smooth',block:'start'});
   else window.scrollTo({top:0,behavior:'smooth'});
  });
 }
 async function patch(id,changes){if(!storageReady)throw new Error('保存データの読み込みが完了していません');const next={cardId:id,favorite:false,memo:'',...(states[id]||{}),...changes};delete next.owned;setStates(v=>({...v,[id]:next}));await saveCardState(next)}
 function setCount(id,key,value){patch(id,{[key]:Math.max(0,Math.floor(Number(value)||0))})}
 function toggleFavorite(id){patch(id,{favorite:!states[id]?.favorite})}
 async function restore(rows){
  if(!storageReady)throw new Error('保存データを読み込めないため復元できません');
  if(!Array.isArray(rows)||rows.length===0)throw new Error('空のバックアップは復元できません');
  if(rows.some(row=>!row||typeof row.cardId!=='string'||!row.cardId))throw new Error('カードIDが不正なバックアップです');
  const current=await getAllCardStates();
  if(current.length>0){
    const blob=new Blob([JSON.stringify({version:2,updatedAt:new Date().toISOString(),cardStates:current},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='precure-before-restore-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
    if(!window.confirm('現在の所持データをJSONでダウンロードしました。保存できたことを確認しましたか？ 復元すると現在のデータを置き換えます。'))return false;
  }
  await replaceAllCardStates(rows);
  setStates(Object.fromEntries(rows.map(x=>[x.cardId,x])));
  return true;
 }
 const ownedTypes=categoryCards.filter(c=>countFor(c,states[c.id])>0).length;
 const totalCopies=categoryCards.reduce((sum,c)=>sum+countFor(c,states[c.id]),0);

 return <div className="app">{storageError&&<p role="alert" style={{padding:12,color:'#b00020'}}>{storageError}</p>}<header style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}><div><h1>プリキュア コレクション</h1><p>カード・シール管理アプリ</p></div><button type="button" style={{marginLeft:'auto',padding:'9px 12px',borderRadius:10,background:'#e6d5ff',color:'#32234e',border:'1px solid #a98cd5',fontWeight:700}} onClick={()=>{setSelected(null);setScreen(screen==='toys'?'list':'toys')}}>{screen==='toys'?'カード管理へ':'おもちゃ管理へ →'}</button></header>{screen!=='toys'&&<CategoryTabs categories={CATEGORIES} value={category} onChange={v=>{setCategory(v);setSelected(null);setScreen('list');setFilters(initialFilters);setCardPage(0);setReleasePage(0)}}/>}<main>{screen==='toys'?<ToyCollection onBack={()=>setScreen('list')}/>:selected?(()=>{const detailIndex=filteredCards.findIndex(c=>c.id===selected.id);return <CardDetail card={selected} state={states[selected.id]||{}} onBack={()=>setSelected(null)} onSetCount={(key,value)=>setCount(selected.id,key,value)} onToggleFavorite={()=>toggleFavorite(selected.id)} position={detailIndex+1} total={filteredCards.length} hasPrevious={detailIndex>0} hasNext={detailIndex>=0&&detailIndex<filteredCards.length-1} onPrevious={()=>detailIndex>0&&setSelected(filteredCards[detailIndex-1])} onNext={()=>detailIndex<filteredCards.length-1&&setSelected(filteredCards[detailIndex+1])}/>})():screen==='settings'?<Settings states={states} onRestore={restore} storageReady={storageReady}/>:<><Stats total={categoryCards.length} ownedTypes={ownedTypes} totalCopies={totalCopies}/><ReleaseProgress groups={visibleReleaseGroups} page={releasePage} pageCount={releasePageCount} onPage={setReleasePage}/><FilterPanel filters={filters} setFilters={setFilters} options={options} supportsUnopened={category==='wafer'||category==='seal'}/><div ref={listTopRef} className="result"><b>{CATEGORIES.find(c=>c.id===category)?.name}</b><span>{filteredCards.length}件中 {filteredCards.length?cardPage*50+1:0}～{Math.min((cardPage+1)*50,filteredCards.length)}件</span></div><CardPager page={cardPage} pageCount={cardPageCount} onChange={changeCardPage} position="top"/><CardGrid cards={cards} states={states} onSelect={setSelected}/><CardPager page={cardPage} pageCount={cardPageCount} onChange={changeCardPage} position="bottom"/></>}</main><nav><button className={screen==='list'?'active':''} onClick={()=>{setScreen('list');setSelected(null)}}>▦<span>カード一覧</span></button><button onClick={()=>{setScreen('list');setSelected(null);setFilters({...initialFilters,ownedOnly:true})}}>✓<span>所持カード</span></button><button className={screen==='settings'?'active':''} onClick={()=>{setScreen('settings');setSelected(null)}}>⚙<span>設定</span></button></nav></div>;
}

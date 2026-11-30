import { useEffect, useState } from 'react';
export default function CardImage({ card }) {
  const localUrl = card.localImageUrl || `/card-images/${card.category}/${card.id}.webp`;
  const [src, setSrc] = useState(localUrl);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setSrc(localUrl); setFailed(false); }, [card.id, localUrl]);
  if (failed) return <span>画像未登録</span>;
  return <img src={src} alt={card.name} loading="lazy" onError={() => {
    if (src !== card.imageUrl && card.imageUrl) setSrc(card.imageUrl);
    else setFailed(true);
  }}/>;
}

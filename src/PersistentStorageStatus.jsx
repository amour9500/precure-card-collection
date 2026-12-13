import { useEffect, useState } from 'react';

let persistenceRequest;

async function checkAndRequestPersistence() {
  if (!navigator.storage?.persist || !navigator.storage?.persisted) {
    return 'unsupported';
  }
  try {
    if (await navigator.storage.persisted()) return 'granted';
    return (await navigator.storage.persist()) ? 'granted' : 'denied';
  } catch (error) {
    console.warn('永続ストレージの確認に失敗しました', error);
    return 'error';
  }
}

export default function PersistentStorageStatus() {
  const [status, setStatus] = useState('checking');
  useEffect(() => {
    let active = true;
    // React StrictModeの再マウントでも要求を重複させない。
    persistenceRequest ??= checkAndRequestPersistence();
    persistenceRequest.then(result => {
      if (active) setStatus(result);
    });
    return () => { active = false; };
  }, []);

  const messages = {
    checking: 'ストレージ保護を確認中',
    granted: '永続ストレージ: 有効',
    denied: '永続ストレージ: 未許可（外部バックアップを推奨）',
    unsupported: '永続ストレージ: このブラウザーでは利用不可',
    error: '永続ストレージ: 状態を確認できません',
  };

  return <div role="status" aria-live="polite" style={{
    maxWidth: 460, margin: '0 auto', padding: '5px 12px',
    fontSize: 11, textAlign: 'center',
    background: status === 'granted' ? '#e8f6ee' : '#fff5e4',
    color: '#353535',
  }}>{messages[status]}</div>;
}

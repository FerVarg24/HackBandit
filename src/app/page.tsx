import Link from 'next/link';

export default function Home() {
  return (
    <main style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', gap: 16, fontFamily: 'system-ui' }}>
      <h1>Merge Conflict</h1>
      <nav style={{ display: 'flex', gap: 24, fontSize: 24 }}>
        <Link href="/host">🖥️ Pantalla grande</Link>
        <Link href="/play">🎮 Jugar</Link>
        <Link href="/crowd">🍕 Público</Link>
      </nav>
    </main>
  );
}

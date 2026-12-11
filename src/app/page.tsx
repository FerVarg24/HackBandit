import Link from 'next/link';
import { Bricolage_Grotesque, JetBrains_Mono } from 'next/font/google';
import s from './landing.module.css';

const display = Bricolage_Grotesque({ subsets: ['latin'], weight: ['500', '800'], variable: '--font-display' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['500', '700'], variable: '--font-code' });

const PLAYERS = [
  { name: 'Fer', color: 'var(--p0)', x: 1, y: 1, carry: 3 },
  { name: 'Bot 2', color: 'var(--p1)', x: 4, y: 0, carry: 0 },
  { name: 'Bot 3', color: 'var(--p2)', x: 0, y: 4, carry: 1 },
  { name: 'Bot 4', color: 'var(--p3)', x: 4, y: 3, carry: 2 },
];
const COINS = [{ x: 2, y: 2 }, { x: 3, y: 1 }, { x: 1, y: 3 }, { x: 3, y: 4 }];

const STEPS = [
  { n: '01', title: 'Agarra commits', body: 'Aparecen por la sala del hackathon. Mientras los cargas, cualquiera te los puede tirar de un golpe.' },
  { n: '02', title: 'Pushea en TU laptop', body: 'Llévalos a tu laptop y se vuelven puntos seguros. Si te cortaron el internet o te cerraron la Mac, mala suerte.' },
  { n: '03', title: 'Sobrevive al DEMO TIME', body: 'A los 2 minutos gana quien tenga más commits pusheados. Los bots llenan los lugares vacíos.' },
];

const CROWD = [
  { e: '🍕', t: 'Lluvia de pizza', d: 'le cae al líder y le tira sus commits' },
  { e: '📶', t: 'Se cae el wifi', d: 'nadie puede pushear por unos segundos' },
  { e: '🧑‍⚖️', t: 'Juez congela', d: 'deja al líder congelado' },
  { e: '🔀', t: 'Merge conflict', d: 'intercambia los commits de dos jugadores' },
];

const STACK = [
  { k: 'Realtime Broadcast', v: 'un canal por control, solo cambios de tecla' },
  { k: 'Postgres + RPC', v: 'cooldown del público y combos en la base' },
  { k: 'Edge Functions', v: 'leen tu repo de GitHub y le preguntan a Claude' },
  { k: 'Auth anónimo', v: 'entras con tu nombre, sin cuentas' },
];

export default function Home() {
  return (
    <main className={`${s.page} ${display.variable} ${mono.variable}`}>
      <header className={s.nav}>
        <span className={s.logo}>
          <i className={s.logoCube} aria-hidden /> merge<span>/</span>conflict
        </span>
        <a className={s.navLink} href="https://github.com/FerVarg24/merge-conflict">GitHub ↗</a>
      </header>

      <section className={s.hero}>
        <div className={s.heroCopy}>
          <p className={s.kicker}>Party game para hackathons · 4 jugadores · 2 minutos</p>
          <h1 className={s.title}>
            <span>MERGE</span>
            <span>CONFLICT</span>
          </h1>
          <p className={s.lede}>
            Junta commits, pushéalos en tu laptop y sobrevive al <b>DEMO TIME</b>. Golpea, sabotea y deja que el
            público te arruine la partida desde el celular.
          </p>
          <div className={s.ctas}>
            <Link href="/host" className={`${s.cta} ${s.ctaMain}`}>
              <span className={s.ctaIcon}>🖥️</span>
              <span><b>Pantalla grande</b><small>abre el lobby</small></span>
            </Link>
            <Link href="/play" className={s.cta}>
              <span className={s.ctaIcon}>🎮</span>
              <span><b>Jugar</b><small>desde tu laptop</small></span>
            </Link>
            <Link href="/crowd" className={s.cta}>
              <span className={s.ctaIcon}>🍿</span>
              <span><b>Público</b><small>sabotea al líder</small></span>
            </Link>
          </div>
          <p className={s.keys}>
            <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> moverse · <kbd>Espacio</kbd> golpe · <kbd>E</kbd> sabotaje
          </p>
        </div>

        <div className={s.stage} aria-hidden>
          <div className={s.board}>
            {Array.from({ length: 25 }, (_, i) => <i key={i} className={s.tile} />)}
            {PLAYERS.map((p) => (
              <div key={p.name} className={s.laptop} style={{ '--x': p.x, '--y': p.y === 0 ? 0 : p.y, '--c': p.color } as React.CSSProperties} />
            ))}
            {COINS.map((c, i) => (
              <div key={i} className={s.coin} style={{ '--x': c.x, '--y': c.y, '--d': `${i * 0.35}s` } as React.CSSProperties} />
            ))}
            {PLAYERS.map((p, i) => (
              <div key={p.name} className={s.dude} style={{ '--x': p.x, '--y': p.y, '--c': p.color, '--d': `${i * 0.5}s` } as React.CSSProperties}>
                {Array.from({ length: p.carry }, (_, k) => <i key={k} className={s.stack} style={{ '--k': k } as React.CSSProperties} />)}
                <i className={s.head} />
                <i className={s.body} />
              </div>
            ))}
          </div>
          <div className={s.toasts}>
            <div className={s.toast}>Fer subió <b>login con Google</b> 🚀</div>
            <div className={s.toast}>Bot 2 le tiró 3 commits a Fer 😵</div>
            <div className={s.toast}>El público mandó <b>lluvia de pizza x3</b> 🍕</div>
          </div>
          <div className={s.timer}>
            <small>DEMO TIME en</small>
            <b>0:42</b>
          </div>
        </div>
      </section>

      <section className={s.steps}>
        {STEPS.map((st) => (
          <article key={st.n} className={s.step}>
            <span className={s.stepN}>{st.n}</span>
            <h3>{st.title}</h3>
            <p>{st.body}</p>
          </article>
        ))}
      </section>

      <section className={s.split}>
        <div>
          <p className={s.kicker}>/crowd</p>
          <h2 className={s.h2}>El público también juega</h2>
          <p className={s.sub}>
            Cualquiera con celular manda eventos contra el que va ganando, como el caparazón azul. Una sombra avisa
            antes de que caiga. Si varios piden lo mismo a la vez, pega más fuerte.
          </p>
        </div>
        <ul className={s.crowd}>
          {CROWD.map((c) => (
            <li key={c.t}>
              <span className={s.crowdE}>{c.e}</span>
              <span><b>{c.t}</b><small>{c.d}</small></span>
            </li>
          ))}
        </ul>
      </section>

      <section className={s.claude}>
        <div className={s.term}>
          <div className={s.termBar}><i /><i /><i /> <span>github-features · edge function</span></div>
          <pre className={s.termBody}>
<span className={s.dim}>$</span> leyendo github.com/<b>tu-usuario</b>/repo-mas-reciente{'\n'}
<span className={s.dim}>→</span> README.md · 42 archivos{'\n'}
<span className={s.dim}>→</span> Claude: <span className={s.ok}>&quot;login con Google&quot;, &quot;dark mode&quot;,</span>{'\n'}
{'   '}<span className={s.ok}>&quot;un botón que no hace nada&quot;, &quot;deploy un viernes&quot;</span>{'\n'}
<span className={s.dim}>✓</span> features guardadas en players
          </pre>
        </div>
        <div>
          <p className={s.kicker}>Claude lee tu repo</p>
          <h2 className={s.h2}>Cada push anuncia una feature tuya</h2>
          <p className={s.sub}>
            En el lobby, una Edge Function busca tu repo público más reciente, lee el README y el árbol de archivos, y
            le pide a Claude tus features. Cuando pusheas en el juego, la pantalla grande lo grita. ¿Repo vacío?
            Claude inventa algo peor.
          </p>
        </div>
      </section>

      <section className={s.stackSec}>
        <p className={s.kicker}>Hecho con Supabase en 90 minutos</p>
        <div className={s.stackGrid}>
          {STACK.map((x) => (
            <div key={x.k} className={s.stackItem}>
              <b>{x.k}</b>
              <small>{x.v}</small>
            </div>
          ))}
        </div>
      </section>

      <section className={s.final}>
        <h2 className={s.finalTitle}>¿Quién pushea más antes del demo?</h2>
        <Link href="/host" className={`${s.cta} ${s.ctaMain} ${s.ctaBig}`}>Abrir la pantalla grande →</Link>
      </section>

      <footer className={s.foot}>
        Supabase x Claude Builder Day CDMX ·{' '}
        <a href="https://github.com/FerVarg24/merge-conflict">FerVarg24/merge-conflict</a>
      </footer>
    </main>
  );
}

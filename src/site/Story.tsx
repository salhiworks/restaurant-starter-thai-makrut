// The caddy: what each of the four jars does. The page takes the colour of the jar being read.
import { useEffect, useRef } from 'react';
import { useContent } from '../lib/content';
import { FLAVORS, JAR } from '../lib/flavors';
import { Cutout } from './Dish';
import { Jar } from './Jar';
import { useFlavors } from './Stage';
import { MenuLink, useUi } from './ui';

export function Story() {
  const c = useContent();
  const { setWorld } = useUi();
  const words = useFlavors();
  const root = useRef<HTMLDivElement>(null);
  const texts = { sour: c.text('story.sour'), salty: c.text('story.salty'), hot: c.text('story.hot'), sweet: c.text('story.sweet') };
  const jars = c.image('story.jars');
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = window.innerHeight * 0.6;
      let f = FLAVORS[0] as (typeof FLAVORS)[number];
      for (const x of FLAVORS) { const el = root.current?.querySelector(`[data-part="${x}"]`); if (el && el.getBoundingClientRect().top <= line) f = x; }
      setWorld(f);
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', on, { passive: true });
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(frame); };
  }, [setWorld]);
  return (
    <div className="page story" ref={root}>
      <header className="story-head">
        <h1 className="title">{c.text('story.title')}</h1>
        <p className="lede">{c.text('story.intro')}</p>
        {jars && <Cutout path={jars.path} alt={jars.alt} sizes="(min-width: 768px) 80vw, 96vw" className="story-jars" eager size={1600} />}
      </header>
      {FLAVORS.map((f) => (
        <section key={f} className="story-part" data-part={f} aria-labelledby={`story-${f}`}>
          <Jar flavor={f} sizes="(min-width: 768px) 30vw, 46vw" />
          <div>
            <h2 id={`story-${f}`}>{words[f].word} {words[f].thai && <span lang="th">{words[f].thai}</span>}</h2>
            <p className="story-jar">In the jar: {JAR[f]}.</p>
            <p className="story-text">{texts[f]}</p>
          </div>
        </section>
      ))}
      <p className="story-end"><MenuLink className="btn btn-big">See the menu</MenuLink></p>
    </div>
  );
}

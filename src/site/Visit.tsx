// Where and when. The address, phone, status, weekly hours and delivery areas are the engine's
// (restaurant settings); only the words around them are content.
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { phone, price } from '../lib/format';
import { picture } from '../lib/images';
import { menu } from '../lib/store';
import { StatusLine } from './StatusLine';
import { MenuLink, useWorld } from './ui';
import { WeekHours } from './WeekHours';

export function Visit() {
  useWorld('salty');
  const c = useContent();
  const { ordering: s } = useReadable(menu);
  const a = s?.business.address;
  const zones = s?.methods.delivery.enabled ? s.methods.delivery.zones ?? [] : [];
  const room = c.image('visit.image');
  const pic = picture(room);
  return (
    <div className="page visit">
      <header className="visit-head">
        <h1 className="title">{c.text('visit.title')}</h1>
        {a && <address className="big">{a.line1}{a.line2 && `, ${a.line2}`}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
        {s && <StatusLine status={s} />}
      </header>
      {room && pic && (
        <picture className="visit-pic">
          {pic.avifSrcSet && <source type="image/avif" srcSet={pic.avifSrcSet} sizes="(min-width: 980px) 66vw, 100vw" />}
          <img src={pic.src} srcSet={pic.srcSet} sizes="(min-width: 980px) 66vw, 100vw" alt={room.alt} width={room.w} height={room.h} fetchPriority="high" />
        </picture>
      )}
      <div className="visit-week"><WeekHours headClass="part" /></div>
      <section className="visit-room" aria-labelledby="v-room">
        <h2 id="v-room" className="part">Eating in and picking up</h2>
        {c.text('visit.body').split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
        {c.text('visit.parking') && <p>{c.text('visit.parking')}</p>}
        {s?.business.phone && <p><a href={`tel:${s.business.phone}`} className="more">{phone(s.business.phone)}</a></p>}
        <p><MenuLink className="btn">Order for pickup</MenuLink></p>
      </section>
      {s && (
        <section className="visit-areas" aria-labelledby="v-areas">
          <h2 id="v-areas" className="part">Delivery</h2>
          {zones.length === 0 ? <p>We are not delivering right now. Pickup is on whenever we are open.</p> : (
            <>
              <p>About {s.methods.delivery.prepMinutes} minutes to:</p>
              <ul className="areas">{zones.map((z) => <li key={z.id}><strong>{z.name}</strong><span className="fig">{z.fee ? price(z.fee, s.currency) : 'Free'}</span>{z.minimum ? <small>Minimum order {price(z.minimum, s.currency)}</small> : null}</li>)}</ul>
            </>
          )}
        </section>
      )}
    </div>
  );
}

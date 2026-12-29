import React, { useLayoutEffect, useRef, useState } from 'react'
import { hydrateRoot, createRoot } from 'react-dom/client'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Portrait, Signature } from './Hero'
import { products, packs, extras, instagram, workshop, nav, links, steps, prompt } from './content'
import { reels } from './reels'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource/silkscreen/latin-400.css'
import '@fontsource/mrs-saint-delafield/latin-400.css'
import './style.css'

if (!import.meta.env.SSR) gsap.registerPlugin(ScrollTrigger)

const paths = {
  bag: 'M4 8h16l1 13H3L4 8z M8 10V6a4 4 0 0 1 8 0v4',
  arrow: 'M3 12h18M14 5l7 7-7 7',
  upRight: 'M4 20 20 4M6 4h14v14',
  down: 'M12 2v20M4 14l8 8 8-8',
  play: 'M6 3.4 21 12 6 20.6z',
  close: 'M4 4l16 16M4 20 20 4',
  up: 'M12 22V2M4 10l8-8 8 8',
  scan: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M7 12l3 3 7-7',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  folder: 'M2 20V4h7l3 3h10v13H2ZM2 10h20',
  download: 'M12 2v14m-6-6 6 6 6-6M3 16v5h18v-5',
  copy: 'M8 8h13v13H8zM4 16H2V2h14v2',
  menu: 'M1 8h22M1 16h22',
  mail: 'M2 5h20v14H2zM2 5l10 8L22 5',
  check: 'M3 12l6 6L21 5',
  expand: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
}
function Icon({ name }) {
  return (
    <svg
      className={'icon ' + name}
      viewBox="0 0 24 24"
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      {paths[name].split(/(?=M)/).map((d, i) => (
        <path key={i} pathLength="1" d={d} />
      ))}
    </svg>
  )
}
// Trace each pen stroke in sequence. A single compound SVG path restarts
// the dash on every move, so short strokes would finish almost immediately.
function redrawIcons(event) {
  const control = event.target.closest('button, a, .workitem')
  if (!control || event.pointerType === 'touch') return
  if (event.type === 'focus' && !control.matches(':focus-visible')) return
  if (event.relatedTarget instanceof Node && control.contains(event.relatedTarget)) return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

  control.querySelectorAll('.icon, .signature svg').forEach((icon) => {
    const strokes = Array.from(icon.querySelectorAll('path'))
    const lengths = strokes.map((stroke) => stroke.getTotalLength())
    const total = lengths.reduce((sum, length) => sum + length, 0)
    if (!total) return

    // Keep tracing even if the pointer leaves the button mid-draw.
    const duration = 0.7
    const fillTime = icon.classList.contains('play') ? 0.14 : 0
    gsap.killTweensOf(strokes, 'strokeDashoffset,fillOpacity')
    const pen = gsap.timeline()
    gsap.set(strokes, { strokeDashoffset: 1 })
    strokes.forEach((stroke, index) => {
      pen.to(stroke, {
        strokeDashoffset: 0,
        autoRound: false,
        duration: ((duration - fillTime) * lengths[index]) / total,
        ease: 'none',
      })
    })
    if (fillTime) {
      pen.fromTo(strokes, { fillOpacity: 0 }, { fillOpacity: 1, duration: fillTime })
    }
  })
}
function Action({ children, href, icon, leading, mode = '', ...props }) {
  const Tag = href ? 'a' : 'button'
  return (
    <Tag aria-label={children} className={'action ' + mode} href={href} {...props}>
      {leading && <Icon name={leading} />}
      <span className="roll">
        <span data-word={children}>{children}</span>
      </span>
      {icon && <Icon name={icon} />}
    </Tag>
  )
}
function Logo({ onClick }) {
  return (
    <a className="logo" aria-label="her.exe home" href="#home" onClick={onClick}>
      <img src="/icon.webp" width="45" height="51" alt="" />
      <i>her</i>
      <span>.exe</span>
      <b />
    </a>
  )
}
function Header({ open }) {
  return (
    <header>
      <div className="bar wrap">
        <Logo />
        <div className="tools">
          <Action href="#packs" mode="ink shop" leading="bag">
            Shop the packs
          </Action>
          <button
            aria-label="Open menu"
            className="menu-btn"
            onClick={() => open('menu')}
            aria-haspopup="dialog"
          >
            <Icon name="menu" />
          </button>
        </div>
      </div>
    </header>
  )
}
function Hero({ open }) {
  return (
    <section className="hero" aria-labelledby="headline">
      <div className="hero-copy wrap">
        <div className="eyebrow command">
          {'C:\\KATE\\FRANCIS\\ > RUN'}
          <span className="cursor" />
        </div>
        <h1 id="headline">
          <span>Everything that</span>{' '}
          <span>
            keeps <em>her running.</em>
          </span>
        </h1>
        <p>
          Kate Francis is an AI influencer I made from scratch, and her.exe is where I hand over how.
          Grab the prompts behind her photos, watch her reels, then go and make a character of your own.
        </p>
        <div className="actions">
          <Action mode="hot" leading="bag" href="#packs">
            Shop the prompt packs
          </Action>
          <Action mode="text" icon="upRight" href="/frostbite">
            Get one free
          </Action>
        </div>
      </div>
      <Portrait />
      <Signature />
    </section>
  )
}
function Ribbon() {
  const [paused, pause] = useState(false)
  const data = [
    'Proudly artificial',
    '100% AI · 0% pretending',
    'Cute but cached',
    'Running on vibes + GPUs',
  ]
  return (
    <button
      type="button"
      className="ribbon"
      aria-label={(paused ? 'Play ticker. ' : 'Pause ticker. ') + data.join('. ')}
      aria-pressed={paused}
      onClick={() => pause(!paused)}
    >
      <div className="rail" aria-hidden="true">
        {[0, 1, 2].map((num) => (
          <div className="ticker" key={num}>
            {data.map((word) => (
              <span key={word}>
                {word}
                <svg viewBox="0 0 28 28">
                  <path
                    fill="currentColor"
                    d="M14 0C15.5 11 17 12.5 28 14C17 15.5 15.5 17 14 28C12.5 17 11 15.5 0 14C11 12.5 12.5 11 14 0Z"
                  />
                </svg>
              </span>
            ))}
          </div>
        ))}
      </div>
    </button>
  )
}
function Pack({ pack }) {
  return (
    <article className={'pack reveal ' + pack.id}>
      <a className="pack-link" href={pack.href} aria-label={pack.title + ', ' + pack.count + ' prompts, ' + pack.price}>
        <div className="pack-photos">
          <img src={'/home/' + pack.id + '-1.webp'} alt={pack.alt} width="760" height="950" loading="lazy" />
          <div className="pack-thumbs" aria-hidden="true">
            {[2, 3, 4].map((n) => (
              <img key={n} src={'/home/' + pack.id + '-' + n + '.webp'} alt="" width="340" height="425" loading="lazy" />
            ))}
          </div>
          <span className="tab">{pack.count} prompts</span>
        </div>
        <h3>{pack.title}</h3>
      </a>
      <p>{pack.copy}</p>
      <div className="price">
        <span>{pack.price}</span>
        <Action mode={pack.price === 'Free' ? 'hot' : 'ink'} icon="upRight" href={pack.href}>
          {pack.action}
        </Action>
      </div>
    </article>
  )
}
function Packs() {
  return (
    <section id="packs" className="block">
      <div className="wrap">
        <div className="reveal files-intro">
          <div>
            <div className="eyebrow accent">/ The prompt packs</div>
            <h2>
              Steal her <em>camera roll.</em>
            </h2>
            <p>Every prompt comes with the photo it made. Buy one $10 pack and you can add the other for $5.</p>
          </div>
          <Action mode="text" icon="arrow" href="/members">
            Already bought? Log in
          </Action>
        </div>
        <div className="grid packs">
          {packs.map((p) => (
            <Pack pack={p} key={p.id} />
          ))}
        </div>
        <div className="extras">
          {extras.map((x) => (
            <article className="extra-card reveal" key={x.id}>
              <div className="extra-photos" aria-hidden="true">
                <img src={'/home/' + x.id + '-1.webp'} alt="" loading="lazy" />
                <img src={'/home/' + x.id + '-2.webp'} alt="" loading="lazy" />
              </div>
              <div className="extra-info">
                <div className="eyebrow accent">{x.kind}</div>
                <h3>{x.title}</h3>
                <p>{x.copy}</p>
                <div className="price">
                  <span>{x.price}</span>
                  <Action
                    mode="ink"
                    icon="upRight"
                    href={x.href}
                    {...(x.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    {x.action}
                  </Action>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
// Covers and clips are hosted here, so nothing loads from Instagram until someone taps through.
function Reel({ reel }) {
  const cover = '/reels/' + reel.id + '.webp'
  return (
    <li className="reel">
      {reel.video ? (
        <div className="reel-frame">
          <video
            src={'/reels/' + reel.id + '.mp4'}
            poster={cover}
            controls
            playsInline
            preload="none"
            aria-label={'Reel: ' + reel.title}
          />
        </div>
      ) : (
        <a
          className="reel-frame"
          href={reel.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={reel.title + ' Watch on Instagram'}
        >
          <img src={cover} alt="" width="540" height="960" loading="lazy" />
          <span className="reel-play">
            <Icon name="play" />
          </span>
        </a>
      )}
      <p className="reel-title">{reel.title}</p>
    </li>
  )
}
function Reels() {
  return (
    <section id="reels" className="block dark reels">
      <div className="wrap split">
        <div className="reveal story">
          <div className="eyebrow">/ Kate’s reels</div>
          <h2>
            She’s better <em>in motion.</em>
          </h2>
          <p>Every frame is AI-generated, including the heartbreak.</p>
          <Action mode="lime" icon="upRight" href={instagram} target="_blank" rel="noopener noreferrer">
            Follow @katefrancisai
          </Action>
        </div>
        <ul className="reel-row reveal">
          {reels.map((r) => (
            <Reel reel={r} key={r.id} />
          ))}
        </ul>
      </div>
    </section>
  )
}
function Breakdown({ open }) {
  return (
    <section id="breakdown" className="block">
      <div className="wrap split">
        <div className="reveal">
          <div className="eyebrow accent">/ Free · Inside Kate’s camera roll</div>
          <h2>
            Saw one of her posts and wondered <em>how?</em> Here’s one, start to finish.
          </h2>
          <p>
            Here’s the same scene twice. My first prompt had everyone scrambling to get their lines out, so I
            kept prompting until it slowed down and got dramatic, then split the scene into three clips so it had
            room to breathe. The whole lesson is right here, no email wall. Grab the opening prompt to edit for your
            own character.
          </p>
          <div className="actions">
            <Action mode="ink" leading="play" onClick={() => open('lesson')}>
              Watch the breakdown
            </Action>
            <Action mode="text" icon="upRight" onClick={() => open('prompt')}>
              Get the prompt
            </Action>
          </div>
        </div>
        <div className="diptych">
          <figure className="reveal">
            <div className="eyebrow accent clip-label">1st prompt</div>
            <div className="photo clip">
              <video
                src="/prompt-1st.mp4"
                poster="/prompt-1st.webp"
                muted
                loop
                playsInline
                controls
                preload="metadata"
                aria-label="First prompt: Kate and a friend at a bar, rushing through their lines"
              />
            </div>
            <figcaption>Everyone races through their lines.</figcaption>
          </figure>
          <figure className="reveal">
            <div className="eyebrow accent clip-label">3rd prompt</div>
            <div className="photo clip">
              <video
                src="/prompt-3rd.mp4"
                poster="/prompt-3rd.webp"
                muted
                loop
                playsInline
                controls
                preload="metadata"
                aria-label="Third prompt: the same scene, slowed down and more dramatic"
              />
            </div>
            <figcaption>Slowed down, split into three clips, room to breathe.</figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}
function ProductCard({ product, index, open }) {
  return (
    <article className="product reveal">
      <button className="cover" aria-label={'Open ' + product.title} onClick={() => open(product.id)}>
        <img src={'/' + product.image + '.webp'} alt="" loading="lazy" />
        <span className="tab">
          <Icon name="folder" />
          File 00{index + 1}
        </span>
        <span className="jump">
          <Icon name="upRight" />
        </span>
      </button>
      <div className="info">
        <div className="eyebrow">
          {product.kind} {links[product.id] ? '' : ' / Preview'}
        </div>
        <h3>
          <button onClick={() => open(product.id)}>{product.title}</button>
        </h3>
        <p>{product.copy}</p>
        <div className="price">
          <span>{product.price}</span>
          <Action mode="ink" icon="upRight" onClick={() => open(product.id)}>
            {links[product.id] ? product.action : 'Preview'}
          </Action>
        </div>
      </div>
    </article>
  )
}
function Files({ open }) {
  return (
    <section id="files" className="block ice">
      <div className="wrap">
        <div className="reveal files-intro">
          <div>
            <div className="eyebrow accent">/ The files</div>
            <h2>
              Install what <em>made her.</em>
            </h2>
            <p>
              Everything here comes from the same evening with Kate, so you can see exactly what each
              step gets you.
            </p>
          </div>
          <Action mode="text" icon="arrow" onClick={() => open('catalogue')}>
            View all files
          </Action>
        </div>
        <div className="grid">
          {products.map((p, i) => (
            <ProductCard product={p} index={i} key={p.id} open={open} />
          ))}
        </div>
        <div className="bench reveal">
          <div className="eyebrow">On the workbench · Not out yet</div>
          <div className="work">
            {workshop.map((w) => (
              <div className="workitem" key={w.title}>
                <Icon name={w.icon} />
                <div>
                  <h3>{w.title}</h3>
                  <p>{w.copy}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
const album = [
  ['studio', 'Kate in pink satin gloves and a feather dress'],
  ['market', 'Kate with a hot chocolate at a Christmas market'],
  ['city', 'Kate on a snowy street in New York'],
  ['alpine', 'Kate on the slopes at sunset'],
]
function Meet({ open }) {
  const [slide, setSlide] = useState(0)
  const step = (dir) => setSlide((s) => (s + dir + album.length) % album.length)
  return (
    <section id="kate" className="block dark">
      <div className="wrap split">
        <div className="album reveal" aria-label="Kate’s camera roll">
          <div className="album-frame">
            {album.map(([key, alt], i) => (
              <img
                key={key}
                src={'/' + key + '.webp'}
                className={slide === i ? 'show' : ''}
                loading="lazy"
                alt={alt}
                aria-hidden={slide !== i}
              />
            ))}
          </div>
          <div className="album-control">
            <span className="eyebrow" aria-live="polite">
              Kate Francis &nbsp; / &nbsp; 0{slide + 1} of 0{album.length}
            </span>
            <div>
              <button aria-label="Previous portrait" onClick={() => step(-1)}>
                <Icon name="arrow" />
              </button>
              <button aria-label="Next portrait" onClick={() => step(1)}>
                <Icon name="arrow" />
              </button>
            </div>
          </div>
        </div>
        <div className="reveal story">
          <div className="eyebrow">/ Meet Kate</div>
          <h2>
            She’s not real.
            <br />
            <em>The tools are.</em>
          </h2>
          <p>
            Kate is a fictional character, and every photo, clip and caption of her is generated. I’ll
            always say so. The real part is the work behind her, like the reference sets, the takes I
            threw out and the notes that keep her looking like herself from one shoot to the next. That’s
            what you’re buying here.
          </p>
          <Action mode="lime" icon="upRight" onClick={() => open('lesson')}>
            See how she’s made
          </Action>
        </div>
      </div>
    </section>
  )
}
function Notes({ open }) {
  return (
    <section id="notes" className="block notes">
      <div className="wrap split reveal">
        <div>
          <h2>
            Get the <em>patch notes.</em>
          </h2>
          <p>
            New files and the shoots behind them, including the ones that went sideways. I only send it
            when there’s something worth opening.
          </p>
        </div>
        <div className="issue">
          <div className="eyebrow">Preview · Sign-ups coming soon</div>
          <Action leading="mail" icon="upRight" mode="ink" onClick={() => open('issue')}>
            Read the first issue
          </Action>
        </div>
      </div>
    </section>
  )
}
function Footer() {
  return (
    <footer>
      <div className="wrap">
        <span>her.exe · The official everything of Kate Francis</span>
        <span>Kate is an AI character</span>
        <a href={instagram} target="_blank" rel="noopener noreferrer">
          Instagram
        </a>
        <a href="/members">Log in</a>
        <a className="to-top" aria-label="Back to top" href="#home">
          <Icon name="up" />
        </a>
      </div>
    </footer>
  )
}

function Lesson({ open }) {
  const [current, setCurrent] = useState(0)
  const shot = steps[current]
  return (
    <div className="lesson">
      <div className="lesson-image" key={shot.image}>
        <img src={'/' + shot.image + '.webp'} alt={'Shot ' + (current + 1) + ' from Kate’s ski trip'} />
      </div>
      <div className="lesson-copy">
        <div className="eyebrow accent">Free breakdown / Winter edit</div>
        <div className="progress" aria-hidden="true">
          {steps.map((s, n) => (
            <i className={n <= current ? 'active' : ''} key={n} />
          ))}
        </div>
        <div aria-live="polite">
          <div className="eyebrow">Shot 0{current + 1} / 04</div>
          <h2>{shot.title}</h2>
          <p>{shot.body}</p>
        </div>
        <div className="actions">
          {current > 0 && (
            <button
              aria-label="Previous shot"
              className="circle back"
              onClick={() => setCurrent(current - 1)}
            >
              <Icon name="arrow" />
            </button>
          )}
          {current < 3 ? (
            <Action mode="ink" icon="arrow" onClick={() => setCurrent(current + 1)}>
              Next shot
            </Action>
          ) : (
            <Action mode="hot" leading="play" onClick={() => open('post')}>
              Play the edit
            </Action>
          )}
          <Action mode="text" onClick={() => open('prompt')}>
            Get the prompt
          </Action>
        </div>
        {links.lesson && (
          <a className="recording" href={links.lesson}>
            Watch the PrettyGens recording
          </a>
        )}
      </div>
    </div>
  )
}
function Prompt({ open }) {
  const [status, setStatus] = useState('')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt)
      setStatus('Copied')
    } catch {
      setStatus('Select the text to copy')
    }
  }
  return (
    <>
      <div className="eyebrow accent">Free prompt / Camera roll</div>
      <h2>
        The chalet <em>selfie.</em>
      </h2>
      <p>Try this version with your own character reference.</p>
      <blockquote>{prompt}</blockquote>
      <div className="actions">
        <Action mode="hot" leading={status === 'Copied' ? 'check' : 'copy'} onClick={copy}>
          {status || 'Copy prompt'}
        </Action>
        <Action
          mode="text"
          icon="download"
          href={'data:text/plain;charset=utf-8,' + encodeURIComponent(prompt)}
          download="herexe-chalet-selfie.txt"
        >
          Download .txt
        </Action>
      </div>
      <button className="extra" onClick={() => open('lesson')}>
        Back to the breakdown
      </button>
    </>
  )
}
function Menu({ go }) {
  return (
    <>
      <img className="menu-photo" src="/kate.webp" alt="" />
      <div className="wrap menu-inner">
        <div className="bar">
          <Logo onClick={go} />
        </div>
        <nav aria-label="Main menu">
          {nav.filter(([id]) => id !== 'reels' || reels.length > 0).map(([id, word], i) => (
            <a key={id} href={'#' + id} onClick={go}>
              <small aria-hidden="true">0{i + 1}</small>
              <span>{word}</span>
              <Icon name="upRight" />
            </a>
          ))}
        </nav>
        <div className="eyebrow menu-foot">
          <span>her.exe &nbsp; / &nbsp; Proudly artificial</span>
          <a href="/members">Log in</a>
        </div>
      </div>
    </>
  )
}
function Content({ view, open, go }) {
  const p = products.find((p) => p.id === view)
  if (view === 'lesson') return <Lesson open={open} />
  if (view === 'menu') return <Menu go={go} />
  if (view === 'prompt') return <Prompt open={open} />
  if (view === 'post' || view === 'still')
    return (
      <div className="viewer">
        {view === 'post' ? (
          <video
            autoPlay
            muted
            playsInline
            controls
            preload="metadata"
            aria-label="Winter edit. Four photos of Kate on a ski trip."
            poster="/powder.webp"
            src="/winter.mp4"
          />
        ) : (
          <img alt="Kate at the chalet" src="/chalet.webp" />
        )}
        <Action mode="text" icon="arrow" onClick={() => open('lesson')}>
          See the breakdown
        </Action>
      </div>
    )
  if (view === 'catalogue')
    return (
      <>
        <div className="eyebrow accent">her.exe / Index</div>
        <h2>
          All <em>files.</em>
        </h2>
        {packs.map((p) => (
          <a key={p.id} className="file-row" href={p.href}>
            <img src={'/home/' + p.id + '-2.webp'} alt="" />
            <span>
              <small>
                Prompt pack · {p.count} prompts · {p.price}
              </small>
              {p.title}
            </span>
            <Icon name="upRight" />
          </a>
        ))}
        {products.map((p, i) => (
          <button key={p.id} className="file-row" onClick={() => open(p.id)}>
            <img src={'/' + p.image + '.webp'} alt="" />
            <span>
              <small>
                00{i + 1} · {p.kind} · {p.price}
              </small>
              {p.title}
            </span>
            <Icon name="upRight" />
          </button>
        ))}
        <div className="eyebrow soon">Coming soon</div>
        {workshop.map((w) => (
          <p className="mini" key={w.title}>
            {w.title}
          </p>
        ))}
      </>
    )
  if (p)
    return (
      <>
        <div className="eyebrow accent">
          {p.kind} / {p.price}
        </div>
        <h2>{p.title}</h2>
        <p>{p.copy}</p>
        <div className="eyebrow detail">{p.detail}</div>
        <ol>
          {p.list.map((item, i) => (
            <li key={i}>
              <small>0{i + 1}</small>
              {item}
            </li>
          ))}
        </ol>
        {links[p.id] ? (
          <Action mode="hot" href={links[p.id]} icon="upRight">
            {p.action}
          </Action>
        ) : (
          <>
            <p className="notice">
              {p.id === 'setup'
                ? 'The full setup lesson is coming soon.'
                : 'This file is in preview. Sales haven’t opened yet.'}
            </p>
            <Action mode="ink" leading="play" onClick={() => open('lesson')}>
              Watch the free breakdown
            </Action>
          </>
        )}
        <button className="extra" onClick={() => open('catalogue')}>
          View all files
        </button>
      </>
    )
  if (view === 'issue')
    return (
      <>
        <div className="eyebrow accent">Patch notes / 001 · Preview</div>
        <h2>
          Look in <em>her goggles.</em>
        </h2>
        <img
          className="issue-cover"
          src="/slopes.webp"
          alt="Kate’s goggles reflecting the snow and trees"
        />
        <p>
          You can tell where Kate is from about two inches of that photo. There’s a whole row of snowy
          trees in the reflection above her eyebrows.
        </p>
        <p>
          Try this on your next shoot. Pick something shiny in the frame and write down what’s behind the
          camera. If she’s standing in a lift, what’s in the mirror? If she’s on a mountain, where’s the
          sun?
        </p>
        <p>That’s one of the details I’d check before spending a single credit on video.</p>
        <Action mode="ink" onClick={() => open('lesson')} icon="arrow">
          See the winter edit
        </Action>
      </>
    )
}

function Overlay({ view, open, close }) {
  const ref = useRef(null)
  const menu = view === 'menu'
  const label =
    {
      menu: 'Navigation',
      lesson: 'Winter breakdown',
      post: 'The finished post',
      still: 'The still',
      catalogue: 'All files',
      issue: 'Patch notes',
      prompt: 'Chalet prompt',
    }[view] || products.find((p) => p.id === view)?.title
  function dismiss(target) {
    const d = ref.current
    const finish = () => {
      d.close()
      close()
      if (target)
        requestAnimationFrame(() => {
          const destination = document.getElementById(target.slice(1))
          if (destination) {
            destination.setAttribute('tabindex', '-1')
            destination.focus({ preventScroll: true })
            history.pushState(null, '', target)
            destination.scrollIntoView()
          }
        })
    }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.to(d, { opacity: 0, y: menu ? -12 : 12, duration: 0.32, onComplete: finish, overwrite: true })
    } else finish()
  }
  useLayoutEffect(() => {
    const d = ref.current
    d.showModal()
    document.documentElement.classList.add('locked')
    const ctx = gsap.context(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.from(d, { opacity: 0, y: menu ? -16 : 22, duration: 0.55, ease: 'power3.out' })
      if (menu) {
        gsap.from('nav a', { y: 36, opacity: 0, stagger: 0.09, duration: 1, ease: 'power3.out' })
        gsap.from('.menu-photo', { scale: 1.07, duration: 1.8, ease: 'power2.out' })
      }
    }, d)
    return () => {
      ctx.revert()
      document.documentElement.classList.remove('locked')
      d.close()
    }
  }, [])
  useLayoutEffect(() => {
    ref.current.scrollTop = 0
    ref.current.querySelector('.dismiss').focus({ preventScroll: true })
  }, [view])
  return (
    <dialog
      className={'dialog ' + view}
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss()
      }}
    >
      <div className="inside">
        <button
          className="dismiss circle"
          aria-label={menu ? 'Close menu' : 'Close'}
          onClick={() => dismiss()}
        >
          <Icon name="close" />
        </button>
        <Content
          view={view}
          open={open}
          go={(e) => {
            e.preventDefault()
            dismiss(e.currentTarget.hash)
          }}
        />
      </div>
    </dialog>
  )
}
export function App() {
  const [view, show] = useState(null)
  useLayoutEffect(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Draw the line icons as controls enter the viewport, then free the paths for hover.
      gsap.utils.toArray('.icon path').forEach((path) => {
        gsap.fromTo(
          path,
          { strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            autoRound: false,
            duration: 1.45,
            delay: 0.18,
            ease: 'power2.inOut',
            clearProps: 'strokeDashoffset',
            scrollTrigger: { trigger: path.closest('button,a,.workitem'), start: 'top 98%', once: true },
          },
        )
      })
      gsap.to('.portrait', {
        yPercent: 8,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1.3 },
      })
      gsap.utils.toArray('.reveal').forEach((el) => {
        gsap.from(el, {
          y: 34,
          opacity: 0,
          duration: 1.15,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 96%', once: true },
        })
      })
      gsap.utils.toArray('.photo img,.album-frame').forEach((el) => {
        gsap.fromTo(
          el,
          { yPercent: -2 },
          {
            yPercent: 2,
            ease: 'none',
            scrollTrigger: {
              trigger: el.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.25,
            },
          },
        )
      })
    })
    document.fonts.ready.then(() => ScrollTrigger.refresh())
    return () => mm.revert()
  }, [])
  return (
    <div id="home" onPointerOver={redrawIcons} onFocus={redrawIcons}>
      <a href="#packs" className="skip">
        Skip to the prompt packs
      </a>
      <Header open={show} />
      <main>
        <Hero open={show} />
        <Ribbon />
        <Packs />
        {reels.length > 0 && <Reels />}
        <Breakdown open={show} />
        <Files open={show} />
        <Meet open={show} />
        <Notes open={show} />
      </main>
      <Footer />
      {view && <Overlay view={view} open={show} close={() => show(null)} />}
    </div>
  )
}
if (!import.meta.env.SSR) {
  const root = document.getElementById('root')
  if (root.hasChildNodes()) hydrateRoot(root, <App />)
  else createRoot(root).render(<App />)
}

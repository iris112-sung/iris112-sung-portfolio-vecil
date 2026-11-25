import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, X, Menu, Search, ArrowLeft } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import EditorialHome from './components/EditorialHome';
import LoadingScreen from './components/LoadingScreen';
import ProjectCaseStudy from './components/ProjectCaseStudy';
import reviews from './reviews.json';
import { projects } from './projects';

const introKey = 'portfolio-editorial-intro';

function shouldPlayIntro() {
  if (!['', '#/'].includes(location.hash) || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try { return !sessionStorage.getItem(introKey); } catch { return true; }
}

function scrollToSection(hash, behavior) {
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  // Reveal transforms must not shift the section's scroll destination.
  let top = 0;
  for (let element = target; element; element = element.offsetParent) top += element.offsetTop;
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  window.scrollTo({ top: Math.max(0, top - padding), behavior });
}

export default function App() {
  const [lang, setLang] = useState(() => { try { return localStorage.getItem('portfolio-language') === 'en' ? 'en' : 'ko'; } catch { return 'ko'; } });
  const [route, setRoute] = useState(location.hash);
  const [activeSection, setActiveSection] = useState('');
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState('');
  const [intro, setIntro] = useState(shouldPlayIntro);
  const [introFinished, setIntroFinished] = useState(!intro);
  const [fontsReady, setFontsReady] = useState(false);
  const positionedView = useRef(null);
  const scrollTarget = useRef(null);
  const reduced = useReducedMotion();
  const ko = lang === 'ko';
  const navItems = [
    { value: '#projects', label: ko ? '프로젝트' : 'Work' },
    { value: '#about', label: ko ? '소개' : 'About' },
    { value: '#/reviews', label: ko ? '논문 기록' : 'Notes' },
    { value: '#contact', label: ko ? '연락' : 'Contact' }
  ];
  useEffect(() => { const listener = () => { setRoute(location.hash); setMenu(false); }; window.addEventListener('hashchange', listener); return () => window.removeEventListener('hashchange', listener); }, []);
  useEffect(() => {
    const restoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';

    // History entries describe a destination, even if the user scrolled away from it later.
    const restoreSection = () => {
      scrollTarget.current = null;
      const hash = location.hash;
      if (!hash) window.scrollTo({ top: 0, behavior: 'instant' });
      else if (!hash.startsWith('#/')) scrollToSection(hash, 'instant');
    };
    window.addEventListener('popstate', restoreSection);
    return () => {
      window.removeEventListener('popstate', restoreSection);
      history.scrollRestoration = restoration;
    };
  }, []);
  useEffect(() => { document.documentElement.lang = lang; try { localStorage.setItem('portfolio-language', lang); } catch {} }, [lang]);
  const article = route.startsWith('#/reviews/') ? reviews.find(r => r.slug === route.split('/')[2]) : null;
  const isBlog = route.startsWith('#/reviews');
  const isProjectPage = route.startsWith('#/projects/');
  const caseProject = isProjectPage ? projects.find(project => project.slug === route.split('/')[2]) : null;
  const navigate = value => {
    setMenu(false);
    const inPage = !isBlog && !isProjectPage && !value.startsWith('#/');
    scrollTarget.current = inPage && !reduced ? { value, expires: performance.now() + 2000 } : null;
    if (inPage) setActiveSection(value);
    const unchanged = location.hash === value;
    if (!unchanged) {
      history.pushState(null, '', value);
      setRoute(value);
    }
    const behavior = reduced ? 'instant' : 'smooth';
    if (inPage) scrollToSection(value, behavior);
    else if (unchanged) window.scrollTo({ top: 0, behavior });
  };
  const follow = event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(event.currentTarget.hash);
  };
  useEffect(() => {
    document.documentElement.classList.toggle('is-project-page', isProjectPage);
    return () => document.documentElement.classList.remove('is-project-page');
  }, [isProjectPage]);
  const selectedNav = isBlog ? '#/reviews' : activeSection;
  const ready = !isProjectPage || fontsReady;
  useEffect(() => {
    let active = true;
    document.fonts.ready.then(() => { if (active) setFontsReady(true); });
    const timeout = setTimeout(() => { if (active) setFontsReady(true); }, 1500);
    return () => { active = false; clearTimeout(timeout); };
  }, []);
  useEffect(() => {
    if (!intro) return;
    if (route && route !== '#/') {
      setIntro(false);
      setIntroFinished(true);
      return;
    }
    const timer = setTimeout(() => {
      try { sessionStorage.setItem(introKey, '1'); } catch {}
      setIntro(false);
    }, reduced ? 0 : 880);
    return () => clearTimeout(timer);
  }, [intro, reduced, route]);
  useEffect(() => {
    if (ready && introFinished) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [ready, introFinished]);
  useEffect(() => {
    if (caseProject) document.title = `${caseProject.name} · Yunseong Bae`;
    else if (article) document.title = `${article.title} · Reading Notes`;
    else document.title = isBlog ? 'Reading Notes · Yunseong Bae' : 'Yunseong Bae · AI Engineer';
    if (!ready) return;
    const view = isProjectPage ? 'project' : isBlog ? 'archive' : 'portfolio';
    const samePortfolio = view === 'portfolio' && positionedView.current === 'portfolio';
    // In-page navigation already owns its scroll; do not interrupt it here.
    if (samePortfolio && route !== '#/' && route !== '') return;
    const frame = requestAnimationFrame(() => {
      positionedView.current = view;
      if (isProjectPage) {
        const section = route.split('/')[3];
        const target = section ? document.getElementById(`case-${section}`) : null;
        if (target) target.scrollIntoView({ behavior: 'instant' });
        else window.scrollTo({ top: 0, behavior: 'instant' });
      } else if (isBlog || route === '#/') window.scrollTo({ top: 0, behavior: samePortfolio && !reduced ? 'smooth' : 'instant' });
      else if (route.startsWith('#')) scrollToSection(route, 'instant');
    });
    return () => cancelAnimationFrame(frame);
  }, [route, article, isBlog, isProjectPage, caseProject, ready, reduced]);
  useEffect(() => {
    if (!ready || isBlog || isProjectPage) return;
    const sections = [['projects', '#projects'], ['about', '#about'], ['reading', '#/reviews'], ['contact', '#contact']]
      .map(([id, value]) => ({ element: document.getElementById(id), value }))
      .filter(section => section.element);
    let frame = 0;
    const update = () => {
      frame = 0;
      const marker = Math.min(innerHeight * 0.35, 320);
      let active = '';
      for (const section of sections) {
        if (section.element.getBoundingClientRect().top <= marker) active = section.value;
      }
      if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active = '#contact';
      // Keep the clicked destination stable while smooth scrolling past other sections.
      const pending = scrollTarget.current;
      if (pending && pending.value !== active && performance.now() < pending.expires) return;
      scrollTarget.current = null;
      setActiveSection(active);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const interrupt = () => { scrollTarget.current = null; schedule(); };
    const onKeyDown = event => {
      if (!event.defaultPrevented && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) interrupt();
    };
    const observer = new ResizeObserver(schedule);
    sections.forEach(section => observer.observe(section.element));
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('scrollend', interrupt);
    window.addEventListener('keydown', onKeyDown);
    for (const type of ['wheel', 'touchstart', 'pointerdown']) window.addEventListener(type, interrupt, { passive: true });
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      scrollTarget.current = null;
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scrollend', interrupt);
      window.removeEventListener('keydown', onKeyDown);
      for (const type of ['wheel', 'touchstart', 'pointerdown']) window.removeEventListener(type, interrupt);
    };
  }, [ready, isBlog, isProjectPage]);
  const visibleReviews = reviews.filter(review => (review.title + review.body).toLowerCase().includes(query.trim().toLowerCase()));
  const reviewLink = review => (
    <a className="review-row" href={`#/reviews/${review.slug}`} key={review.slug} onClick={follow}>
      <time className="review-meta" dateTime={review.date}>{review.date}</time>
      <div>
        <h3>{review.title}</h3>
        {review.draft && <span className="folio-note-status">{ko ? '작성 중' : 'In progress'}</span>}
      </div>
      <ArrowUpRight size={20} aria-hidden="true" />
    </a>
  );

  if (isProjectPage) {
    return <>
      <LoadingScreen ready={ready} lang={lang} />
      <ProjectCaseStudy key={caseProject?.slug || 'not-found'} project={caseProject} projects={projects} lang={lang} setLang={setLang} ready={ready} />
    </>;
  }

  return <>
    <AnimatePresence onExitComplete={() => setIntroFinished(true)}>
      {intro && <motion.div className="folio-loader" role="status" aria-label={ko ? '포트폴리오 로딩' : 'Loading portfolio'}
        exit={{ y: '-100%' }} transition={{ duration: reduced ? 0 : 0.58, ease: [0.76, 0, 0.24, 1] }}>
        <div className="folio-loader-content" aria-hidden="true">
          <span className="folio-mask"><span className="folio-loader-mark">YB<span>.</span></span></span>
          <span className="folio-loader-line" />
          <span className="folio-meta">Yunseong Bae</span>
        </div>
      </motion.div>}
    </AnimatePresence>
    <div className="editorial-site" inert={!introFinished} data-reveal={!intro}>
      <a className="skip" href="#main">{ko ? '본문으로 이동' : 'Skip to content'}</a>
      <header className="folio-header">
        <div className="folio-frame folio-header-inner">
          <a className="folio-brand" href="#/" onClick={follow} aria-label={ko ? '배윤성 포트폴리오 홈' : 'Yunseong Bae home'}>
            <span aria-hidden="true">YB</span> Yunseong Bae
          </a>
          <nav id="folio-nav" className="folio-nav" data-open={menu} aria-label={ko ? '주요 탐색' : 'Main navigation'}>
            {navItems.map(item => <a key={item.value} href={item.value} onClick={follow}
              aria-current={selectedNav === item.value ? (isBlog ? 'page' : 'location') : undefined}>
              {item.label}
              {selectedNav === item.value && <motion.span aria-hidden="true" className="folio-nav-indicator"
                layoutId="active-folio-nav" transition={{ duration: reduced ? 0 : 0.26, ease: 'easeOut' }} />}
            </a>)}
          </nav>
          <div className="folio-header-actions">
            <div className="folio-languages" aria-label={ko ? '표시 언어' : 'Language'}>
              <button type="button" lang="ko" onClick={() => setLang('ko')} aria-pressed={ko}>KR</button>
              <button type="button" lang="en" onClick={() => setLang('en')} aria-pressed={!ko}>EN</button>
            </div>
            <button type="button" className="folio-menu-button" aria-controls="folio-nav" aria-expanded={menu}
              aria-label={ko ? '메뉴' : 'Menu'} onClick={() => setMenu(!menu)}>
              {menu ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        {isBlog ? <div className="archive folio-archive folio-frame">
          <a className="back" href={article ? '#/reviews' : '#/'} onClick={follow}>
            <ArrowLeft size={17} /> {article ? (ko ? '전체 논문 기록' : 'All reading notes') : (ko ? '포트폴리오' : 'Portfolio')}
          </a>
          {article ? <>
            <div className="article-heading">
              <time className="folio-meta" dateTime={article.date}>{article.date}</time>
              <h1>{article.title}</h1>
              {article.draft && <p className="draft-notice">
                {ko ? '작성 중인 학습 노트입니다. 현재까지 작성한 내용을 기록합니다.' : 'This reading note is a work in progress.'}
              </p>}
            </div>
            <article className="prose"><Markdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}
              components={{ img: ({ src, alt }) => <img src={src?.startsWith('/assets/') ? `.${src}` : src} alt={alt || article.title} loading="lazy" /> }}>
              {article.body}
            </Markdown></article>
          </> : <>
            <h1>Reading notes<span>.</span></h1>
            <p className="lead">{ko ? '논문을 읽고, 구조를 이해하고, 나의 언어로 남기는 기록.' : 'Reading papers. Understanding systems. Thinking in my own words.'}</p>
            <label className="search">
              <Search size={19} aria-hidden="true" />
              <input value={query} onChange={event => setQuery(event.target.value)}
                placeholder={ko ? '제목이나 내용으로 검색' : 'Search titles or notes'} aria-label={ko ? '논문 검색' : 'Search papers'} />
            </label>
            <p className="result-count folio-meta" aria-live="polite">{visibleReviews.length} {ko ? '편' : 'notes'}</p>
            <div className="folio-notes-list">{visibleReviews.map(reviewLink)}</div>
            {!visibleReviews.length && <p>{ko ? '검색 결과가 없습니다.' : 'No matching notes.'}</p>}
          </>}
        </div> : <EditorialHome lang={lang} reduced={reduced} navigate={follow}
          reviewLinks={reviews.slice(0, 3).map(reviewLink)} reviewCount={reviews.length} />}
      </main>
      <footer className="folio-footer">
        <div className="folio-frame">
          <span>© 2026 Yunseong Bae</span>
          <a href="#/" onClick={follow}>{ko ? '맨 위로' : 'Back to top'} <ArrowUpRight size={15} /></a>
        </div>
      </footer>
    </div>
  </>;
}

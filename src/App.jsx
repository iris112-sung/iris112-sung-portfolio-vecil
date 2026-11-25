import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Search } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import WorkViewer from './components/WorkViewer';
import LoadingScreen from './components/LoadingScreen';
import ProjectCaseStudy from './components/ProjectCaseStudy';
import reviews from './reviews.json';
import { projects } from './projects';

function Profile({ dialog, lang, setLang, onClose }) {
  const ko = lang === 'ko';
  return <dialog ref={dialog} className="work-profile" aria-labelledby="profile-title" onClose={onClose}
    onClick={event => { if (event.target === event.currentTarget) dialog.current.close(); }}>
    <div className="work-profile-content">
      <button type="button" className="work-edge-link work-profile-close" onClick={() => dialog.current.close()}>
        {ko ? '닫기' : 'Close'}
      </button>
      <h2 id="profile-title">{ko ? '배윤성' : 'Yunseong Bae'}</h2>
      <p>{ko ? '경북소프트웨어마이스터고등학교에서 AI 소프트웨어를 공부합니다. 정책 문서 분석과 음성 주문 프로젝트를 만들었고, 모델 최적화와 추론 관련 논문을 읽고 기록합니다.'
        : 'I study AI software development at Gyeongbuk Software Meister High School. My work includes policy analysis and voice ordering, and I keep notes on model optimization and inference.'}</p>
      <ul className="work-profile-links">
        <li><a href="mailto:mineiris@naver.com">mineiris@naver.com <ArrowUpRight size={15} /></a></li>
        <li><a href="https://www.linkedin.com/in/yunseong-bae-9a964b35b/" target="_blank" rel="noopener noreferrer">LinkedIn <ArrowUpRight size={15} /></a></li>
        <li><a href="https://github.com/iris112-sung" target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={15} /></a></li>
      </ul>
      <div className="work-language" role="group" aria-label={ko ? '표시 언어' : 'Language'}>
        <button type="button" lang="ko" aria-pressed={ko} onClick={() => setLang('ko')}>한국어</button>
        <button type="button" lang="en" aria-pressed={!ko} onClick={() => setLang('en')}>English</button>
      </div>
    </div>
  </dialog>;
}

function ReadingArchive({ lang, article }) {
  const [query, setQuery] = useState('');
  const ko = lang === 'ko';
  const term = query.trim().toLowerCase();
  const visibleReviews = reviews.filter(review => (review.title + review.body).toLowerCase().includes(term));

  return <section className="work-reading">
    <a className="work-back" href={article ? '#/reviews' : '#/'}>
      <ArrowLeft size={16} aria-hidden="true" />
      {article ? (ko ? '논문 기록' : 'Reading notes') : (ko ? '작업 화면' : 'Projects')}
    </a>
    {article ? <>
      <div className="work-article-heading">
        <time dateTime={article.date}>{article.date}</time>
        <h1>{article.title}</h1>
        {article.draft && <p>{ko ? '작성 중인 기록입니다.' : 'Work in progress.'}</p>}
      </div>
      <article className="prose"><Markdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}
        components={{ img: ({ src, alt }) => <img src={src?.startsWith('/assets/') ? `.${src}` : src} alt={alt || article.title} loading="lazy" /> }}>
        {article.body}
      </Markdown></article>
    </> : <>
      <h1>{ko ? '논문 기록' : 'Reading notes'}</h1>
      <label className="work-search">
        <Search size={17} aria-hidden="true" />
        <input value={query} onChange={event => setQuery(event.target.value)}
          placeholder={ko ? '제목이나 내용으로 검색' : 'Search titles or notes'} aria-label={ko ? '논문 검색' : 'Search papers'} />
      </label>
      <ul className="work-note-list">
        {visibleReviews.map(review => <li key={review.slug}>
          <a href={`#/reviews/${review.slug}`}>
            <time dateTime={review.date}>{review.date}</time>
            <span>{review.title} {review.draft && <small>{ko ? '작성 중' : 'Draft'}</small>}</span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </li>)}
      </ul>
      {!visibleReviews.length && <p role="status">{ko ? '검색 결과가 없습니다.' : 'No matching notes.'}</p>}
      <a className="work-back" href="https://iris112-sung.github.io/" target="_blank" rel="noopener noreferrer">
        Study Archive <ArrowUpRight size={15} aria-hidden="true" />
      </a>
    </>}
  </section>;
}

export default function App() {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem('portfolio-language') === 'en' ? 'en' : 'ko'; }
    catch { return 'ko'; }
  });
  const [route, setRoute] = useState(location.hash);
  const [fontsReady, setFontsReady] = useState(false);
  const profile = useRef(null);
  const profileButton = useRef(null);
  const reduced = useReducedMotion();
  const ko = lang === 'ko';
  const isReading = route === '#/reviews' || route.startsWith('#/reviews/');
  const article = isReading ? reviews.find(review => review.slug === route.split('/')[2]) : null;
  const isProject = route.startsWith('#/projects/');
  const caseProject = isProject ? projects.find(project => project.slug === route.split('/')[2]) : null;
  const indexMode = route === '#projects' || route === '#/index';
  const legacyProfile = route === '#about' || route === '#contact';

  useEffect(() => {
    const syncRoute = () => setRoute(location.hash);
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem('portfolio-language', lang); } catch {}
  }, [lang]);

  useEffect(() => {
    if (!isProject || fontsReady) return;
    let active = true;
    const ready = () => { if (active) setFontsReady(true); };
    document.fonts.ready.then(ready);
    const timeout = setTimeout(ready, 1500);
    return () => { active = false; clearTimeout(timeout); };
  }, [isProject, fontsReady]);

  useEffect(() => {
    document.documentElement.classList.toggle('is-project-page', isProject);
    return () => document.documentElement.classList.remove('is-project-page');
  }, [isProject]);

  useEffect(() => {
    if (caseProject) document.title = `${caseProject.name} · Yunseong Bae`;
    else if (article) document.title = `${article.title} · Reading Notes`;
    else document.title = isReading ? 'Reading Notes · Yunseong Bae' : 'Yunseong Bae · Portfolio';

    if (isProject && !fontsReady) return;
    const frame = requestAnimationFrame(() => {
      const section = isProject ? document.getElementById(`case-${route.split('/')[3]}`) : null;
      if (section) section.scrollIntoView({ behavior: 'instant' });
      else if (route !== '#main') window.scrollTo({ top: 0, behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [route, isReading, isProject, article, caseProject, fontsReady]);

  useEffect(() => {
    if (legacyProfile) {
      if (profile.current && !profile.current.open) profile.current.showModal();
    } else if (profile.current?.open) profile.current.close();
  }, [route, legacyProfile]);

  const closeProfile = () => {
    if (legacyProfile) {
      history.replaceState(null, '', '#/');
      setRoute('#/');
    }
    profileButton.current?.focus({ preventScroll: true });
  };

  if (isProject) return <>
    <LoadingScreen ready={fontsReady} lang={lang} />
    <ProjectCaseStudy key={caseProject?.slug || 'not-found'} project={caseProject} projects={projects}
      lang={lang} setLang={setLang} ready={fontsReady} />
  </>;

  return <div className="work-site">
    <a className="skip" href="#main">{ko ? '본문으로 이동' : 'Skip to content'}</a>
    <header className="work-top">
      <a className="work-edge-link work-name" href="#/">{ko ? '배윤성' : 'Yunseong Bae'}</a>
      <button type="button" className="work-edge-link" ref={profileButton} aria-haspopup="dialog"
        onClick={() => profile.current.showModal()}>
        {ko ? '프로필' : 'Profile'}
      </button>
    </header>
    <main id="main" tabIndex={-1} className={indexMode || isReading ? 'work-main' : 'work-main work-main--gallery'}>
      {isReading ? <ReadingArchive lang={lang} article={article} />
        : <WorkViewer lang={lang} reduced={reduced} indexMode={indexMode} />}
    </main>
    <nav className="work-bottom" aria-label={ko ? '포트폴리오 탐색' : 'Portfolio navigation'}>
      <a className="work-edge-link" href={indexMode ? '#/' : '#projects'}>
        {indexMode ? (ko ? '작업 화면' : 'Project viewer') : (ko ? '프로젝트 목록' : 'Project index')}
      </a>
      <a className="work-edge-link" href="#/reviews" aria-current={isReading ? 'page' : undefined}>
        {ko ? '논문 기록' : 'Reading notes'}
      </a>
    </nav>
    <Profile dialog={profile} lang={lang} setLang={setLang} onClose={closeProfile} />
  </div>;
}

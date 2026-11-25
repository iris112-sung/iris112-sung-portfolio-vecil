import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { projects } from '../projects';

const summaries = {
  'run-a-b': ['정책 분석 · LLM 파인튜닝', 'Policy analysis · LLM fine-tuning'],
  reply: ['댓글 순화 흐름 기획', 'Comment rewriting concept'],
  speaki: ['음성 주문 · Whisper 비교 실험', 'Voice ordering · Whisper experiments']
};

const sourceLabels = {
  'run-a-b': ['실행 화면 · 예제 데이터', 'App capture · Sample data'],
  reply: ['기획 예시', 'Concept example'],
  speaki: ['실행 화면', 'App capture']
};

function alignProject(rail, project, reduced) {
  const offset = project.getBoundingClientRect().left - rail.getBoundingClientRect().left;
  rail.scrollTo({
    left: rail.scrollLeft + offset - (rail.clientWidth - project.offsetWidth) / 2,
    behavior: reduced ? 'instant' : 'smooth'
  });
}

function nearestProject(rail) {
  const center = rail.getBoundingClientRect().left + rail.clientWidth / 2;
  let nearest = 0;
  let distance = Infinity;

  for (const [index, project] of Array.from(rail.children).entries()) {
    const bounds = project.getBoundingClientRect();
    const nextDistance = Math.abs(bounds.left + bounds.width / 2 - center);
    if (nextDistance < distance) {
      nearest = index;
      distance = nextDistance;
    }
  }
  return nearest;
}

function ProjectVisual({ slug, ko }) {
  if (slug === 'reply') {
    return <div className="work-media work-media--reply">
      <div className="reply-example">
        <div>
          <p>{ko ? '원문 예시' : 'Original example'}</p>
          <blockquote>{ko ? '말도 안 되는 설명이네. 근거부터 좀 가져와.' : 'This explanation is ridiculous. Bring some evidence first.'}</blockquote>
        </div>
        <div>
          <p>{ko ? '순화 예시' : 'Rewritten example'}</p>
          <blockquote>{ko ? '설명의 근거를 더 자세히 알려주시면 좋겠습니다.' : 'Could you explain the evidence behind this in more detail?'}</blockquote>
        </div>
      </div>
    </div>;
  }

  const first = slug === 'run-a-b';
  const alt = first
    ? (ko ? 'Run a B의 지원 정책 목록과 지역·업종 필터' : 'Run a B policy directory and region and industry filters')
    : (ko ? 'Speaki 키오스크의 주문 화면' : 'Speaki kiosk ordering screen');
  return <div className="work-media">
    <img src={`./assets/projects/${slug}-screen.webp`} width="1440" height="810" alt={alt}
      fetchPriority={first ? 'high' : undefined} loading={first ? undefined : 'lazy'} decoding="async" />
  </div>;
}

function projectLabel(project, ko) {
  return ko ? `${project.name} 자세히 보기 (새 탭)` : `View ${project.name} (opens in a new tab)`;
}

export default function WorkViewer({ lang, reduced, indexMode }) {
  const ko = lang === 'ko';
  const railRef = useRef(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const desktop = matchMedia('(min-width: 821px) and (pointer: fine)');
    let frame = 0;
    let previous = -Infinity;
    let accumulated = 0;
    let moved = false;

    const update = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (desktop.matches) setCurrent(nearestProject(rail));
      });
    };

    // Translate one vertical wheel gesture inside the viewer into one adjacent project.
    const onWheel = event => {
      if (!desktop.matches || event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const now = performance.now();
      if (now - previous > 160) {
        accumulated = 0;
        moved = false;
      }
      previous = now;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rail.clientWidth : 1;
      accumulated += event.deltaY * unit;
      const next = rail.children[nearestProject(rail) + Math.sign(accumulated)];
      if (next || moved) event.preventDefault();
      if (moved || !next || Math.abs(accumulated) < 32) return;
      moved = true;
      alignProject(rail, next, reduced);
    };

    rail.addEventListener('wheel', onWheel, { passive: false });
    rail.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      rail.removeEventListener('wheel', onWheel);
      rail.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [indexMode, reduced]);

  if (indexMode) return <section className="work-index" id="projects">
    <h1>{ko ? '프로젝트 목록' : 'Project index'}</h1>
    <ul>
      {projects.map(project => <li key={project.slug}>
        <a href={`#/projects/${project.slug}`} target="_blank" rel="noopener noreferrer" aria-label={projectLabel(project, ko)}>
          <span className="work-index-name">{project.name}</span>
          <span>{summaries[project.slug][ko ? 0 : 1]}</span>
          <ArrowUpRight size={19} aria-hidden="true" />
        </a>
      </li>)}
    </ul>
  </section>;

  return <section className="work-viewer" aria-labelledby="work-heading">
    <h1 className="sr-only" id="work-heading">{ko ? '배윤성의 프로젝트' : 'Projects by Yunseong Bae'}</h1>
    <ul className="work-rail" ref={railRef}>
      {projects.map((project, index) => <li key={project.slug} className="work-slide" data-current={current === index}>
        <a href={`#/projects/${project.slug}`} target="_blank" rel="noopener noreferrer"
          aria-label={projectLabel(project, ko)} onKeyDown={event => {
            const rail = railRef.current;
            if (rail.scrollWidth <= rail.clientWidth || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            const next = event.key === 'Home' ? rail.firstElementChild : event.key === 'End' ? rail.lastElementChild
              : rail.children[index + (event.key === 'ArrowRight' ? 1 : -1)];
            if (!next) return;
            event.preventDefault();
            next.firstElementChild.focus({ preventScroll: true });
            alignProject(rail, next, reduced);
          }}>
          <figure>
            <ProjectVisual slug={project.slug} ko={ko} />
            <figcaption className="work-caption">
              <div>
                <h2>{project.name}</h2>
                <p>{summaries[project.slug][ko ? 0 : 1]}</p>
              </div>
              <span className="work-caption-source">
                {sourceLabels[project.slug][ko ? 0 : 1]}
                <ArrowUpRight size={17} aria-hidden="true" />
              </span>
            </figcaption>
          </figure>
        </a>
      </li>)}
    </ul>
  </section>;
}

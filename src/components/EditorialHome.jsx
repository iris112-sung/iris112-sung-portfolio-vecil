import { useState } from 'react';
import { ArrowDown, ArrowUpRight, Github, Linkedin } from 'lucide-react';
import { motion } from 'motion/react';
import { projects } from '../projects';

const cover = project => `./assets/projects/${project.slug}.png`;
const ease = [0.22, 1, 0.36, 1];

function SectionHeading({ children, reduced, id }) {
  return <motion.div className="folio-mask" initial={reduced ? false : 'hidden'}
    whileInView="visible" viewport={{ once: true, amount: 0.15 }}>
    <motion.h2 id={id} variants={{ hidden: { y: '105%' }, visible: { y: 0 } }}
      transition={{ duration: reduced ? 0 : 0.68, ease }}>
      {children}
    </motion.h2>
  </motion.div>;
}

function ProjectIndex({ lang, reduced }) {
  const [preview, setPreview] = useState(0);
  const ko = lang === 'ko';
  const project = projects[preview];

  return <section id="projects" className="folio-section folio-work" aria-labelledby="work-title">
    <div className="folio-frame">
      <div className="folio-section-head">
        <SectionHeading id="work-title" reduced={reduced}>Selected work<span>.</span></SectionHeading>
        <span className="folio-meta">{String(projects.length).padStart(2, '0')} {ko ? '프로젝트' : 'Projects'}</span>
      </div>
      <div className="folio-work-grid">
        <ul className="folio-project-list">
          {projects.map((item, index) => <li key={item.slug}>
            <a className="folio-project" href={`#/projects/${item.slug}`} target="_blank" rel="noopener noreferrer"
              aria-label={ko ? `${item.name} 자세히 보기 (새 탭)` : `View ${item.name} (opens in a new tab)`}
              onPointerEnter={() => setPreview(index)} onFocus={() => setPreview(index)} data-preview={preview === index}>
              <span className="folio-project-number folio-meta">{String(index + 1).padStart(2, '0')}</span>
              <img className="folio-inline-cover" src={cover(item)} alt="" loading="lazy" width="1200" height="900" />
              <span className="folio-project-copy">
                <strong>{item.name}</strong>
                <span>{item[lang][0]}</span>
                <span className="folio-project-role">{item[lang][1]}</span>
              </span>
              <span className="folio-project-arrow"><ArrowUpRight aria-hidden="true" /></span>
            </a>
          </li>)}
        </ul>
        <figure className="folio-preview" aria-hidden="true">
          <div className="folio-preview-image">
            {projects.map((item, index) => <img key={item.slug} src={cover(item)} alt=""
              data-preview={index === preview} loading="lazy" width="1200" height="900" />)}
          </div>
          <figcaption className="folio-meta"><span>{project.name}</span><span>{project.type}</span></figcaption>
        </figure>
      </div>
    </div>
  </section>;
}

export default function EditorialHome({ lang, reduced, navigate, reviewLinks, reviewCount }) {
  const ko = lang === 'ko';
  return <>
    <section id="home" className="folio-hero" aria-labelledby="profile-name">
      <div className="folio-frame folio-masthead">
        <div className="folio-hero-meta folio-meta">
          <span><i aria-hidden="true" /> AI Engineer</span>
          <span>Portfolio / 2026</span>
        </div>
        <h1 id="profile-name" lang="en" aria-label="Yunseong Bae">
          <span className="folio-mask"><span className="folio-hero-word">Yunseong</span></span>
          <span className="folio-mask"><span className="folio-hero-word folio-hero-word-last">Bae<span>.</span></span></span>
        </h1>
      </div>
      <div className="folio-hero-image">
        <img src="./assets/editorial-hero.webp" alt="" width="1536" height="1024" fetchPriority="high" />
        <div className="folio-frame folio-hero-caption">
          <p>
            <span className="folio-mask"><span>{ko ? '더 깊이 이해하고,' : 'Understand deeper.'}</span></span>
            <span className="folio-mask"><span>{ko ? '더 빠르게 구현합니다.' : 'Build faster.'}</span></span>
          </p>
          <a href="#projects" onClick={navigate} className="folio-hero-action">
            {ko ? '프로젝트 보기' : 'View projects'} <ArrowDown size={17} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>

    <ProjectIndex lang={lang} reduced={reduced} />

    <section id="about" className="folio-section folio-about" aria-labelledby="about-title">
      <div className="folio-frame folio-split">
        <p className="folio-meta">{ko ? '소개' : 'About'}</p>
        <div>
          <SectionHeading id="about-title" reduced={reduced}>{ko ? '배윤성' : 'Yunseong Bae'}<span>.</span></SectionHeading>
          <p className="folio-lead">{ko ? '모델을 이해하고, 더 효율적인 AI를 만듭니다.' : 'Understanding models. Building efficient AI.'}</p>
          <div className="folio-bio">
            <p>{ko ? '경북소프트웨어마이스터고등학교 인공지능소프트웨어 개발과에서 AI와 소프트웨어 개발을 배우고 있습니다.' : 'I study AI Software Development at Gyeongbuk Software Meister High School.'}</p>
            <p>{ko ? 'LLM 모델링과 최적화, 데이터 처리와 API 활용에 관심이 있습니다. 논문을 읽으며 원리를 정리하고, 프로젝트에 적용하는 과정을 기록합니다.' : 'My interests include LLM modeling, optimization, data processing and APIs. I document the path from reading a paper to applying an idea.'}</p>
          </div>
          <a className="folio-text-link" href="https://github.com/iris112-sung" target="_blank" rel="noopener noreferrer"><Github size={17} /> GitHub <ArrowUpRight size={16} /></a>
        </div>
      </div>
    </section>

    <section id="reading" className="folio-section folio-reading" aria-labelledby="reading-title">
      <div className="folio-frame">
        <div className="folio-section-head">
          <SectionHeading id="reading-title" reduced={reduced}>Reading notes<span>.</span></SectionHeading>
          <a className="folio-text-link" href="#/reviews" onClick={navigate}>{ko ? `전체 ${reviewCount}편 보기` : `All ${reviewCount} notes`} <ArrowUpRight size={18} /></a>
        </div>
        <div className="folio-notes-list">{reviewLinks}</div>
        <a className="folio-text-link folio-external-archive" href="https://iris112-sung.github.io/" target="_blank" rel="noopener noreferrer">Study Archive · GitHub Pages <ArrowUpRight size={16} /></a>
      </div>
    </section>

    <section id="contact" className="folio-section folio-contact" aria-labelledby="contact-title">
      <div className="folio-frame">
        <p className="folio-meta">{ko ? '연락' : 'Contact'}</p>
        <SectionHeading id="contact-title" reduced={reduced}>Let’s talk<span>.</span></SectionHeading>
        <p>{ko ? 'AI와 소프트웨어, 프로젝트와 협업에 대한 이야기를 기다립니다.' : 'Open to conversations about AI, software, and collaboration.'}</p>
        <div className="folio-contact-links">
          <a href="mailto:mineiris@naver.com">mineiris@naver.com <ArrowUpRight size={22} /></a>
          <a href="https://www.linkedin.com/in/yunseong-bae-9a964b35b/" target="_blank" rel="noopener noreferrer"><Linkedin size={19} /> LinkedIn <ArrowUpRight size={22} /></a>
        </div>
      </div>
    </section>
  </>;
}

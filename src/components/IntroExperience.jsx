import { useRef } from 'react';
import { motion, transform, useScroll, useTransform } from 'motion/react';

const brandFade = transform([0.08, 0.28], [1, 0]);
const brandLift = transform([0.08, 0.28], [0, -68]);
const firstReveal = transform([0.20, 0.49], ['105%', '0%']);
const secondReveal = transform([0.28, 0.57], ['105%', '0%']);
const titleFade = transform([0.20, 0.38], [0, 1]);
const identityFade = transform([0.44, 0.65], [0, 1]);

export default function IntroExperience({ lang, reduced }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  // Derive every layer from the same sticky-stage progress.
  const brandOpacity = useTransform(scrollYProgress, brandFade);
  const brandY = useTransform(scrollYProgress, brandLift);
  const firstLine = useTransform(scrollYProgress, firstReveal);
  const secondLine = useTransform(scrollYProgress, secondReveal);
  const titleOpacity = useTransform(scrollYProgress, titleFade);
  const identityOpacity = useTransform(scrollYProgress, identityFade);
  const stillBrand = useTransform(scrollYProgress, value => Number(value < 0.28));
  const stillTitle = useTransform(scrollYProgress, value => Number(value >= 0.28));
  const ko = lang === 'ko';

  return <section ref={ref} className={`intro-experience${reduced ? ' is-reduced' : ''}`} aria-label={ko ? '배윤성 포트폴리오 인트로' : 'Yunseong Bae portfolio intro'}>
    <div className="intro-stage">
      <motion.div className="intro-brand" style={reduced ? { opacity: stillBrand } : { opacity: brandOpacity, y: brandY }}>
        <span className="intro-brand-mask" role="img" aria-label="Speaki">
          <span className="intro-brand-word" aria-hidden="true">Speaki</span>
        </span>
      </motion.div>
      <motion.div className="intro-statement" style={{ opacity: reduced ? stillTitle : titleOpacity }}>
        <h1>
          <span className="intro-title-mask"><motion.span className="intro-glass-line" style={{ y: reduced ? 0 : firstLine }}>
            {ko ? '더 깊이 이해하고,' : 'Understand deeper.'}
          </motion.span></span>
          <span className="intro-title-mask"><motion.span className="intro-glass-line intro-glass-line--accent" style={{ y: reduced ? 0 : secondLine }}>
            {ko ? '더 빠르게 구현합니다.' : 'Build faster.'}
          </motion.span></span>
        </h1>
        <motion.p className="intro-identity" style={{ opacity: reduced ? 1 : identityOpacity }}>
          {ko ? '배윤성' : 'Yunseong Bae'}<span>AI ENGINEER</span>
        </motion.p>
      </motion.div>
    </div>
  </section>;
}

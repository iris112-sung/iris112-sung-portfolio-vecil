import { useRef, useState } from 'react';
import { motion, transform, useScroll, useTransform } from 'motion/react';

const artFade = transform([0.12, 0.46], [1, 0]);
const artLift = transform([0.12, 0.46], [0, -32]);
const firstReveal = transform([0.22, 0.54], ['105%', '0%']);
const secondReveal = transform([0.30, 0.62], ['105%', '0%']);
const titleFade = transform([0.22, 0.53], [0, 1]);
const identityFade = transform([0.42, 0.67], [0, 1]);

export default function IntroExperience({ lang, reduced }) {
  const ref = useRef(null);
  const [imageReady, setImageReady] = useState(false);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  // Derive every layer from the same sticky-stage progress.
  const photoOpacity = useTransform(scrollYProgress, artFade);
  const photoY = useTransform(scrollYProgress, artLift);
  const firstLine = useTransform(scrollYProgress, firstReveal);
  const secondLine = useTransform(scrollYProgress, secondReveal);
  const titleOpacity = useTransform(scrollYProgress, titleFade);
  const identityOpacity = useTransform(scrollYProgress, identityFade);
  const stillPhoto = useTransform(scrollYProgress, value => Number(value < 0.32));
  const stillTitle = useTransform(scrollYProgress, value => Number(value >= 0.32));
  const ko = lang === 'ko';

  return <section ref={ref} className={`intro-experience${reduced ? ' is-reduced' : ''}`} aria-label={ko ? '배윤성 포트폴리오 인트로' : 'Yunseong Bae portfolio intro'}>
    <div className="intro-stage">
      <motion.div className="intro-shot" style={reduced ? { opacity: stillPhoto } : { opacity: photoOpacity, y: photoY }}>
        <div className="intro-shot-frame" data-ready={imageReady}>
          <img src="./assets/projects/speaki-screen.webp" width="1440" height="810" fetchPriority="high"
            alt={ko ? 'Speaki의 실제 음성 주문 키오스크 화면' : 'Actual ordering interface from the Speaki voice kiosk'}
            onLoad={() => setImageReady(true)} />
        </div>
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

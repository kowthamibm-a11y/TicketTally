import React, { useEffect, useRef, useCallback } from 'react';
import Ambience from '../common/Ambience';

const BULBS = 22;

const Home = ({ onEnter }) => {
  const touchStart = useRef(null);
  const entered = useRef(false);
  const titleRef = useRef(null);

  const onTitleMove = (event) => {
    const title = titleRef.current;
    if (!title) {
      return;
    }
    const box = title.getBoundingClientRect();
    title.style.setProperty('--tx', `${event.clientX - box.left}px`);
    title.style.setProperty('--ty', `${event.clientY - box.top}px`);
  };

  /* One way in, however it is asked for: a flick upwards, a wheel down, the
     down arrow, or the cue at the foot of the page. The latch stops a long
     scroll gesture firing the same navigation a dozen times over. */
  const enter = useCallback(() => {
    if (entered.current) {
      return;
    }
    entered.current = true;
    onEnter();
  }, [onEnter]);

  useEffect(() => {
    const onWheel = (event) => {
      if (event.deltaY > 12) {
        enter();
      }
    };
    const onKey = (event) => {
      if (event.key === 'ArrowDown' || event.key === 'PageDown') {
        enter();
      }
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
  }, [enter]);

  const onTouchStart = (event) => {
    touchStart.current = event.touches[0].clientY;
  };

  const onTouchEnd = (event) => {
    if (touchStart.current == null) {
      return;
    }
    const travelled = touchStart.current - event.changedTouches[0].clientY;
    touchStart.current = null;
    if (travelled > 48) {
      enter();
    }
  };

  /* --d is the bulb's distance from the middle of the rail, so the switch-on
     runs outward from the centre rather than left to right. --i only
     desynchronises the idle breathing that follows. */
  const bulbs = (
    <div className="marquee-bulbs" aria-hidden="true">
      {Array.from({ length: BULBS }, (unused, i) => (
        <i
          key={i}
          style={{ '--i': i, '--d': Math.abs(i - (BULBS - 1) / 2) }}
        />
      ))}
    </div>
  );

  return (
    <section
      className="home"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <Ambience motes={90} glow={0.75} className="ambience--home" />
      <div className="marquee">
        {bulbs}

        <div className="marquee-face">
          <p className="marquee-house" translate="no">
            TicketTally
          </p>
          <h1
            className="marquee-title"
            ref={titleRef}
            onPointerMove={onTitleMove}
          >
            <span>Welcome</span>
          </h1>
          <p className="marquee-line">Enjoy your events</p>
        </div>

        {bulbs}
      </div>

      <button type="button" className="home-cue" onClick={enter}>
        <span className="cue-text">Swipe up for all events</span>
        <span className="cue-arrow" aria-hidden="true" />
      </button>
    </section>
  );
};

export default Home;

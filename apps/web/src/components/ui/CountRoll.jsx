import { useRef } from "react";
import { AnimatePresence, m } from "motion/react";

/**
 * A number that rolls up when it grows and down when it shrinks. The change is
 * a short slide and fade (transform and opacity only). Reduced motion turns the
 * slide off through <MotionConfig reducedMotion="user">.
 */
const CountRoll = ({ value, className = "" }) => {
  const previous = useRef(value);
  const direction = value >= previous.current ? 1 : -1;
  previous.current = value;

  return (
    <span className={`relative inline-flex overflow-hidden align-bottom tabular-nums ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span
          key={value}
          initial={{ y: direction * 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: direction * -10, opacity: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          {value}
        </m.span>
      </AnimatePresence>
    </span>
  );
};

export default CountRoll;

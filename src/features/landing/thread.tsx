/** What each kind of tool knows, and that here they are one. */
export function Thread() {
  return (
    <section
      aria-labelledby="thread-title"
      className="mx-auto max-w-[90rem] px-5 pt-32 pb-28 sm:px-8 sm:pt-48 sm:pb-44 lg:px-12"
    >
      <h2
        id="thread-title"
        className="editorial text-[clamp(2.75rem,7vw,6.75rem)] leading-[0.98]! tracking-[-0.03em]"
      >
        {/* A line for each, wherever there is room. */}
        <span className="block text-balance">A calendar knows when. </span>
        <span className="block text-balance">A goal list knows why. </span>
        <span className="block text-balance">A timelapse knows how it happened.</span>
      </h2>
      <p className="mt-10 max-w-[38rem] text-lg leading-relaxed text-pretty text-muted-foreground sm:mt-14 sm:text-xl sm:leading-relaxed">
        Accomplio brings the three together. Your goals go on your calendar, your sessions are timed
        against the plan, and the camera, if you turn it on, keeps a record of the work.
      </p>
    </section>
  );
}

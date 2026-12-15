import { GUIDES, type GuideOs } from "./install-text.ts";

/** Numbered steps with pictures. The text says everything, so the pictures have no alt text. */
export function InstallSteps({ os }: { os: GuideOs }) {
  const { before, steps, after } = GUIDES[os];
  return (
    <>
      {before && <p className="install-before">{before}</p>}
      <ol className="install-steps">
        {steps.map(({ text, picture, height }) => (
          <li key={text}>
            {text}
            <img src={picture} width={640} height={height} alt="" />
          </li>
        ))}
      </ol>
      <p className="install-after">{after}</p>
    </>
  );
}

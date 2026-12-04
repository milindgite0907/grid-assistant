import { Link } from '@fluentui/react-components';
import { steps } from './steps';
import { StepView } from './ui/StepView';
import { useHashStep } from './ui/useHashStep';

export default function App() {
  const [id, go] = useHashStep(steps[0].id);
  const index = Math.max(
    0,
    steps.findIndex((step) => step.id === id),
  );
  const step = steps[index];

  return (
    <div className="shell">
      <header className="top">
        <div>
          <p className="eyebrow">Grid Assistant</p>
          <h1>Add it to your grid, step by step</h1>
        </div>
        <p className="top-links">
          {/* Storybook is published beside this page only on the deployed site. */}
          {import.meta.env.PROD && (
            <>
              <Link href="./storybook/" target="_blank">
                Component docs
              </Link>
              {' · '}
            </>
          )}
          <Link href="https://github.com/milindgite0907/grid-assistant" target="_blank" rel="noreferrer">
            Source
          </Link>
        </p>
      </header>

      <div className="layout">
        <nav className="steps" aria-label="Guide steps">
          <ol>
            {steps.map((entry, position) => (
              <li key={entry.id}>
                <a
                  href={`#/${entry.id}`}
                  aria-current={entry.id === step.id ? 'step' : undefined}
                  className={entry.id === step.id ? 'current' : undefined}
                >
                  <span className="num" aria-hidden="true">
                    {position + 1}
                  </span>
                  {entry.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <main>
          <StepView
            step={step}
            index={index}
            total={steps.length}
            prev={steps[index - 1]}
            next={steps[index + 1]}
            go={go}
          />
        </main>
      </div>
      <footer className="foot">
        No backend and no AI account are used here: answers come from a labeled stand-in, so you can see the
        flow. The code you copy is the code running on this page.
      </footer>
    </div>
  );
}

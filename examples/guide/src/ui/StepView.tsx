import * as React from 'react';
import { Button } from '@fluentui/react-components';
import { ArrowLeftRegular, ArrowRightRegular } from '@fluentui/react-icons';
import { CodeBlock } from './CodeBlock';
import type { Step } from '../steps';

export function StepView({
  step,
  index,
  total,
  prev,
  next,
  go,
}: {
  step: Step;
  index: number;
  total: number;
  prev?: Step;
  next?: Step;
  go: (id: string) => void;
}) {
  const heading = React.useRef<HTMLHeadingElement>(null);
  // Move focus to the new step's heading, so keyboard and screen reader users land at the top.
  React.useEffect(() => {
    heading.current?.focus();
    document.title = `${step.title} · Grid Assistant guide`;
  }, [step.id, step.title]);

  return (
    <article aria-labelledby="step-title">
      <p className="eyebrow">
        Step {index + 1} of {total}
      </p>
      <h2 id="step-title" tabIndex={-1} ref={heading}>
        {step.title}
      </h2>
      <p className="goal">{step.goal}</p>

      {step.body ? (
        step.body(go)
      ) : (
        <>
          {step.tryIt && (
            <section aria-labelledby="try-title">
              <h3 id="try-title">Try it</h3>
              <ol className="how">
                {step.tryIt.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            </section>
          )}
          {step.demo && (
            <section aria-labelledby="demo-title">
              <h3 id="demo-title">Live demo</h3>
              <div className="demo">{step.demo}</div>
            </section>
          )}
          {step.provide && (
            <section aria-labelledby="provide-title">
              <h3 id="provide-title">What you provide</h3>
              <ul>
                {step.provide.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          )}
          {step.files && (
            <section aria-labelledby="code-title">
              <h3 id="code-title">Copy this code</h3>
              <CodeBlock files={step.files} label={`${step.title} code`} />
            </section>
          )}
          {step.options && (
            <section aria-labelledby="options-title">
              <h3 id="options-title">Good to know</h3>
              <ul>
                {step.options.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <nav className="pager" aria-label="Step navigation">
        {prev ? (
          <Button icon={<ArrowLeftRegular />} onClick={() => go(prev.id)}>
            Back: {prev.title}
          </Button>
        ) : (
          <span />
        )}
        {next && (
          <Button appearance="primary" icon={<ArrowRightRegular />} iconPosition="after" onClick={() => go(next.id)}>
            Next: {next.title}
          </Button>
        )}
      </nav>
    </article>
  );
}

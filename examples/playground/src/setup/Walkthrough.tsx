import * as React from 'react';
import { Badge, Button } from '@fluentui/react-components';
import { CheckmarkCircleFilled, CircleRegular } from '@fluentui/react-icons';

export type TourStep = {
  id: string;
  title: string;
  description: string;
  done: boolean;
  /** Set when the step's feature is switched off. */
  unavailable?: boolean;
  action?: { label: string; run: () => void };
};

export function Walkthrough({ steps }: { steps: TourStep[] }): React.ReactElement {
  const counted = steps.filter((step) => !step.unavailable);
  const finished = counted.filter((step) => step.done).length;
  return (
    <details className="walkthrough" open>
      <summary>
        Guided tour <Badge appearance="tint" color={finished === counted.length ? 'success' : 'informative'}>{finished} of {counted.length} done</Badge>
      </summary>
      <ol>
        {steps.map((step) => (
          <li key={step.id} className={step.done ? 'done' : step.unavailable ? 'off' : ''} data-testid={`tour-${step.id}`}>
            <span className="tour-icon" aria-hidden="true">{step.done ? <CheckmarkCircleFilled /> : <CircleRegular />}</span>
            <div>
              <strong>{step.title}</strong>
              <p>{step.unavailable ? 'Turned off in Setup → Features.' : step.description}</p>
            </div>
            {step.action && !step.unavailable && <Button size="small" appearance="outline" onClick={step.action.run}>{step.action.label}</Button>}
          </li>
        ))}
      </ol>
    </details>
  );
}

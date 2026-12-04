import { Link } from '@fluentui/react-components';

type Card = { step: string; title: string; what: string; effort: string };

const cards: Card[] = [
  {
    step: 'row-summary',
    title: 'Row summary',
    what: 'A Summary button on each row. Hover it for a short AI overview with Copy, Refresh, and feedback.',
    effort: '1 file, about 45 lines',
  },
  {
    step: 'sparks',
    title: 'Prompt sparks',
    what: 'A toolbar menu of quick questions. Each one carries the grid’s selection and filters.',
    effort: '1 file, about 55 lines, plus the shared files from steps 3 and 5',
  },
  {
    step: 'gallery',
    title: 'Prompt gallery',
    what: 'A searchable gallery of prompts. Some ask for input first, such as “for {Audience}”.',
    effort: '1 file, about 65 lines, plus the shared files from steps 3 and 5',
  },
  {
    step: 'answers',
    title: 'Answers and a question box',
    what: 'Shows answers from the prompts above, and optionally lets people type their own question.',
    effort: '2 files, about 110 lines',
  },
];

export function OverviewStep({ go }: { go: (id: string) => void }) {
  return (
    <div className="overview">
      <p>
        Every feature below works <strong>on its own</strong>. Use one, or all of them. Each step has a live
        demo and the exact code to copy.
      </p>
      <ul className="cards">
        {cards.map((card) => (
          <li key={card.step} className="card">
            <h3>{card.title}</h3>
            <p>{card.what}</p>
            <p className="demo-caption">{card.effort}</p>
            <Link as="button" onClick={() => go(card.step)}>
              Open {card.title} →
            </Link>
          </li>
        ))}
      </ul>
      <h3>What you provide, and what you don’t</h3>
      <div className="two-col">
        <div>
          <h4>The package gives you</h4>
          <ul>
            <li>The menu, gallery, summary card, and their behavior and accessibility.</li>
            <li>The grid context that travels with each prompt.</li>
            <li>Translatable text and a Fluent look.</li>
          </ul>
        </div>
        <div>
          <h4>You provide</h4>
          <ul>
            <li>Your grid, in any React app.</li>
            <li>A backend that calls your AI model. The package never does.</li>
            <li>Authorization: who may see which rows.</li>
          </ul>
        </div>
      </div>
      <p>
        Not sure where to start? Open <strong>Build yours</strong> (step 11) to tick what you want and get
        exactly the files for it.
      </p>
      <p>
        <Link as="button" onClick={() => go('build')}>
          Jump to Build yours →
        </Link>
      </p>
    </div>
  );
}

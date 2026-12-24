/** Danish feedback on an answer. Shared by the exercises and the review of a mock exam. */
import { formatNumber, readingError, ui } from '@/app/i18n.ts';
import { Icon } from '@/components/Icon.tsx';
import { RichText } from '@/components/RichText.tsx';
import { Tex } from '@/components/Tex.tsx';
import type { LatexParseResult } from '@/engine/expressions/parseLatex.ts';
import type { ExerciseAnswer, ExerciseInstance } from '@/engine/generation/types.ts';
import { rightOption } from '@/engine/generation/types.ts';
import type { AnswerIssue, AnswerValidation } from '@/engine/validation/answer.ts';
import { isAccepted } from '@/engine/validation/answer.ts';
import type { Counterexample } from '@/engine/validation/equivalence.ts';

export type Tone = 'good' | 'warn' | 'bad' | 'neutral';

/** Why an answer could not be read. */
export function readError({ error, detail }: Exclude<LatexParseResult, { ok: true }>, answer: ExerciseAnswer): string {
  switch (error) {
    case 'empty':
      return answer.kind === 'choice' ? 'Vælg et svar først.' : 'Skriv et svar først.';
    case 'unknown-symbol':
      if (answer.ode && !answer.ode.initial) return `Symbolet „${detail}“ indgår ikke i opgaven. Brug x som variabel og ${answer.ode.order === 1 ? 'C som konstant' : 'C₁ og C₂ som konstanter'}.`;
      if (answer.kind === 'number') return `Symbolet „${detail}“ indgår ikke i opgaven. Svaret er et tal.`;
      return `Symbolet „${detail}“ indgår ikke i opgaven. Brug ${answer.variable ?? 'x'} som variabel.`;
    case 'not-an-expression':
      return 'Skriv et udtryk. Et lighedstegn er kun tilladt efter navnet foran svarfeltet.';
    default:
      return readingError(error, detail);
  }
}

const ISSUE_TEXT: Record<Exclude<AnswerIssue, 'not-a-solution' | 'initial-value' | 'initial-slope' | 'not-in-set'>, string> = {
  'not-rectangular': 'Værdien er rigtig. Skriv den på formen a + bi med ét reelt og ét imaginært led.',
  'not-exponential': 'Værdien er rigtig. Skriv den på formen r·e^(iθ) med r > 0 og en reel vinkel θ.',
  'not-polynomial': 'Udtrykket er rigtigt. Gang ud, og saml leddene, så svaret står som et polynomium.',
  'not-factored': 'Udtrykket er rigtigt, men ikke fuldt faktoriseret. Skriv det som et produkt af førstegradspolynomier.',
  'not-fraction': 'Værdien er rigtig. Skriv den som et helt tal eller én uforkortelig brøk.',
  'not-expanded': 'Udtrykket er rigtigt. Gang parenteserne ud, og saml led med samme potens af x.',
  'not-power': 'Udtrykket er rigtigt. Skriv det som ét tal ganget med én potens af x.',
  'not-radical': 'Værdien er rigtig. Regn den helt ud, så svaret kun består af tal, brøker og rødder.',
  'not-evaluated': 'Værdien er rigtig, men der er mere at regne ud. Læg tallene sammen, og indsæt værdier som sin(π), e⁰ og ln(1).',
  'missing-constant': 'Dit svar er en løsning, men ikke den fuldstændige løsning. Den skal indeholde én vilkårlig konstant for hver orden af ligningen.',
  'negative-root': 'Kvadratroden af et negativt tal er ikke defineret som ét bestemt tal. Skriv tallet med i i stedet, f.eks. 2i i stedet for √(−4).',
  'unsupported-complex': 'MathForge kan ikke omregne udtrykket til et komplekst tal. Prøv en anden skrivemåde.',
  'too-few-decimals': 'Afrundingen er rigtig, men for grov. Skriv flere decimaler, som opgaven beder om, eller det eksakte tal.',
  duplicate: 'Du har allerede skrevet denne løsning. Find en, der mangler.',
};

function issueText(issue: AnswerIssue | undefined, answer: ExerciseAnswer): string {
  if (issue === 'missing-constant' && answer.ode?.antiderivative) return 'Dit svar er én stamfunktion. Opgaven beder om dem alle, så læg en vilkårlig konstant til, f.eks. C.';
  return ISSUE_TEXT[issue as keyof typeof ISSUE_TEXT];
}

/** What the learner's number was read as, so a typing error is easy to spot. */
function readAs(ce: Counterexample): string {
  const re = formatNumber(ce.actual);
  if (ce.actualIm === undefined || Math.abs(ce.actualIm) < 1e-12) return re;
  const im = `${formatNumber(Math.abs(ce.actualIm))}i`;
  if (Math.abs(ce.actual) < 1e-12) return ce.actualIm < 0 ? `−${im}` : im;
  return `${re} ${ce.actualIm < 0 ? '−' : '+'} ${im}`;
}

/** Why an answer was accepted as correct. */
function correctText(answer: ExerciseAnswer): string {
  if (answer.kind === 'choice') return 'Du har valgt det rigtige svar. Løsningen viser begrundelsen.';
  if (answer.ode?.antiderivative) return `Dit svar er differentieret og giver integranden.${answer.ode.initial ? ' Grafen går også gennem det rigtige punkt.' : ''}`;
  if (answer.ode) return `Dit svar er sat ind i differentialligningen${answer.ode.initial ? ' og begyndelsesbetingelsen' : ''} og opfylder den.`;
  return answer.kind === 'number' ? 'Værdien er eksakt rigtig.' : 'Dit udtryk er symbolsk vist at være lig med facit.';
}

/** Danish explanation of a validation result. */
export function resultText(v: AnswerValidation, answer: ExerciseAnswer): { title: string; body: string; tone: Tone } {
  const number = answer.kind === 'number';
  const target = number ? 'den rigtige værdi' : 'facit';
  switch (v.status) {
    case 'correct':
      return { title: ui.status.correct, body: correctText(answer), tone: 'good' };
    case 'correct-unverified':
      return {
        title: ui.status.correctUnverified,
        body:
          v.verdict.verdict === 'numerically-equivalent'
            ? answer.ode
              ? `Dit svar opfylder ligningen i alle ${v.verdict.samples} testpunkter. Det kunne ikke bevises symbolsk, så svaret er godkendt på numerisk grundlag.`
              : `Dit svar stemmer med ${target} ${number ? 'inden for regnenøjagtigheden' : `i alle ${v.verdict.samples} testpunkter`}. Ligheden kunne ikke bevises symbolsk, så svaret er godkendt på numerisk grundlag.`
            : `Dit svar stemmer med ${target} inden for den præcision, du har skrevet.`,
        tone: 'good',
      };
    case 'approximate':
      return v.verdict.verdict === 'equivalent'
        ? { title: ui.status.exactDecimal, body: 'Værdien er rigtig, men opgaven beder om et svar uden decimaltal. Skriv decimaltallet som en brøk.', tone: 'warn' }
        : { title: ui.status.approximate, body: 'Decimaltallet stemmer med resultatet afrundet, men opgaven beder om den eksakte værdi, f.eks. en brøk, en rod, π, ln eller e.', tone: 'warn' };
    case 'incomplete':
      return { title: ui.status.incomplete, body: issueText(v.issue, answer), tone: 'warn' };
    case 'incorrect': {
      const ce = v.verdict.verdict === 'different' ? v.verdict.counterexample : null;
      return { title: ui.status.incorrect, body: ce ? wrongText(ce, v.issue, answer) : '', tone: 'bad' };
    }
    case 'undetermined':
      return {
        title: ui.status.undetermined,
        body: v.issue
          ? issueText(v.issue, answer)
          : v.verdict.verdict === 'undetermined' && v.verdict.reason === 'inconclusive'
            ? 'De numeriske værdier ligger tæt, men MathForge kunne ikke afgøre, om udtrykkene er ens. Det tæller ikke som forkert. Prøv en anden skrivemåde.'
            : 'MathForge fandt for få punkter, hvor både dit svar og facit er defineret. Det tæller ikke som forkert. Tjek definitionsmængden, eller prøv en anden skrivemåde.',
        tone: 'neutral',
      };
  }
}

function wrongText(ce: Counterexample, issue: AnswerIssue | undefined, answer: ExerciseAnswer): string {
  if (answer.kind === 'choice') return 'Det er ikke det rigtige svar.';
  // Enough significant digits to visibly distinguish a weak counterexample.
  const n = (x: number): string => formatNumber(x, 9);
  const antiderivative = answer.ode?.antiderivative;
  switch (issue) {
    case 'not-a-solution':
      return antiderivative
        ? `Differentiér dit svar. For x = ${n(ce.at ?? 0)} afviger resultatet fra integranden med ${n(ce.actual)}.`
        : `Sæt svaret ind i differentialligningen. For x = ${n(ce.at ?? 0)} er forskellen mellem venstre og højre side ${n(ce.actual)}, ikke 0.`;
    case 'initial-value':
      return antiderivative
        ? `Dit svar er en stamfunktion, men dens værdi i x = ${n(ce.at ?? 0)} er ${n(ce.actual)}. Den skal være ${n(ce.expected)}.`
        : `Dit svar løser differentialligningen, men giver y(${n(ce.at ?? 0)}) = ${n(ce.actual)}. Begyndelsesbetingelsen kræver ${n(ce.expected)}.`;
    case 'initial-slope':
      return `Dit svar løser differentialligningen, men giver y′(${n(ce.at ?? 0)}) = ${n(ce.actual)}. Begyndelsesbetingelsen kræver ${n(ce.expected)}.`;
    case 'not-in-set':
      return `Dit svar er læst som ${readAs(ce)}. Det er ikke en af løsningerne.`;
    default:
      // A number would be given away by its counterexample, so show only how
      // the answer was read. For a function, one value is a useful check.
      if (answer.kind === 'number' || ce.at === null) return `Dit svar er læst som ${readAs(ce)}. Det er ikke den rigtige værdi.`;
      return `For ${answer.variable ?? 'x'} = ${n(ce.at)} giver dit udtryk ${n(ce.actual)}, men facit er ${n(ce.expected)}.`;
  }
}

function domainNote(v: AnswerValidation, variable = 'x'): string | null {
  if (v.status === 'incorrect') return null;
  if (v.domain.candidateUndefinedAt !== null) return `Dit udtryk er ikke defineret for ${variable} = ${formatNumber(v.domain.candidateUndefinedAt, 9)}, hvor facit er defineret. Omskrivningen ændrer definitionsmængden.`;
  if (v.domain.candidateDefinedOutsideAt !== null) return `Dit udtryk er defineret for ${variable} = ${formatNumber(v.domain.candidateDefinedOutsideAt, 9)}, hvor facit ikke er.`;
  return null;
}

/** Explanation of one answer: the reason, a recognised mistake and any domain note. */
export function AnswerDetails({ validation, answer, exercise }: { validation: AnswerValidation; answer: ExerciseAnswer; exercise: ExerciseInstance }) {
  const { body } = resultText(validation, answer);
  const mistake = validation.mistakeId ? exercise.mistakeExplanations[validation.mistakeId] : undefined;
  const note = domainNote(validation, answer.variable);
  return (
    <>
      {body && <p className="mt-1 text-ink-muted">{body}</p>}
      {mistake && (
        <div className="mt-2 border-t border-line pt-2 text-ink">
          <span className="text-bad">Typisk fejl. </span>
          <RichText text={mistake} />
        </div>
      )}
      {validation.unexpectedSymbols && <p className="mt-1 text-ink-muted">Dit svar indeholder {validation.unexpectedSymbols.join(', ')}, som ikke indgår i opgaven.</p>}
      {note && <p className="mt-1 text-ink-muted">{note}</p>}
    </>
  );
}

export function ResultMark({ validation }: { validation: AnswerValidation }) {
  if (isAccepted(validation.status)) return <><Icon name="check" className="text-good" /><span className="sr-only">Rigtigt</span></>;
  if (validation.status === 'incorrect') return <><Icon name="cross" className="text-bad" /><span className="sr-only">Ikke rigtigt</span></>;
  return <><Icon name="info" className="text-warn" /><span className="sr-only">Mangler noget</span></>;
}

export const TONE: Record<Tone, string> = {
  good: 'border-good/50 text-good',
  warn: 'border-warn/50 text-warn',
  bad: 'border-bad/50 text-bad',
  neutral: 'border-line-strong text-ink-muted',
};

/** The right answers, as shown once the exercise is finished. */
export function AnswerList({ answers }: { answers: readonly ExerciseAnswer[] }) {
  return (
    <ul className="mt-2 flex min-w-0 flex-wrap gap-x-8 gap-y-2 overflow-x-auto py-1 text-ink">
      {answers.map((a) => <li key={a.label}>{a.kind === 'choice' ? <RichText text={rightOption(a)?.text ?? ''} /> : <Tex latex={a.latex} />}</li>)}
    </ul>
  );
}

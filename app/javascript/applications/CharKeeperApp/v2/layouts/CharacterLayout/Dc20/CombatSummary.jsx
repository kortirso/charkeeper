import { Dc20Resources } from './Resources';
import { Dc20DamageCalculator } from './DamageCalculator';
import { Dc20TrainingWarning } from './TrainingWarning';

export const Dc20CombatSummary = (props) => (
  <>
    <Dc20Resources {...props} />
    <Dc20TrainingWarning character={props.character} />
    <Dc20DamageCalculator {...props} />
  </>
);

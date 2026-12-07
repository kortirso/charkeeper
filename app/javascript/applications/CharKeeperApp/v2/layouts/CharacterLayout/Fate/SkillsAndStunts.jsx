import { FateSkills, FateStunts } from '../../../components';

export const FateSkillsAndStunts = (props) => (
  <div class="fate-skills-and-stunts">
    <FateSkills
      character={props.character}
      onOpenRoll={props.onOpenRoll}
      onSaved={props.onReplaceCharacter}
    />
    <FateStunts
      character={props.character}
      onOpenRoll={props.onOpenRoll}
      onSaved={props.onReplaceCharacter}
    />
  </div>
);

import { CharacterIdentity, FateSkills } from '../../../components';

export const FateGeneral = (props) => (
  <CharacterIdentity {...props}>
    <FateSkills character={props.character} onOpenRoll={props.onOpenRoll} onSaved={props.onReplaceCharacter} />
  </CharacterIdentity>
);

import { CharacterIdentity } from '../../../layouts';

export const CosmereGeneral = (props) => (
  <CharacterIdentity
    {...props}
    description={props.character.names?.ancestry_name}
    additional={props.character.names?.setting_name}
  />
);

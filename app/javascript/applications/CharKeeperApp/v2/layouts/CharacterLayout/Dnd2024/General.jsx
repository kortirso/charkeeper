import { CharacterIdentity } from '../../../layouts';

export const Dnd2024General = (props) => {
  const description = () => props.character.legacy ? props.character.names?.legacy_name : props.character.names?.species_name;
  const additional = () => props.character.names?.class_names?.join(' · ');

  return <CharacterIdentity {...props} description={description()} additional={additional()} />;
};

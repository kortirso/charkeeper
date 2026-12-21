import { CharacterLanguages } from '../../../components/substances/character/CharacterLanguages';
import config from '../../../data/pathfinder2.json';

export const Pathfinder2Languages = (props) => <CharacterLanguages {...props} languages={config.languages} />;

import { CharacterLanguages } from '../../../components/substances/character/CharacterLanguages';
import config from '../../../data/nimble.json';

export const NimbleLanguages = (props) => <CharacterLanguages {...props} languages={config.languages} />;

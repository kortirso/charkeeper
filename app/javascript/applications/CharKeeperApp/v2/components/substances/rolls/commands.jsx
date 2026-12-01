const modifierOption = (value) => {
  if (value > 0) return `--bonus ${value}`;
  if (value < 0) return `--penalty ${Math.abs(value)}`;
  return null;
};

const advantageOption = (mode) => {
  if (mode === 'advantage') return '--adv 1';
  if (mode === 'disadvantage') return '--dis 1';
  return null;
};

export const buildPathfinder2Command = ({ baseCommand, bonus, mode }) => {
  return [baseCommand, advantageOption(mode), modifierOption(bonus)].filter(Boolean).join(' ');
};

export const buildDaggerheartCommand = ({ baseCommand, bonus, dice, mode }) => {
  const command = [baseCommand, advantageOption(mode), modifierOption(bonus)];

  command.push(`--hopeDice ${dice.hopeDice}`);
  command.push(`--fearDice ${dice.fearDice}`);
  if (mode === 'advantage' && dice.advantageDice !== 'd6') command.push(`--advDice ${dice.advantageDice}`);
  if (mode === 'disadvantage' && dice.disadvantageDice !== 'd6') command.push(`--disDice ${dice.disadvantageDice}`);
  if (dice.additionalDice.length > 0) command.push(`--dices ${dice.additionalDice.map((die) => die.toLowerCase()).join(',')}`);

  return command.filter(Boolean).join(' ');
};

export const buildCustomRollCommand = ({ command = '/roll', dice, modifier }) => {
  return [command, ...dice.map((die) => die.toLowerCase()), modifier || null].filter(Boolean).join(' ');
};

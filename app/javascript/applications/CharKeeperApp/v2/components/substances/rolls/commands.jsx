const modifierOption = (value) => {
  if (value > 0) return `--bonus ${value}`;
  if (value < 0) return `--penalty ${Math.abs(value)}`;
  return null;
};

const advantageOption = (mode, count = 1) => {
  if (mode === 'advantage') return `--adv ${count}`;
  if (mode === 'disadvantage') return `--dis ${count}`;
  return null;
};

export const buildD20Command = ({ baseCommand, bonus, mode, count, helpDie }) => {
  const help = helpDie ? `--help ${helpDie.toLowerCase()}` : null;
  return [baseCommand, advantageOption(mode, count), modifierOption(bonus), help].filter(Boolean).join(' ');
};

export const buildCthulhuCommand = ({ baseCommand, dc, mode, count }) => {
  const target = dc ? `--dc ${dc}` : null;
  return [baseCommand, advantageOption(mode, count), target].filter(Boolean).join(' ');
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

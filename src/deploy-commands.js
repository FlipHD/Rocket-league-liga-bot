import { REST, Routes } from 'discord.js';
import { commands } from './commands.js';
import { assertRuntimeConfig, config } from './config.js';

assertRuntimeConfig();

const rest = new REST({ version: '10' }).setToken(config.token);

console.log(`Deploying ${commands.length} commands to ${config.guildIds.length} server(s)...`);

for (const guildId of config.guildIds) {
  console.log(`Deploying commands to guild ${guildId}...`);
  await rest.put(
    Routes.applicationGuildCommands(config.clientId, guildId),
    { body: commands },
  );
}

console.log('Slash commands deployed.');

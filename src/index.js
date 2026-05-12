import {
  Client,
  EmbedBuilder,
  Events,
  GatewayIntentBits,
} from 'discord.js';
import { assertRuntimeConfig, config } from './config.js';
import {
  getLeaderboard,
  getPlayer,
  getPlayerStats,
  joinQueue,
  leaveQueues,
  recordMatch,
  setPlayerMmr,
  upsertPlayer,
} from './database.js';

const MMR_PER_WIN = 10;

assertRuntimeConfig();

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

client.once(Events.ClientReady, readyClient => {
  console.log(`Logged in as ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  try {
    const leaderboardMode = getLeaderboardMode(interaction);
    if (leaderboardMode) {
      const allowedChannelIds = config.leaderboardChannelIdsByMode[leaderboardMode] ?? [];
      if (allowedChannelIds.length > 0 && !allowedChannelIds.includes(interaction.channelId)) {
        const allowedChannels = allowedChannelIds
          .map(channelId => `<#${channelId}>`)
          .join(', ');

        await interaction.reply({
          content: `${leaderboardMode}-Leaderboards sind nur in diesen Channels erlaubt: ${allowedChannels}`,
          ephemeral: true,
        });
        return;
      }
    }

    if (interaction.commandName === 'verify') {
      await handleVerify(interaction);
      return;
    }

    if (interaction.commandName === 'leaderboard') {
      await handleLeaderboard(interaction);
      return;
    }

    if (interaction.commandName === 'leaderboard1s') {
      await handleLeaderboard(interaction, '1s');
      return;
    }

    if (interaction.commandName === 'leaderboard2s') {
      await handleLeaderboard(interaction, '2s');
      return;
    }

    if (interaction.commandName === 'leaderboard3s') {
      await handleLeaderboard(interaction, '3s');
      return;
    }

    if (interaction.commandName === 'que1s') {
      await handleQueue(interaction, '1s');
      return;
    }

    if (interaction.commandName === 'que2s') {
      await handleQueue(interaction, '2s');
      return;
    }

    if (interaction.commandName === 'que3s') {
      await handleQueue(interaction, '3s');
      return;
    }

    if (interaction.commandName === 'queleave') {
      await handleQueueLeave(interaction);
      return;
    }

    if (interaction.commandName === 'befehle') {
      await handleCommandsList(interaction);
      return;
    }

    if (interaction.commandName === 'profile') {
      await handleProfile(interaction);
      return;
    }

    if (interaction.commandName === 'reportmatch') {
      await handleReportMatch(interaction);
      return;
    }

    if (interaction.commandName === 'setmmr') {
      await handleSetMmr(interaction);
    }
  } catch (error) {
    console.error(error);

    const content = error.message || 'Da ist ein Fehler passiert.';
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ content, ephemeral: true });
    } else {
      await interaction.reply({ content, ephemeral: true });
    }
  }
});

async function handleVerify(interaction) {
  const platform = interaction.options.getString('platform', true);
  const rocketLeagueId = interaction.options.getString('rocket_league_id', true).trim();

  if (rocketLeagueId.length < 2) {
    await interaction.reply({ content: 'Die Rocket-League-ID ist zu kurz.', ephemeral: true });
    return;
  }

  upsertPlayer({
    discordId: interaction.user.id,
    discordTag: interaction.user.tag,
    platform,
    rocketLeagueId,
  });

  await interaction.reply({
    content: `Verifiziert: **${interaction.user.username}** ist jetzt mit **${platform}:${rocketLeagueId}** verbunden.`,
    ephemeral: true,
  });
}

async function handleLeaderboard(interaction, forcedMode = null) {
  const mode = forcedMode ?? interaction.options.getString('mode', true);
  const limit = interaction.options.getInteger('limit') ?? 10;
  const rows = getLeaderboard(mode, limit);

  if (rows.length === 0) {
    await interaction.reply('Noch keine Spieler im Leaderboard. Nutze zuerst `/verify`.');
    return;
  }

  const description = rows
    .map((player, index) => {
      const stats = player.modeStats;
      const games = stats.wins + stats.losses;
      return `**${index + 1}.** <@${player.discord_id}> - **${stats.mmr} MMR** (${stats.wins}W/${stats.losses}L, ${games} Games)`;
    })
    .join('\n');

  const embed = new EmbedBuilder()
    .setTitle(`Rocket League Liga Leaderboard ${mode}`)
    .setDescription(description)
    .setColor(0x00AEEF)
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}

async function handleQueue(interaction, mode) {
  const { queue, match } = joinQueue(interaction.user.id, mode);
  const playersNeeded = Number(mode[0]) * 2;
  const visibleQueue = match?.remainingQueue ?? queue;
  const description = visibleQueue
    .map((player, index) => `**${index + 1}.** <@${player.discord_id}>`)
    .join('\n');

  const embed = new EmbedBuilder()
    .setTitle(`${mode} Queue`)
    .setDescription(match ? 'Match gefunden. Teams wurden zufaellig erstellt.' : description || 'Noch niemand in der Queue.')
    .addFields({
      name: match ? 'Restliche Queue' : 'Status',
      value: match
        ? `${visibleQueue.length}/${playersNeeded} Spieler warten weiter`
        : `${visibleQueue.length}/${playersNeeded} Spieler in der Queue`,
    })
    .setColor(0x5865F2)
    .setTimestamp();

  if (match) {
    embed.addFields(
      {
        name: 'Team Blau',
        value: formatTeam(match.blueTeam),
        inline: true,
      },
      {
        name: 'Team Orange',
        value: formatTeam(match.orangeTeam),
        inline: true,
      },
    );
  }

  await interaction.reply({ embeds: [embed] });
}

async function handleQueueLeave(interaction) {
  const { removedFrom, updatedQueues } = leaveQueues(interaction.user.id);

  if (removedFrom.length === 0) {
    await interaction.reply({ content: 'Du bist gerade in keiner Queue.', ephemeral: true });
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle('Queue verlassen')
    .setDescription(`${interaction.user} hat diese Queue(s) verlassen: **${removedFrom.join(', ')}**.`)
    .setColor(0xED4245)
    .setTimestamp();

  for (const mode of removedFrom) {
    const queue = updatedQueues[mode] ?? [];
    const playersNeeded = Number(mode[0]) * 2;
    embed.addFields({
      name: `${mode} Queue`,
      value: formatQueue(queue, playersNeeded),
      inline: false,
    });
  }

  await interaction.reply({ embeds: [embed] });
}

async function handleCommandsList(interaction) {
  const embed = new EmbedBuilder()
    .setTitle('Befehle')
    .setDescription('Alle verfuegbaren Bot-Befehle')
    .addFields(
      {
        name: 'Account',
        value: '`/verify` - Discord mit Rocket-League-Account verbinden\n`/profile` - Profil und MMR anzeigen',
      },
      {
        name: 'Queues',
        value: '`/que1s` - 1s Queue beitreten\n`/que2s` - 2s Queue beitreten\n`/que3s` - 3s Queue beitreten\n`/queleave` - Queue verlassen',
      },
      {
        name: 'Leaderboards',
        value: '`/leaderboard` - Leaderboard mit Modus-Auswahl\n`/leaderboard1s` - 1s Leaderboard\n`/leaderboard2s` - 2s Leaderboard\n`/leaderboard3s` - 3s Leaderboard',
      },
      {
        name: 'Admin',
        value: '`/reportmatch` - Match eintragen und MMR updaten\n`/setmmr` - MMR manuell setzen',
      },
    )
    .setColor(0x57F287)
    .setTimestamp();

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

async function handleProfile(interaction) {
  const mode = interaction.options.getString('mode') ?? '1s';
  const user = interaction.options.getUser('spieler') ?? interaction.user;
  const player = getPlayer(user.id);

  if (!player) {
    await interaction.reply({ content: `${user} ist noch nicht verifiziert.`, ephemeral: true });
    return;
  }

  const stats = getPlayerStats(user.id, mode);
  const games = stats.wins + stats.losses;
  const winrate = games === 0 ? 0 : Math.round((stats.wins / games) * 100);

  const embed = new EmbedBuilder()
    .setTitle(`Profil ${mode}: ${user.username}`)
    .addFields(
      { name: 'MMR', value: String(stats.mmr), inline: true },
      { name: 'Bilanz', value: `${stats.wins}W / ${stats.losses}L`, inline: true },
      { name: 'Winrate', value: `${winrate}%`, inline: true },
      { name: 'RL Account', value: `${player.platform}:${player.rocket_league_id}` },
    )
    .setColor(0x7ED957)
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}

async function handleReportMatch(interaction) {
  if (!canReportMatches(interaction)) {
    await interaction.reply({ content: 'Du hast keine Berechtigung, Matches einzutragen.', ephemeral: true });
    return;
  }

  const mode = interaction.options.getString('mode', true);
  const teamSize = Number(mode[0]);
  const winnerUsers = [
    interaction.options.getUser('gewinner', true),
    interaction.options.getUser('gewinner2'),
    interaction.options.getUser('gewinner3'),
  ].slice(0, teamSize);
  const loserUsers = [
    interaction.options.getUser('verlierer', true),
    interaction.options.getUser('verlierer2'),
    interaction.options.getUser('verlierer3'),
  ].slice(0, teamSize);
  const winnerScore = interaction.options.getInteger('winner_score', true);
  const loserScore = interaction.options.getInteger('loser_score', true);

  if (winnerUsers.some(user => !user) || loserUsers.some(user => !user)) {
    await interaction.reply({ content: `Fuer ${mode} brauchst du ${teamSize} Gewinner und ${teamSize} Verlierer.`, ephemeral: true });
    return;
  }

  const allUsers = [...winnerUsers, ...loserUsers];
  const uniqueUserIds = new Set(allUsers.map(user => user.id));
  if (uniqueUserIds.size !== allUsers.length) {
    await interaction.reply({ content: 'Jeder Spieler darf nur einmal im Match vorkommen.', ephemeral: true });
    return;
  }

  if (winnerScore <= loserScore) {
    await interaction.reply({ content: 'Der Gewinner braucht mehr Tore als der Verlierer.', ephemeral: true });
    return;
  }

  const winners = winnerUsers.map(user => getPlayer(user.id));
  const losers = loserUsers.map(user => getPlayer(user.id));

  if (winners.some(player => !player) || losers.some(player => !player)) {
    await interaction.reply({ content: 'Alle Spieler muessen zuerst `/verify` nutzen.', ephemeral: true });
    return;
  }

  const mmrChange = MMR_PER_WIN;
  const result = recordMatch({
    mode,
    reporterDiscordId: interaction.user.id,
    winnerDiscordIds: winnerUsers.map(user => user.id),
    loserDiscordIds: loserUsers.map(user => user.id),
    winnerScore,
    loserScore,
    mmrChange,
  });

  const winnerMentions = winnerUsers.map(user => `${user}`).join(', ');
  const loserMentions = loserUsers.map(user => `${user}`).join(', ');
  const winnerMmrText = result.winner
    .map((player, index) => `<@${player.discord_id}>: ${player.stats.mmr} -> ${result.winnersAfter[index].mmr} (+${mmrChange})`)
    .join('\n');
  const loserMmrText = result.loser
    .map((player, index) => `<@${player.discord_id}>: ${player.stats.mmr} -> ${result.losersAfter[index].mmr} (-${mmrChange})`)
    .join('\n');

  const embed = new EmbedBuilder()
    .setTitle(`Match eingetragen (${mode})`)
    .setDescription(`${winnerMentions} gewinnen ${winnerScore}:${loserScore} gegen ${loserMentions}`)
    .addFields(
      { name: 'Gewinner', value: winnerMmrText, inline: false },
      { name: 'Verlierer', value: loserMmrText, inline: false },
    )
    .setColor(0xF5C542)
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}

async function handleSetMmr(interaction) {
  if (!canReportMatches(interaction)) {
    await interaction.reply({ content: 'Du hast keine Berechtigung, MMR zu setzen.', ephemeral: true });
    return;
  }

  const mode = interaction.options.getString('mode', true);
  const user = interaction.options.getUser('spieler', true);
  const mmr = interaction.options.getInteger('mmr', true);
  const result = setPlayerMmr(user.id, mode, mmr);

  if (result.changes === 0) {
    await interaction.reply({ content: `${user} ist noch nicht verifiziert.`, ephemeral: true });
    return;
  }

  await interaction.reply({ content: `${mode}-MMR von ${user} wurde auf **${mmr}** gesetzt.`, ephemeral: true });
}

function canReportMatches(interaction) {
  if (config.adminRoleIds.length === 0) return true;
  return config.adminRoleIds.some(roleId => interaction.member?.roles?.cache?.has(roleId));
}

function getLeaderboardMode(interaction) {
  if (interaction.commandName === 'leaderboard') {
    return interaction.options.getString('mode', true);
  }

  if (interaction.commandName === 'leaderboard1s') return '1s';
  if (interaction.commandName === 'leaderboard2s') return '2s';
  if (interaction.commandName === 'leaderboard3s') return '3s';

  return null;
}

function formatTeam(players) {
  return players.map(player => `<@${player.discord_id}>`).join('\n');
}

function formatQueue(players, playersNeeded) {
  if (players.length === 0) {
    return `Keine Spieler in der Queue. **0/${playersNeeded}**`;
  }

  const playerList = players
    .map((player, index) => `**${index + 1}.** <@${player.discord_id}>`)
    .join('\n');

  return `${playerList}\n\n**${players.length}/${playersNeeded}** Spieler in der Queue`;
}

client.login(config.token);

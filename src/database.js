import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

export const leagueModes = ['1s', '2s', '3s'];

fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });

function defaultStats() {
  return { mmr: 1000, wins: 0, losses: 0 };
}

function defaultQueues() {
  return { '1s': [], '2s': [], '3s': [] };
}

function loadData() {
  if (!fs.existsSync(config.databasePath)) {
    return { players: [], matches: [], queues: defaultQueues() };
  }

  const raw = fs.readFileSync(config.databasePath, 'utf8');
  return JSON.parse(raw);
}

function saveData(data) {
  fs.writeFileSync(config.databasePath, JSON.stringify(data, null, 2));
}

function ensureMode(mode) {
  if (!leagueModes.includes(mode)) {
    throw new Error('Ungueltiger Modus. Erlaubt sind 1s, 2s und 3s.');
  }
}

function ensurePlayerStats(player) {
  if (!player.stats) {
    const migratedStats = {
      mmr: player.mmr ?? 1000,
      wins: player.wins ?? 0,
      losses: player.losses ?? 0,
    };

    player.stats = {
      '1s': { ...migratedStats },
      '2s': { ...migratedStats },
      '3s': { ...migratedStats },
    };
  }

  for (const mode of leagueModes) {
    player.stats[mode] ??= defaultStats();
  }
}

function normalizeData(data) {
  data.players ??= [];
  data.matches ??= [];
  data.queues ??= defaultQueues();

  for (const mode of leagueModes) {
    data.queues[mode] ??= [];
  }

  for (const player of data.players) {
    ensurePlayerStats(player);
  }

  return data;
}

const data = normalizeData(loadData());
saveData(data);

export function upsertPlayer({ discordId, discordTag, platform, rocketLeagueId }) {
  const now = new Date().toISOString();
  const existingPlayer = data.players.find(player => player.discord_id === discordId);
  const sameRocketLeagueAccount = data.players.find(player =>
    player.discord_id !== discordId &&
    player.platform === platform &&
    player.rocket_league_id.toLowerCase() === rocketLeagueId.toLowerCase()
  );

  if (sameRocketLeagueAccount) {
    throw new Error('Dieser Rocket-League-Account ist bereits mit einem anderen Discord-Account verbunden.');
  }

  if (existingPlayer) {
    existingPlayer.discord_tag = discordTag;
    existingPlayer.platform = platform;
    existingPlayer.rocket_league_id = rocketLeagueId;
    existingPlayer.updated_at = now;
    ensurePlayerStats(existingPlayer);
  } else {
    data.players.push({
      discord_id: discordId,
      discord_tag: discordTag,
      platform,
      rocket_league_id: rocketLeagueId,
      stats: {
        '1s': defaultStats(),
        '2s': defaultStats(),
        '3s': defaultStats(),
      },
      created_at: now,
      updated_at: now,
    });
  }

  saveData(data);
}

export function getPlayer(discordId) {
  const player = data.players.find(player => player.discord_id === discordId);
  if (player) ensurePlayerStats(player);
  return player;
}

export function getPlayerStats(discordId, mode) {
  ensureMode(mode);
  const player = getPlayer(discordId);
  return player?.stats[mode];
}

export function getLeaderboard(mode, limit = 10) {
  ensureMode(mode);

  return [...data.players]
    .map(player => {
      ensurePlayerStats(player);
      return { ...player, modeStats: player.stats[mode] };
    })
    .sort((a, b) =>
      b.modeStats.mmr - a.modeStats.mmr ||
      b.modeStats.wins - a.modeStats.wins ||
      a.modeStats.losses - b.modeStats.losses
    )
    .slice(0, limit);
}

export function setPlayerMmr(discordId, mode, mmr) {
  ensureMode(mode);
  const player = getPlayer(discordId);

  if (!player) {
    return { changes: 0 };
  }

  player.stats[mode].mmr = mmr;
  player.updated_at = new Date().toISOString();
  saveData(data);
  return { changes: 1 };
}

export function joinQueue(discordId, mode) {
  ensureMode(mode);
  const player = getPlayer(discordId);

  if (!player) {
    throw new Error('Du musst zuerst `/verify` nutzen.');
  }

  for (const queueMode of leagueModes) {
    data.queues[queueMode] = data.queues[queueMode].filter(id => id !== discordId);
  }

  data.queues[mode].push(discordId);
  saveData(data);

  const queuePlayers = data.queues[mode]
    .map(id => getPlayer(id))
    .filter(Boolean);

  const match = createQueueMatchIfReady(mode);
  saveData(data);

  return { queue: queuePlayers, match };
}

export function leaveQueues(discordId) {
  const removedFrom = [];
  const updatedQueues = {};

  for (const queueMode of leagueModes) {
    const oldLength = data.queues[queueMode].length;
    data.queues[queueMode] = data.queues[queueMode].filter(id => id !== discordId);

    if (data.queues[queueMode].length !== oldLength) {
      removedFrom.push(queueMode);
      updatedQueues[queueMode] = data.queues[queueMode]
        .map(id => getPlayer(id))
        .filter(Boolean);
    }
  }

  saveData(data);
  return { removedFrom, updatedQueues };
}

function createQueueMatchIfReady(mode) {
  const teamSize = Number(mode[0]);
  const playersNeeded = teamSize * 2;

  if (data.queues[mode].length < playersNeeded) {
    return null;
  }

  const selectedIds = data.queues[mode].slice(0, playersNeeded);
  data.queues[mode] = data.queues[mode].slice(playersNeeded);

  const shuffledIds = shuffle(selectedIds);
  const blueTeamIds = shuffledIds.slice(0, teamSize);
  const orangeTeamIds = shuffledIds.slice(teamSize, playersNeeded);

  return {
    mode,
    blueTeam: blueTeamIds
      .map(id => getPlayer(id))
      .filter(Boolean),
    orangeTeam: orangeTeamIds
      .map(id => getPlayer(id))
      .filter(Boolean),
    remainingQueue: data.queues[mode]
      .map(id => getPlayer(id))
      .filter(Boolean),
  };
}

function shuffle(items) {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
  }

  return copy;
}

export function recordMatch({ mode, reporterDiscordId, winnerDiscordIds, loserDiscordIds, winnerScore, loserScore, mmrChange }) {
  ensureMode(mode);

  const winners = winnerDiscordIds.map(discordId => getPlayer(discordId));
  const losers = loserDiscordIds.map(discordId => getPlayer(discordId));

  if (winners.some(player => !player) || losers.some(player => !player)) {
    throw new Error('Alle Spieler muessen zuerst `/verify` nutzen.');
  }

  const winnerBefore = winners.map(player => ({
    discord_id: player.discord_id,
    stats: { ...player.stats[mode] },
  }));
  const loserBefore = losers.map(player => ({
    discord_id: player.discord_id,
    stats: { ...player.stats[mode] },
  }));
  const now = new Date().toISOString();

  for (const winner of winners) {
    winner.stats[mode].mmr += mmrChange;
    winner.stats[mode].wins += 1;
    winner.updated_at = now;
  }

  for (const loser of losers) {
    loser.stats[mode].mmr -= mmrChange;
    loser.stats[mode].losses += 1;
    loser.updated_at = now;
  }

  const match = {
    id: data.matches.length + 1,
    mode,
    reporter_discord_id: reporterDiscordId,
    winner_discord_ids: winnerDiscordIds,
    loser_discord_ids: loserDiscordIds,
    winner_score: winnerScore,
    loser_score: loserScore,
    mmr_change: mmrChange,
    winner_mmr_before: winnerBefore.map(player => ({ discord_id: player.discord_id, mmr: player.stats.mmr })),
    loser_mmr_before: loserBefore.map(player => ({ discord_id: player.discord_id, mmr: player.stats.mmr })),
    winner_mmr_after: winners.map(player => ({ discord_id: player.discord_id, mmr: player.stats[mode].mmr })),
    loser_mmr_after: losers.map(player => ({ discord_id: player.discord_id, mmr: player.stats[mode].mmr })),
    created_at: now,
  };

  data.matches.push(match);
  saveData(data);

  return {
    match,
    winner: winnerBefore,
    loser: loserBefore,
    winnersAfter: winners.map(player => ({ discord_id: player.discord_id, mmr: player.stats[mode].mmr })),
    losersAfter: losers.map(player => ({ discord_id: player.discord_id, mmr: player.stats[mode].mmr })),
  };
}

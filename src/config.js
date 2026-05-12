import 'dotenv/config';

export const config = {
  token: process.env.DISCORD_TOKEN,
  clientId: process.env.DISCORD_CLIENT_ID,
  guildIds: (process.env.DISCORD_GUILD_IDS || process.env.DISCORD_GUILD_ID || '')
    .split(',')
    .map(guildId => guildId.trim())
    .filter(Boolean),
  leaderboardChannelIds: (process.env.LEADERBOARD_CHANNEL_IDS || process.env.LEADERBOARD_CHANNEL_ID || '')
    .split(',')
    .map(channelId => channelId.trim())
    .filter(Boolean),
  leaderboardChannelIdsByMode: {
    '1s': (process.env.LEADERBOARD_1S_CHANNEL_IDS || process.env.LEADERBOARD_CHANNEL_IDS || process.env.LEADERBOARD_CHANNEL_ID || '')
      .split(',')
      .map(channelId => channelId.trim())
      .filter(Boolean),
    '2s': (process.env.LEADERBOARD_2S_CHANNEL_IDS || process.env.LEADERBOARD_CHANNEL_IDS || process.env.LEADERBOARD_CHANNEL_ID || '')
      .split(',')
      .map(channelId => channelId.trim())
      .filter(Boolean),
    '3s': (process.env.LEADERBOARD_3S_CHANNEL_IDS || process.env.LEADERBOARD_CHANNEL_IDS || process.env.LEADERBOARD_CHANNEL_ID || '')
      .split(',')
      .map(channelId => channelId.trim())
      .filter(Boolean),
  },
  adminRoleIds: (process.env.ADMIN_ROLE_IDS || process.env.ADMIN_ROLE_ID || '')
    .split(',')
    .map(roleId => roleId.trim())
    .filter(Boolean),
  databasePath: process.env.DATABASE_PATH || './data/league.json',
};

export function assertRuntimeConfig() {
  const missing = [];

  if (!config.token) missing.push('DISCORD_TOKEN');
  if (!config.clientId) missing.push('DISCORD_CLIENT_ID');
  if (config.guildIds.length === 0) missing.push('DISCORD_GUILD_IDS');

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

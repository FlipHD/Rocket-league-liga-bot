import { SlashCommandBuilder } from 'discord.js';

const modeChoices = [
  { name: '1s', value: '1s' },
  { name: '2s', value: '2s' },
  { name: '3s', value: '3s' },
];

export const commands = [
  new SlashCommandBuilder()
    .setName('verify')
    .setDescription('Verknuepfe deinen Discord-Account mit deinem Rocket-League-Account.')
    .addStringOption(option =>
      option
        .setName('platform')
        .setDescription('Deine Rocket-League-Plattform')
        .setRequired(true)
        .addChoices(
          { name: 'Epic Games', value: 'epic' },
          { name: 'Steam', value: 'steam' },
          { name: 'PlayStation', value: 'playstation' },
          { name: 'Xbox', value: 'xbox' },
          { name: 'Switch', value: 'switch' },
        ))
    .addStringOption(option =>
      option
        .setName('rocket_league_id')
        .setDescription('Dein RL Name oder deine Plattform-ID')
        .setRequired(true)),

  new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Zeigt das Liga-Leaderboard.')
    .addStringOption(option =>
      option
        .setName('mode')
        .setDescription('Leaderboard-Modus')
        .setRequired(true)
        .addChoices(...modeChoices))
    .addIntegerOption(option =>
      option
        .setName('limit')
        .setDescription('Anzahl der Spieler')
        .setMinValue(1)
        .setMaxValue(25)),

  new SlashCommandBuilder()
    .setName('leaderboard1s')
    .setDescription('Zeigt das 1s-Leaderboard.'),

  new SlashCommandBuilder()
    .setName('leaderboard2s')
    .setDescription('Zeigt das 2s-Leaderboard.'),

  new SlashCommandBuilder()
    .setName('leaderboard3s')
    .setDescription('Zeigt das 3s-Leaderboard.'),

  new SlashCommandBuilder()
    .setName('que1s')
    .setDescription('Tritt der 1s-Queue bei.'),

  new SlashCommandBuilder()
    .setName('que2s')
    .setDescription('Tritt der 2s-Queue bei.'),

  new SlashCommandBuilder()
    .setName('que3s')
    .setDescription('Tritt der 3s-Queue bei.'),

  new SlashCommandBuilder()
    .setName('queleave')
    .setDescription('Verlasse alle Queues.'),

  new SlashCommandBuilder()
    .setName('befehle')
    .setDescription('Zeigt alle Bot-Befehle.'),

  new SlashCommandBuilder()
    .setName('profile')
    .setDescription('Zeigt ein Liga-Profil.')
    .addStringOption(option =>
      option
        .setName('mode')
        .setDescription('Profil-Modus')
        .setRequired(false)
        .addChoices(...modeChoices))
    .addUserOption(option =>
      option
        .setName('spieler')
        .setDescription('Spieler')
        .setRequired(false)),

  new SlashCommandBuilder()
    .setName('reportmatch')
    .setDescription('Traegt ein Match-Ergebnis ein und aktualisiert MMR.')
    .addStringOption(option =>
      option
        .setName('mode')
        .setDescription('Match-Modus')
        .setRequired(true)
        .addChoices(...modeChoices))
    .addUserOption(option =>
      option
        .setName('gewinner')
        .setDescription('Gewinner 1')
        .setRequired(true))
    .addUserOption(option =>
      option
        .setName('verlierer')
        .setDescription('Verlierer 1')
        .setRequired(true))
    .addIntegerOption(option =>
      option
        .setName('winner_score')
        .setDescription('Tore des Gewinners')
        .setRequired(true)
        .setMinValue(0))
    .addIntegerOption(option =>
      option
        .setName('loser_score')
        .setDescription('Tore des Verlierers')
        .setRequired(true)
        .setMinValue(0))
    .addUserOption(option =>
      option
        .setName('gewinner2')
        .setDescription('Gewinner 2 fuer 2s/3s')
        .setRequired(false))
    .addUserOption(option =>
      option
        .setName('verlierer2')
        .setDescription('Verlierer 2 fuer 2s/3s')
        .setRequired(false))
    .addUserOption(option =>
      option
        .setName('gewinner3')
        .setDescription('Gewinner 3 fuer 3s')
        .setRequired(false))
    .addUserOption(option =>
      option
        .setName('verlierer3')
        .setDescription('Verlierer 3 fuer 3s')
        .setRequired(false)),

  new SlashCommandBuilder()
    .setName('setmmr')
    .setDescription('Setzt die MMR eines Spielers.')
    .addStringOption(option =>
      option
        .setName('mode')
        .setDescription('MMR-Modus')
        .setRequired(true)
        .addChoices(...modeChoices))
    .addUserOption(option =>
      option
        .setName('spieler')
        .setDescription('Spieler')
        .setRequired(true))
    .addIntegerOption(option =>
      option
        .setName('mmr')
        .setDescription('Neue MMR')
        .setRequired(true)
        .setMinValue(0)
        .setMaxValue(5000)),
].map(command => command.toJSON());

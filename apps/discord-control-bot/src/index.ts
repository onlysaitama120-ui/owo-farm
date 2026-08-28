import { Client, GatewayIntentBits, Partials } from 'discord.js';
import { config } from 'dotenv';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import express from 'express';
import { Queue } from 'bullmq';
import { PrismaClient } from '@prisma/client';

config();

const prisma = new PrismaClient();

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.DirectMessages, GatewayIntentBits.MessageContent],
  partials: [Partials.Channel, Partials.Message, Partials.GuildMember]
});

client.once('ready', async () => {
  console.log(`🤖 Bot logged in as ${client.user?.tag}`);
  // Register slash commands (once per launch)
  const { REST } = require('@discordjs/rest');
  const { Routes } = require('discord-api-types/v10');
  const commands = [
    {
      name: 'farm',
      description: 'Manage farming accounts',
      options: [
        {
          type: 1, // SUB_COMMAND_GROUP
          name: 'setup',
          description: 'Setup a new farming account',
          options: [
            { type: 3, name: 'user_id', description: 'Discord user ID', required: true },
            { type: 3, name: 'username', description: 'Username', required: true },
            { type: 3, name: 'token', description: 'User token', required: true },
            { type: 3, name: 'guild_id', description: 'Guild ID', required: true }
          ]
        },
        {
          type: 1,
          name: 'start',
          description: 'Start farming for an account',
          options: [{ type: 3, name: 'account_id', description: 'Account ID', required: true }]
        },
        {
          type: 1,
          name: 'stop',
          description: 'Stop farming for an account',
          options: [{ type: 3, name: 'account_id', description: 'Account ID', required: true }]
        },
        {
          type: 1,
          name: 'status',
          description: 'Get status of an account',
          options: [{ type: 3, name: 'account_id', description: 'Account ID', required: true }]
        }
      ]
    }
  ];
  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_BOT_TOKEN);
  try {
    await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
    console.log('Slash commands registered');
  } catch (e) {
    console.error('Failed to register commands', e);
  }
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== 'farm') return;
  const sub = interaction.options.getSubcommand();
  const axios = require('axios');
  const apiBase = `http://localhost:${process.env.PORT || 3000}`;

  try {
    if (sub === 'setup') {
      const userId = interaction.options.getString('user_id', true);
      const username = interaction.options.getString('username', true);
      const token = interaction.options.getString('token', true);
      const guildId = interaction.options.getString('guild_id', true);
      const resp = await axios.post(`${apiBase}/accounts`, {
        userId,
        username,
        token,
        guildId
      });
      await interaction.reply({ content: `✅ Account created: ${resp.data.id}`, ephemeral: true });
    } else if (sub === 'start') {
      const accountId = interaction.options.getString('account_id', true);
      // For now just acknowledge – real start would enqueue jobs via scheduler service
      await interaction.reply({ content: `🚀 Starting farming for ${accountId} (not yet implemented)`, ephemeral: true });
    } else if (sub === 'stop') {
      const accountId = interaction.options.getString('account_id', true);
      await interaction.reply({ content: `🛑 Stopping farming for ${accountId} (not yet implemented)`, ephemeral: true });
    } else if (sub === 'status') {
      const accountId = interaction.options.getString('account_id', true);
      const resp = await axios.get(`${apiBase}/accounts/${accountId}`);
      const acct = resp.data;
      await interaction.reply({
        content: `📊 Account ${acct.username}/nStatus: ${acct.status}/nEnabled: ${acct.enabled}/nToken: ${acct.tokenMask}`,
        ephemeral: true
      });
    } else {
      await interaction.reply({ content: 'Unknown subcommand', ephemeral: true });
    }
  } catch (e: any) {
    console.error('Interaction error', e);
    await interaction.reply({ content: '❗ Error processing command', ephemeral: true });
  }
});

client.login(process.env.DISCORD_BOT_TOKEN).catch(err => {
  console.error('Failed to login Discord bot:', err);
  process.exit(1);
});

// Minimal placeholder for BullMQ queue (farm jobs)
export const farmQueue = new Queue('farm', {
  connection: {
    host: process.env.REDIS_HOST || 'localhost',
    port: Number(process.env.REDIS_PORT) || 6379
  }
});

// Optional: expose Bull Board for debugging
const server = express();
const serverAdapter = new ExpressAdapter();
server.use('/admin/queues', serverAdapter.getRouter());
createBullBoard({
  queues: [new BullMQAdapter(farmQueue)],
  serverAdapter
});
server.listen(process.env.PORT ? Number(process.env.PORT) + 1 : 3002, () => {
  console.log('Bull Board listening on port', process.env.PORT ? Number(process.env.PORT) + 1 : 3002);
});

const { Client, GatewayIntentBits } = require('discord.js');
const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus
} = require('@discordjs/voice');
const play = require('play-dl');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates
  ]
});

const PREFIX = process.env.BOT_PREFIX || "!";
const TOKEN = process.env.TOKEN;

let queue = [];
let connection;
const player = createAudioPlayer();

client.on('ready', () => {
  console.log(`Bot online as ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (!message.content.startsWith(PREFIX) || message.author.bot) return;

  const args = message.content.slice(PREFIX.length).split(" ");
  const command = args.shift().toLowerCase();

  if (command === "play") {
    const url = args[0];
    if (!url) return message.reply("Song link do!");

    if (!message.member.voice.channel) {
      return message.reply("Voice channel join karo!");
    }

    queue.push(url);
    message.reply("Added to queue 🎶");

    if (!connection) {
      connection = joinVoiceChannel({
        channelId: message.member.voice.channel.id,
        guildId: message.guild.id,
        adapterCreator: message.guild.voiceAdapterCreator,
      });

      playNext(message);
    }
  }

  if (command === "skip") {
    player.stop();
    message.reply("Skipped ⏭️");
  }

  if (command === "stop") {
    queue = [];
    player.stop();
    if (connection) connection.destroy();
    connection = null;
    message.reply("Stopped ❌");
  }
});

async function playNext(message) {
  if (queue.length === 0) {
    if (connection) connection.destroy();
    connection = null;
    return;
  }

  const url = queue.shift();

  try {
    const stream = await play.stream(url);
    const resource = createAudioResource(stream.stream, {
      inputType: stream.type,
    });

    connection.subscribe(player);
    player.play(resource);

    message.channel.send(`Now playing 🎵`);

    player.once(AudioPlayerStatus.Idle, () => {
      playNext(message);
    });

  } catch (err) {
    console.log(err);
    playNext(message);
  }
}

client.login(TOKEN);

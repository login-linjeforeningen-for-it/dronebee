// Destructures the environment variables
const {
    RUNNING_ID,
    DISCORD_CLIENT_ID,
    DISCORD_GUILD_ID,
    DISCORD_STYRET_ROLE_ID,
    DISCORD_TEKKOM_ROLE_ID,
    DISCORD_MINECRAFT_LOG_CHANNEL_ID,
    DISCORD_TOKEN,
    MINECRAFT_URL,
    MINECRAFT_SURVIVAL,
    MINECRAFT_CREATIVE,
    MINECRAFT_SURVIVAL_PORT,
    MINECRAFT_CREATIVE_PORT,
    MINECRAFT_PORT,
    DISCORD_SERVICE_MONITORING_CHANNEL_ID,
    TEKKOM_BOT_API_URL,
    TEKKOM_BOT_API_TOKEN,
    HEARTBEAT_URL,
    KUBERNETES_SERVICE_PORT,
    DISCORD_TEKKOM_VERV_CHANNEL_ID
} = process.env

// Throws an error if any of the essential environment variables are missing
if (
    ! RUNNING_ID
    || !DISCORD_CLIENT_ID
    || !DISCORD_GUILD_ID
    || !DISCORD_STYRET_ROLE_ID
    || !DISCORD_TEKKOM_ROLE_ID
    || !DISCORD_MINECRAFT_LOG_CHANNEL_ID
    || !DISCORD_SERVICE_MONITORING_CHANNEL_ID
    || !DISCORD_TOKEN
    || !MINECRAFT_URL
    || !MINECRAFT_SURVIVAL
    || !MINECRAFT_CREATIVE
    || !MINECRAFT_SURVIVAL_PORT
    || !MINECRAFT_CREATIVE_PORT
    || !MINECRAFT_PORT
    || !TEKKOM_BOT_API_URL
    || !TEKKOM_BOT_API_TOKEN
    || !HEARTBEAT_URL
) {
    throw new Error('Missing essential environment variables in config.')
}

// Exports the environment variables as a single object
const config = {
    runningId: RUNNING_ID,
    clientId: DISCORD_CLIENT_ID,
    guildId: DISCORD_GUILD_ID,
    styret: DISCORD_STYRET_ROLE_ID,
    roleID: DISCORD_TEKKOM_ROLE_ID,
    minecraft_log: DISCORD_MINECRAFT_LOG_CHANNEL_ID,
    token: DISCORD_TOKEN,
    minecraft_url: MINECRAFT_URL,
    minecraft_port: Number(MINECRAFT_PORT),
    minecraft_servers: [
        {
            port: Number(MINECRAFT_SURVIVAL_PORT),
            name: MINECRAFT_SURVIVAL
        },
        {
            port: Number(MINECRAFT_CREATIVE_PORT),
            name: MINECRAFT_CREATIVE
        }
    ],
    api: TEKKOM_BOT_API_URL,
    tekkomBotApiToken: TEKKOM_BOT_API_TOKEN,
    heartbeat: {
        url: HEARTBEAT_URL,
        interval: 60000
    },
    kubernetesServicePort: KUBERNETES_SERVICE_PORT,
    tekkomVervChannelId: DISCORD_TEKKOM_VERV_CHANNEL_ID,
}

// Exports the config object
export default config
